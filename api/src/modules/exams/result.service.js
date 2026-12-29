
import {
    ensureResultSummaryDoc,
    getExamById,
    getExamMarks,
    getExamSubjectConfigs,
    getGradingConfig,
    getAllGradingConfigs,
    getResultSummariesByExam,
    getResultSummary,
    insertAuditLog,
    updateResultSummary,
    upsertGradingConfig,
    getStudentsForClassSection,
    getExams,
} from "./exam.model.js";
import { getAcademicYearById, getAcademicYears } from "../academics/academic.model.js";
import { assertParentCanAccessStudent } from "../parents/parent.service.js";
import { getStudentByUserId, getStudentById } from "../students/student.model.js";
import { notifyResultsPublished } from "../notifications/notification.events.js";

// Helper: build an error carrying an HTTP status
const fail = (message, status) => {
    const error = new Error(message);
    error.status = status;
    return error;
};

// ---------------------------------------------------------------------------
// Result workflow
// ---------------------------------------------------------------------------
// Exam status and Result status are separate. Result status lives per
// exam + class + section and follows a validated forward-only chain:
//
//   PENDING → SUBMITTED → UNDER_REVIEW → FINALIZED → PUBLISHED
//                                                        ↓ (Admin, reason required)
//                                                    REOPENED → UNDER_REVIEW/FINALIZED → PUBLISHED
//
// Rules enforced in code:
// - All required marks must be complete to leave PENDING (SUBMITTED+).
// - FINALIZED captures a snapshot of the grading configuration.
// - PUBLISHED requires FINALIZED (review before publishing) and hides the
//   result from Students/Parents while REOPENED.
// - Teachers can never transition result status (route guard + controller).
const RESULT_TRANSITIONS = {
    PENDING: ["SUBMITTED"],
    SUBMITTED: ["UNDER_REVIEW"],
    UNDER_REVIEW: ["FINALIZED"],
    FINALIZED: ["PUBLISHED"],
    PUBLISHED: ["REOPENED"],
    REOPENED: ["UNDER_REVIEW", "FINALIZED"],
};

export const RESULT_STATUS_FLOW = Object.keys(RESULT_TRANSITIONS);

// ---------------------------------------------------------------------------
// Grading configuration (Academic Year-wise, Admin-managed)
// ---------------------------------------------------------------------------
// Ranges are integer percentages. Validation guarantees:
//   - first range starts at 0, last range ends at 100
//   - ranges are contiguous (next.min === prev.max + 1) → no gaps/overlaps
// Grade lookup rule (documented): a percentage p belongs to the range where
//   minMarks <= p < maxMarks + 1   (top range inclusive of 100).
// This is deterministic for fractional percentages (e.g. 79.5 → A, since
// A covers [70, 80) and A+ starts at 80).
const validateGradeRanges = (grades) => {
    if (!Array.isArray(grades) || grades.length === 0) {
        throw fail("Define at least one grade range.", 400);
    }

    const normalized = [];
    const labels = new Set();

    for (const entry of grades) {
        if (!entry || typeof entry !== "object" || Array.isArray(entry)) {
            throw fail("Invalid grade range.", 400);
        }

        const { grade, minMarks, maxMarks, gradePoint } = entry;

        if (typeof grade !== "string" || !grade.trim()) {
            throw fail("Each grade range requires a grade label.", 400);
        }

        const label = grade.trim();
        const labelKey = label.toLowerCase();

        if (labels.has(labelKey)) {
            throw fail(`Duplicate grade label: ${label}`, 400);
        }

        labels.add(labelKey);

        const min = Number(minMarks);
        const max = Number(maxMarks);
        const point = Number(gradePoint);

        if (!Number.isInteger(min) || !Number.isInteger(max)) {
            throw fail(`Grade range for ${label} must use whole numbers.`, 400);
        }

        if (min < 0 || max > 100) {
            throw fail(
                `Grade range for ${label} must be between 0 and 100.`,
                400
            );
        }

        if (min > max) {
            throw fail(
                `Minimum marks cannot exceed maximum marks for ${label}.`,
                400
            );
        }

        if (!Number.isFinite(point) || point < 0) {
            throw fail(`Grade point for ${label} must be 0 or more.`, 400);
        }

        normalized.push({
            grade: label,
            minMarks: min,
            maxMarks: max,
            gradePoint: Math.round(point * 100) / 100,
        });
    }

    normalized.sort((a, b) => a.minMarks - b.minMarks);

    if (normalized[0].minMarks !== 0) {
        throw fail("Grade ranges must start at 0 so every score is graded.", 400);
    }

    if (normalized[normalized.length - 1].maxMarks !== 100) {
        throw fail("Grade ranges must end at 100 so every score is graded.", 400);
    }

    for (let i = 1; i < normalized.length; i++) {
        const previous = normalized[i - 1];
        const current = normalized[i];

        if (current.minMarks !== previous.maxMarks + 1) {
            if (current.minMarks <= previous.maxMarks) {
                throw fail(
                    `Grade ranges overlap between ${previous.grade} and ${current.grade}.`,
                    400
                );
            }

            throw fail(
                `Grade range gap between ${previous.grade} (ends ${previous.maxMarks}) and ${current.grade} (starts ${current.minMarks}).`,
                400
            );
        }
    }

    return normalized;
};

export const saveGradingConfiguration = async (academicYearId, grades, adminUser) => {
    if (typeof academicYearId !== "string" || !academicYearId.trim()) {
        throw fail("Academic year is required.", 400);
    }

    const year = await getAcademicYearById(academicYearId.trim());

    if (!year || year.status !== "ACTIVE") {
        throw fail("The selected academic year does not exist or is inactive.", 400);
    }

    const normalized = validateGradeRanges(grades);

    return await upsertGradingConfig(year.yearId, {
        academicYearName: year.name,
        grades: normalized,
        updatedBy: adminUser.id,
        updatedByName: adminUser.name || "",
    });
};

export const getGradingConfiguration = async (academicYearId) => {
    if (typeof academicYearId !== "string" || !academicYearId.trim()) {
        throw fail("Academic year is required.", 400);
    }

    const config = await getGradingConfig(academicYearId.trim());

    if (!config) {
        throw fail(
            "No grading configuration found for this academic year.",
            404
        );
    }

    return config;
};

export const listGradingConfigurations = async () => {
    const configs = await getAllGradingConfigs();

    return configs.map((config) => ({
        academicYearId: config.academicYearId,
        academicYearName: config.academicYearName,
        grades: config.grades,
        updatedByName: config.updatedByName || "",
        updatedAt: config.updatedAt || config.createdAt,
    }));
};

// ---------------------------------------------------------------------------
// Calculation rules (documented)
// ---------------------------------------------------------------------------
// Subject percentage   = obtained / fullMarks * 100   (rounded to 2dp for display)
// Subject grade        = configured range lookup on the UNROUNDED percentage
// Subject grade point  = configured gradePoint
// Subject status       = PASS when obtained >= passMarks AND gradePoint > 0
// Total full marks     = Σ fullMarks
// Total obtained       = Σ obtainedMarks
// Overall percentage   = totalObtained / totalFull * 100
// GPA                  = mean of subject grade points (rounded to 2dp)
// Overall grade        = range lookup on overall percentage
// Overall status       = FAIL if ANY subject is FAIL (F grade or below pass
//                        marks), otherwise PASS.
// Missing marks are NEVER treated as zero — callers must check completeness
// before calculating a final result.
const round2 = (value) => Math.round(value * 100) / 100;

const findGradeRange = (percentage, grades) => {
    for (const range of grades) {
        const isTop = range.maxMarks === 100;

        if (isTop) {
            if (percentage >= range.minMarks && percentage <= 100) return range;
        } else if (percentage >= range.minMarks && percentage < range.maxMarks + 1) {
            return range;
        }
    }

    return null;
};

export const calculateStudentResult = (subjects, grades) => {
    let totalFull = 0;
    let totalObtained = 0;
    let gradePointSum = 0;
    let anyFail = false;

    const subjectResults = subjects.map((subject) => {
        const percentage = round2((subject.obtainedMarks / subject.fullMarks) * 100);
        const range = findGradeRange(subject.obtainedMarks / subject.fullMarks * 100, grades);
        const gradePoint = range ? range.gradePoint : 0;
        const grade = range ? range.grade : "-";
        const passed = subject.obtainedMarks >= subject.passMarks && gradePoint > 0;

        if (!passed) anyFail = true;

        totalFull += subject.fullMarks;
        totalObtained += subject.obtainedMarks;
        gradePointSum += gradePoint;

        return {
            subjectId: subject.subjectId,
            subjectName: subject.subjectName,
            fullMarks: subject.fullMarks,
            passMarks: subject.passMarks,
            obtainedMarks: subject.obtainedMarks,
            percentage,
            grade,
            gradePoint: round2(gradePoint),
            status: passed ? "PASS" : "FAIL",
        };
    });

    const count = subjectResults.length;
    const overallPercentage =
        totalFull > 0 ? round2((totalObtained / totalFull) * 100) : 0;
    const gpa = count > 0 ? round2(gradePointSum / count) : 0;
    const overallRange = findGradeRange(
        totalFull > 0 ? (totalObtained / totalFull) * 100 : 0,
        grades
    );

    return {
        subjects: subjectResults,
        totalFullMarks: totalFull,
        totalObtainedMarks: totalObtained,
        overallPercentage,
        gpa,
        overallGrade: anyFail ? "F" : (overallRange?.grade || "-"),
        overallGradePoint: anyFail ? 0 : round2(overallRange?.gradePoint ?? 0),
        status: anyFail ? "FAIL" : "PASS",
    };
};

// ---------------------------------------------------------------------------
// Completeness — every configured subject of every student must have marks
// ---------------------------------------------------------------------------
export const getResultCompleteness = async (exam, classSection) => {
    const configurations = await getExamSubjectConfigs(
        exam.examId,
        classSection.classId,
        classSection.sectionId
    );

    const students = await getStudentsForClassSection(
        classSection.classId,
        classSection.sectionId,
        classSection.className,
        classSection.sectionName
    );

    const marks = await getExamMarks({
        examId: exam.examId,
        classId: classSection.classId,
        sectionId: classSection.sectionId,
    });

    const markKeys = new Set(
        marks.map((mark) => `${mark.subjectId}_${mark.studentId}`)
    );

    const missing = [];

    for (const student of students) {
        for (const config of configurations) {
            if (!markKeys.has(`${config.subjectId}_${student.studentId}`)) {
                missing.push({
                    studentId: student.studentId,
                    studentName: student.name,
                    subjectId: config.subjectId,
                    subjectName: config.subjectName,
                });
            }
        }
    }

    return {
        configured: configurations.length,
        studentCount: students.length,
        expected: configurations.length * students.length,
        submitted: marks.length,
        missing,
        complete:
            configurations.length > 0 &&
            students.length > 0 &&
            missing.length === 0,
    };
};

// ---------------------------------------------------------------------------
// Result summaries per exam + class + section
// ---------------------------------------------------------------------------
export const ensureResultSummary = async (exam, classSection) => {
    const existing = await getResultSummary(
        exam.examId,
        classSection.classId,
        classSection.sectionId
    );

    if (existing) return existing;

    return await ensureResultSummaryDoc({
        examId: exam.examId,
        classId: classSection.classId,
        sectionId: classSection.sectionId,
        className: classSection.className,
        sectionName: classSection.sectionName,
        academicYearId: exam.academicYearId,
        status: "PENDING",
        gradingSnapshot: null,
        studentResults: null,
        history: [],
        finalizedBy: null,
        finalizedAt: null,
        publishedBy: null,
        publishedAt: null,
        reopenedBy: null,
        reopenedAt: null,
        reopenReason: null,
    });
};

export const getExamResultSummaries = async (examId) => {
    const exam = await getExamById(examId);

    if (!exam) {
        throw fail("Exam not found.", 404);
    }

    const summaries = await getResultSummariesByExam(exam.examId);
    const summaryMap = new Map(
        summaries.map((summary) => [
            `${summary.classId}_${summary.sectionId}`,
            summary,
        ])
    );

    const combinations = [];

    for (const combination of exam.classSections) {
        const summary = summaryMap.get(
            `${combination.classId}_${combination.sectionId}`
        );
        const completeness = await getResultCompleteness(exam, combination);

        combinations.push({
            classId: combination.classId,
            className: combination.className,
            sectionId: combination.sectionId,
            sectionName: combination.sectionName,
            status: summary?.status || "PENDING",
            completeness,
            publishedAt: summary?.publishedAt || null,
            updatedAt: summary?.updatedAt || null,
        });
    }

    return {
        exam: {
            examId: exam.examId,
            name: exam.name,
            status: exam.status,
            academicYearId: exam.academicYearId,
            academicYearName: exam.academicYearName,
            startDate: exam.startDate,
            endDate: exam.endDate,
        },
        combinations,
    };
};

// Full admin detail for one combination: computed rows + workflow state.
export const getCombinationResultDetail = async (examId, classId, sectionId) => {
    const exam = await getExamById(examId);

    if (!exam) {
        throw fail("Exam not found.", 404);
    }

    const combination = exam.classSections.find(
        (item) => item.classId === classId && item.sectionId === sectionId
    );

    if (!combination) {
        throw fail("This Class and Section combination is not part of the exam.", 400);
    }

    const summary = await ensureResultSummary(exam, combination);
    const completeness = await getResultCompleteness(exam, combination);

    const configurations = await getExamSubjectConfigs(
        exam.examId,
        classId,
        sectionId
    );

    const students = await getStudentsForClassSection(
        classId,
        sectionId,
        combination.className,
        combination.sectionName
    );

    const marks = await getExamMarks({
        examId: exam.examId,
        classId,
        sectionId,
    });

    const markMap = new Map(
        marks.map((mark) => [`${mark.subjectId}_${mark.studentId}`, mark])
    );

    // Grading rules: published/finalized rows use the stored snapshot;
    // in-progress rows use the live configuration for the academic year.
    const gradingConfig = await getGradingConfig(exam.academicYearId);
    const grades =
        summary.gradingSnapshot?.grades || gradingConfig?.grades || null;

    const rows = students.map((student) => {
        const subjects = configurations.map((config) => {
            const mark = markMap.get(`${config.subjectId}_${student.studentId}`);

            return {
                subjectId: config.subjectId,
                subjectName: config.subjectName,
                fullMarks: config.fullMarks,
                passMarks: config.passMarks,
                obtainedMarks: mark ? mark.obtainedMarks : null,
            };
        });

        const hasAllMarks = subjects.every(
            (subject) => typeof subject.obtainedMarks === "number"
        );

        if (!hasAllMarks || !grades) {
            return {
                studentId: student.studentId,
                name: student.name,
                rollNumber: student.rollNumber || "",
                complete: false,
                subjects,
                result: null,
            };
        }

        return {
            studentId: student.studentId,
            name: student.name,
            rollNumber: student.rollNumber || "",
            complete: true,
            subjects,
            result: calculateStudentResult(subjects, grades),
        };
    });

    return {
        exam: {
            examId: exam.examId,
            name: exam.name,
            status: exam.status,
            academicYearId: exam.academicYearId,
            academicYearName: exam.academicYearName,
        },
        classSection: combination,
        summary: {
            status: summary.status,
            history: summary.history || [],
            gradingSnapshot: summary.gradingSnapshot,
            finalizedAt: summary.finalizedAt,
            finalizedByName: summary.finalizedByName || null,
            publishedAt: summary.publishedAt,
            publishedByName: summary.publishedByName || null,
            reopenedAt: summary.reopenedAt,
            reopenedByName: summary.reopenedByName || null,
            reopenReason: summary.reopenReason || null,
            updatedAt: summary.updatedAt,
        },
        gradingConfigAvailable: Boolean(gradingConfig),
        completeness,
        configurations,
        rows,
    };
};

// ---------------------------------------------------------------------------
// Status transitions (ADMIN only — enforced at the route level)
// ---------------------------------------------------------------------------
export const transitionResultStatus = async (
    adminUser,
    examId,
    classId,
    sectionId,
    targetStatus,
    reason
) => {
    if (typeof targetStatus !== "string" || !targetStatus.trim()) {
        throw fail("Target status is required.", 400);
    }

    const cleanTarget = targetStatus.trim().toUpperCase();

    const exam = await getExamById(examId);

    if (!exam) {
        throw fail("Exam not found.", 404);
    }

    const combination = exam.classSections.find(
        (item) => item.classId === classId && item.sectionId === sectionId
    );

    if (!combination) {
        throw fail("This Class and Section combination is not part of the exam.", 400);
    }

    const summary = await ensureResultSummary(exam, combination);
    const currentStatus = summary.status;

    const allowed = RESULT_TRANSITIONS[currentStatus] || [];

    if (!allowed.includes(cleanTarget)) {
        throw fail(
            `Invalid status change: ${currentStatus} → ${cleanTarget}.`,
            400
        );
    }

    if (cleanTarget === "REOPENED") {
        if (typeof reason !== "string" || !reason.trim()) {
            throw fail("A reason is required to reopen a published result.", 400);
        }

        if (reason.trim().length < 5) {
            throw fail("The reopen reason must be at least 5 characters.", 400);
        }
    }

    // Completeness gate: results cannot advance past PENDING with missing marks.
    if (cleanTarget !== "REOPENED") {
        const completeness = await getResultCompleteness(exam, combination);

        if (!completeness.complete) {
            throw fail(
                `Cannot move to ${cleanTarget}: ${completeness.missing.length} mark(s) are still missing.`,
                409
            );
        }
    }

    const now = new Date();
    const patch = {
        status: cleanTarget,
        history: [
            ...(summary.history || []),
            {
                from: currentStatus,
                to: cleanTarget,
                byId: adminUser.id,
                byName: adminUser.name || "",
                at: now,
                reason:
                    typeof reason === "string" && reason.trim() ? reason.trim() : "",
            },
        ],
    };

    // FINALIZED captures the grading snapshot used for this result.
    if (cleanTarget === "FINALIZED") {
        const gradingConfig = await getGradingConfig(exam.academicYearId);

        if (!gradingConfig) {
            throw fail(
                `No grading configuration exists for academic year ${exam.academicYearName}.`,
                409
            );
        }

        patch.gradingSnapshot = {
            academicYearId: gradingConfig.academicYearId,
            academicYearName: gradingConfig.academicYearName,
            grades: gradingConfig.grades,
            capturedAt: now,
        };
        patch.finalizedBy = adminUser.id;
        patch.finalizedByName = adminUser.name || "";
        patch.finalizedAt = now;

        // Compute and store the final student results.
        const configurations = await getExamSubjectConfigs(
            exam.examId,
            classId,
            sectionId
        );
        const students = await getStudentsForClassSection(
            classId,
            sectionId,
            combination.className,
            combination.sectionName
        );
        const marks = await getExamMarks({ examId: exam.examId, classId, sectionId });
        const markMap = new Map(
            marks.map((mark) => [`${mark.subjectId}_${mark.studentId}`, mark])
        );

        patch.studentResults = students.map((student) => {
            const subjects = configurations.map((config) => ({
                subjectId: config.subjectId,
                subjectName: config.subjectName,
                fullMarks: config.fullMarks,
                passMarks: config.passMarks,
                obtainedMarks: markMap.get(`${config.subjectId}_${student.studentId}`)
                    .obtainedMarks,
            }));

            return {
                studentId: student.studentId,
                name: student.name,
                rollNumber: student.rollNumber || "",
                ...calculateStudentResult(subjects, gradingConfig.grades),
            };
        });
    }

    if (cleanTarget === "PUBLISHED") {
        patch.publishedBy = adminUser.id;
        patch.publishedByName = adminUser.name || "";
        patch.publishedAt = now;
    }

    if (cleanTarget === "REOPENED") {
        patch.reopenedBy = adminUser.id;
        patch.reopenedByName = adminUser.name || "";
        patch.reopenedAt = now;
        patch.reopenReason = reason.trim();
        // Result disappears from Student/Parent views while reopened.
        patch.publishedAt = null;
        patch.publishedBy = null;
        patch.publishedByName = null;
    }

    const updated = await updateResultSummary(
        exam.examId,
        classId,
        sectionId,
        patch
    );

    await insertAuditLog({
        examId: exam.examId,
        classId,
        sectionId,
        action: `RESULT_${cleanTarget}`,
        actorId: adminUser.id,
        actorName: adminUser.name || "",
        actorRole: "ADMIN",
        reason:
            typeof reason === "string" && reason.trim() ? reason.trim() : "",
        details: { from: currentStatus, to: cleanTarget },
    });

    if (cleanTarget === "PUBLISHED") {
        await notifyResultsPublished({
            exam,
            combination,
            summary: updated,
        });
    }

    return updated;
};

// ---------------------------------------------------------------------------
// Published result views (STUDENT / PARENT)
// ---------------------------------------------------------------------------
// Only results whose summary status is PUBLISHED are ever returned, and rows
// come from the grading snapshot + marks captured at finalization time, so
// later grading-config changes never alter published results.
const buildPublishedResult = async (exam, summary, studentId) => {
    const studentRow = (summary.studentResults || []).find(
        (row) => row.studentId === studentId
    );

    if (!studentRow) return null;

    return {
        examId: exam.examId,
        examName: exam.name,
        examTypeName: exam.examTypeName,
        academicYearId: exam.academicYearId,
        academicYearName: exam.academicYearName,
        startDate: exam.startDate,
        endDate: exam.endDate,
        classSection: {
            classId: summary.classId,
            className: summary.className,
            sectionId: summary.sectionId,
            sectionName: summary.sectionName,
        },
        publishedAt: summary.publishedAt,
        gradingSnapshot: summary.gradingSnapshot
            ? {
                  academicYearName: summary.gradingSnapshot.academicYearName,
                  capturedAt: summary.gradingSnapshot.capturedAt,
                  grades: summary.gradingSnapshot.grades,
              }
            : null,
        result: studentRow,
    };
};

// Resolve the class-sections a student belongs to, matching by IDs when
// present and falling back to denormalized names (older student records).
const findStudentCombinations = (exam, student) => {
    return exam.classSections.filter((combination) => {
        if (student.classId && student.sectionId) {
            return (
                combination.classId === student.classId &&
                combination.sectionId === student.sectionId
            );
        }

        return (
            combination.className === student.className &&
            combination.sectionName === student.sectionName
        );
    });
};

export const getPublishedResultsForStudent = async (userId, query = {}) => {
    const student = await getStudentByUserId(userId);

    if (!student) {
        throw fail("Student profile not found.", 404);
    }

    const { academicYearId, examId } = query;

    const exams = await getExams(
        academicYearId ? { academicYearId: String(academicYearId).trim() } : {}
    );

    const results = [];

    for (const exam of exams) {
        if (examId && exam.examId !== String(examId).trim()) continue;

        const combinations = findStudentCombinations(exam, student);

        for (const combination of combinations) {
            const summary = await getResultSummary(
                exam.examId,
                combination.classId,
                combination.sectionId
            );

            if (!summary || summary.status !== "PUBLISHED") continue;

            const published = await buildPublishedResult(
                exam,
                summary,
                student.studentId
            );

            if (published) results.push(published);
        }
    }

    results.sort((a, b) => (a.startDate < b.startDate ? 1 : -1));

    return {
        student: {
            studentId: student.studentId,
            name: student.name,
            className: student.className || "",
            sectionName: student.sectionName || "",
            rollNumber: student.rollNumber || "",
        },
        results,
    };
};

export const getPublishedResultsForParent = async (parentUserId, query = {}) => {
    const { studentId, academicYearId, examId } = query;

    if (typeof studentId !== "string" || !studentId.trim()) {
        throw fail("studentId is required.", 400);
    }

    const cleanStudentId = studentId.trim();

    // Relationship check on EVERY child-specific request — identity always
    // comes from the session (parentUserId), never from the frontend.
    await assertParentCanAccessStudent(parentUserId, cleanStudentId);

    const student = await getStudentById(cleanStudentId);

    if (!student) {
        throw fail("Student not found.", 404);
    }

    const exams = await getExams(
        academicYearId ? { academicYearId: String(academicYearId).trim() } : {}
    );

    const results = [];

    for (const exam of exams) {
        if (examId && exam.examId !== String(examId).trim()) continue;

        const combinations = findStudentCombinations(exam, student);

        for (const combination of combinations) {
            const summary = await getResultSummary(
                exam.examId,
                combination.classId,
                combination.sectionId
            );

            if (!summary || summary.status !== "PUBLISHED") continue;

            const published = await buildPublishedResult(
                exam,
                summary,
                student.studentId
            );

            if (published) results.push(published);
        }
    }

    results.sort((a, b) => (a.startDate < b.startDate ? 1 : -1));

    return {
        student: {
            studentId: student.studentId,
            name: student.name,
            className: student.className || "",
            sectionName: student.sectionName || "",
            rollNumber: student.rollNumber || "",
        },
        results,
    };
};

// ---------------------------------------------------------------------------
// Marksheet (PDF) data — published result for one student
// ---------------------------------------------------------------------------
// Authorization is resolved from the SESSION identity (requester), never
// from a frontend-supplied student ID:
//   STUDENT → own profile only (mismatched studentId → 403)
//   PARENT  → relationship re-verified via assertParentCanAccessStudent
//   ADMIN   → any student (studentId required)
// Only results whose summary status is PUBLISHED are returned, so DRAFT,
// FINALIZED and REOPENED results can never be downloaded.
export const getPublishedMarksheetResult = async (
    examId,
    studentId,
    requester = {}
) => {
    const cleanExamId = String(examId || "").trim();
    const cleanStudentId = String(studentId || "").trim();
    const role = requester.userRole;

    let targetStudentId = cleanStudentId;

    if (role === "STUDENT") {
        const own = await getStudentByUserId(requester.userId);

        if (!own) {
            throw fail("Student profile not found.", 404);
        }

        if (targetStudentId && targetStudentId !== own.studentId) {
            throw fail("You can only download your own marksheet.", 403);
        }

        targetStudentId = own.studentId;
    } else if (role === "PARENT") {
        if (!targetStudentId) {
            throw fail("studentId is required.", 400);
        }

        // Relationship check on EVERY request — identity comes from the
        // session, never from the frontend.
        await assertParentCanAccessStudent(requester.userId, targetStudentId);
    } else if (role === "ADMIN") {
        if (!targetStudentId) {
            throw fail("studentId is required.", 400);
        }
    } else {
        throw fail(
            "You do not have permission to download marksheets.",
            403
        );
    }

    const exam = await getExamById(cleanExamId);

    if (!exam) {
        throw fail("Exam not found.", 404);
    }

    const student = await getStudentById(targetStudentId);

    if (!student) {
        throw fail("Student not found.", 404);
    }

    const combinations = findStudentCombinations(exam, student);

    for (const combination of combinations) {
        const summary = await getResultSummary(
            exam.examId,
            combination.classId,
            combination.sectionId
        );

        // Reopened (or any unpublished) results are never exposed.
        if (!summary || summary.status !== "PUBLISHED") continue;

        const published = await buildPublishedResult(
            exam,
            summary,
            student.studentId
        );

        if (published) {
            return { published, student };
        }
    }

    throw fail(
        "No published marksheet is available for this exam and student.",
        404
    );
};

// Academic years available for result selectors (any authenticated role
// that can view results — kept minimal and safe).
export const listResultAcademicYears = async () => {
    const years = await getAcademicYears();

    return years.map((year) => ({
        yearId: year.yearId,
        name: year.name,
        isCurrent: Boolean(year.isCurrent),
        status: year.status,
    }));
};
