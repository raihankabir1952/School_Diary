
import {
    generateEditRequestId,
    getEditRequest,
    getEditRequestById,
    getEditRequests,
    getExamById,
    getExamMark,
    getExamMarks,
    getExamSubjectConfigs,
    getExams,
    getResultSummariesByExam,
    getResultSummary,
    insertAuditLog,
    insertEditRequest,
    insertExamMarks,
    updateEditRequest,
    updateExamMark,
} from "./exam.model.js";
import { getStudentsForClassSection } from "./exam.model.js";
import { getTeacherByUserId } from "../teachers/teacher.model.js";
import {
    getClasses,
    getSections,
    getSubjectById,
    getSubjects,
} from "../academics/academic.model.js";
import {
    notifyEditRequestCreated,
    notifyEditRequestReviewed,
} from "../notifications/notification.events.js";

// Helper: build an error carrying an HTTP status
const fail = (message, status) => {
    const error = new Error(message);
    error.status = status;
    return error;
};

// The result statuses in which marks are locked (published results must
// be reopened by an Admin before anything can change).
const LOCKED_RESULT_STATUSES = ["PUBLISHED"];

// ---------------------------------------------------------------------------
// Teacher assignment resolution
// ---------------------------------------------------------------------------
// Primary source: teachers.assignedAssignments = [{classId, sectionId, subjectIds}]
// Legacy fallback: assignedClasses / assignedSections / assignedSubjects string
// arrays (older documents). Legacy data has no explicit combination linkage,
// so the cross product of the three arrays is used.
const resolveLegacyAssignments = async (teacher) => {
    const legacyClasses = Array.isArray(teacher.assignedClasses)
        ? teacher.assignedClasses.filter((v) => typeof v === "string" && v.trim())
        : [];
    const legacySections = Array.isArray(teacher.assignedSections)
        ? teacher.assignedSections.filter((v) => typeof v === "string" && v.trim())
        : [];
    const legacySubjects = Array.isArray(teacher.assignedSubjects)
        ? teacher.assignedSubjects.filter((v) => typeof v === "string" && v.trim())
        : [];

    if (
        legacyClasses.length === 0 ||
        legacySections.length === 0 ||
        legacySubjects.length === 0
    ) {
        return [];
    }

    const [classes, subjects] = await Promise.all([
        getClasses("ACTIVE"),
        getSubjects("ACTIVE"),
    ]);

    const assignments = [];

    for (const classEntry of legacyClasses) {
        const classData = classes.find((item) => {
            const entry = classEntry.trim().toLowerCase();
            return (
                item.nameLower === entry ||
                item.nameLower === `class ${entry}` ||
                item.nameLower.endsWith(` ${entry}`)
            );
        });

        if (!classData) continue;

        const sections = await getSections(classData.classId, "ACTIVE");

        for (const sectionEntry of legacySections) {
            const sectionData = sections.find(
                (item) => item.nameLower === sectionEntry.trim().toLowerCase()
            );

            if (!sectionData) continue;

            const subjectIds = subjects
                .filter((subject) =>
                    legacySubjects.some(
                        (entry) =>
                            subject.nameLower === entry.trim().toLowerCase() ||
                            (subject.code &&
                                subject.code.toLowerCase() === entry.trim().toLowerCase())
                    )
                )
                .map((subject) => subject.subjectId);

            if (subjectIds.length > 0) {
                assignments.push({
                    classId: classData.classId,
                    sectionId: sectionData.sectionId,
                    subjectIds,
                });
            }
        }
    }

    return assignments;
};

// Normalized assignments for a teacher document:
// [{classId, sectionId, subjectIds}] — new schema first, legacy merged in.
export const getTeacherAssignments = async (teacher) => {
    const primary = Array.isArray(teacher?.assignedAssignments)
        ? teacher.assignedAssignments.filter(
              (item) =>
                  item &&
                  typeof item.classId === "string" &&
                  typeof item.sectionId === "string" &&
                  Array.isArray(item.subjectIds) &&
                  item.subjectIds.length > 0
          )
        : [];

    if (primary.length > 0) {
        return primary;
    }

    return await resolveLegacyAssignments(teacher);
};

// Backend-side authorization: is this teacher assigned to teach
// subjectId within classId + sectionId?
export const assertTeacherCanAccess = async (teacher, classId, sectionId, subjectId) => {
    const assignments = await getTeacherAssignments(teacher);
    const match = assignments.find(
        (item) => item.classId === classId && item.sectionId === sectionId
    );

    if (!match) {
        throw fail("You are not assigned to this Class and Section.", 403);
    }

    if (!match.subjectIds.includes(subjectId)) {
        throw fail("You are not assigned to teach this subject.", 403);
    }

    return match;
};

// Load the authenticated TEACHER document (by Better Auth user id).
export const getTeacherForUser = async (userId) => {
    const teacher = await getTeacherByUserId(userId);

    if (!teacher) {
        throw fail("Teacher profile not found.", 404);
    }

    return teacher;
};

// ---------------------------------------------------------------------------
// Teacher: assigned exam list
// ---------------------------------------------------------------------------
export const listTeacherExams = async (userId) => {
    const teacher = await getTeacherForUser(userId);
    const assignments = await getTeacherAssignments(teacher);
    const exams = await getExams();

    if (assignments.length === 0 || exams.length === 0) return [];

    // Resolve subject names once for every assigned subject id, and the
    // Admin's marks configuration for every exam in parallel.
    const assignedSubjectIds = [
        ...new Set(assignments.flatMap((item) => item.subjectIds)),
    ];
    const [subjects, examConfigurations] = await Promise.all([
        getSubjects(null, assignedSubjectIds),
        Promise.all(exams.map((exam) => getExamSubjectConfigs(exam.examId))),
    ]);
    const subjectNameById = new Map(
        subjects.map((subject) => [subject.subjectId, subject.name])
    );

    return exams
        .map((exam, index) => {
            const configuredKeys = new Set(
                (examConfigurations[index] || []).map(
                    (config) =>
                        `${config.classId}_${config.sectionId}_${config.subjectId}`
                )
            );

            const assignedCombinations = exam.classSections
                .map((combination) => {
                    const assignment = assignments.find(
                        (item) =>
                            item.classId === combination.classId &&
                            item.sectionId === combination.sectionId
                    );

                    if (!assignment) return null;

                    // Subjects are listed with their names and whether the
                    // Admin has configured Full/Pass marks for them yet.
                    const subjectsForCombination = assignment.subjectIds.map(
                        (subjectId) => ({
                            subjectId,
                            subjectName:
                                subjectNameById.get(subjectId) || subjectId,
                            configured: configuredKeys.has(
                                `${combination.classId}_${combination.sectionId}_${subjectId}`
                            ),
                        })
                    );

                    return {
                        ...combination,
                        subjects: subjectsForCombination,
                    };
                })
                .filter(Boolean);

            if (assignedCombinations.length === 0) return null;

            return {
                examId: exam.examId,
                name: exam.name,
                examTypeName: exam.examTypeName,
                academicYearName: exam.academicYearName,
                startDate: exam.startDate,
                endDate: exam.endDate,
                status: exam.status,
                assignedCombinations,
            };
        })
        .filter(Boolean);
};

// ---------------------------------------------------------------------------
// Teacher: marks entry data
// ---------------------------------------------------------------------------
export const getMarksEntryData = async (userId, query) => {
    const { examId, classId, sectionId, subjectId } = query || {};

    if (
        typeof examId !== "string" ||
        !examId.trim() ||
        typeof classId !== "string" ||
        !classId.trim() ||
        typeof sectionId !== "string" ||
        !sectionId.trim() ||
        typeof subjectId !== "string" ||
        !subjectId.trim()
    ) {
        throw fail("examId, classId, sectionId and subjectId are required.", 400);
    }

    const teacher = await getTeacherForUser(userId);
    const exam = await getExamById(examId.trim());

    if (!exam) {
        throw fail("Exam not found.", 404);
    }

    const cleanClassId = classId.trim();
    const cleanSectionId = sectionId.trim();
    const cleanSubjectId = subjectId.trim();

    const combination = exam.classSections.find(
        (item) => item.classId === cleanClassId && item.sectionId === cleanSectionId
    );

    if (!combination) {
        throw fail("This Class and Section combination is not part of the exam.", 400);
    }

    await assertTeacherCanAccess(teacher, cleanClassId, cleanSectionId, cleanSubjectId);

    const configurations = await getExamSubjectConfigs(
        exam.examId,
        cleanClassId,
        cleanSectionId
    );
    const config = configurations.find((item) => item.subjectId === cleanSubjectId);

    if (!config) {
        throw fail(
            "Marks configuration for this subject has not been set by the Admin.",
            409
        );
    }

    if (exam.status === "DRAFT") {
        throw fail("This exam is still in draft. Marks entry is not open yet.", 409);
    }

    if (exam.status === "ARCHIVED") {
        throw fail("This exam is archived. Marks entry is closed.", 409);
    }

    const students = await getStudentsForClassSection(
        cleanClassId,
        cleanSectionId,
        combination.className,
        combination.sectionName
    );

    const marks = await getExamMarks({
        examId: exam.examId,
        classId: cleanClassId,
        sectionId: cleanSectionId,
        subjectId: cleanSubjectId,
    });

    const marksByStudent = new Map(marks.map((mark) => [mark.studentId, mark]));

    const summary = await getResultSummary(
        exam.examId,
        cleanClassId,
        cleanSectionId
    );

    const approvedRequest = await getEditRequest({
        examId: exam.examId,
        classId: cleanClassId,
        sectionId: cleanSectionId,
        subjectId: cleanSubjectId,
        teacherUserId: userId,
        status: "APPROVED",
    });

    const pendingRequest = await getEditRequest({
        examId: exam.examId,
        classId: cleanClassId,
        sectionId: cleanSectionId,
        subjectId: cleanSubjectId,
        teacherUserId: userId,
        status: "PENDING",
    });

    return {
        exam: {
            examId: exam.examId,
            name: exam.name,
            status: exam.status,
            startDate: exam.startDate,
            endDate: exam.endDate,
        },
        classSection: combination,
        subject: {
            subjectId: config.subjectId,
            subjectName: config.subjectName,
            fullMarks: config.fullMarks,
            passMarks: config.passMarks,
        },
        resultStatus: summary?.status || "PENDING",
        locked: LOCKED_RESULT_STATUSES.includes(summary?.status || "PENDING"),
        canEdit: Boolean(approvedRequest),
        pendingRequestId: pendingRequest?.requestId || null,
        students: students.map((student) => {
            const mark = marksByStudent.get(student.studentId);

            return {
                studentId: student.studentId,
                name: student.name,
                rollNumber: student.rollNumber || "",
                obtainedMarks:
                    mark && typeof mark.obtainedMarks === "number"
                        ? mark.obtainedMarks
                        : null,
                submittedAt: mark?.submittedAt || null,
            };
        }),
    };
};

// ---------------------------------------------------------------------------
// Teacher: submit marks
// ---------------------------------------------------------------------------
// Rules:
// - Inserts are allowed for students without a mark yet (first-time fill).
// - Changing an existing mark requires an APPROVED edit request for this
//   teacher + subject scope; the request is consumed (COMPLETED) on use.
// - Submitting zero new and zero changed marks is rejected as a duplicate.
// - Published results are locked (409).
export const submitMarks = async (userId, input) => {
    const { examId, classId, sectionId, subjectId, marks } = input || {};

    if (
        typeof examId !== "string" ||
        !examId.trim() ||
        typeof classId !== "string" ||
        !classId.trim() ||
        typeof sectionId !== "string" ||
        !sectionId.trim() ||
        typeof subjectId !== "string" ||
        !subjectId.trim()
    ) {
        throw fail("examId, classId, sectionId and subjectId are required.", 400);
    }

    if (!Array.isArray(marks) || marks.length === 0) {
        throw fail("No marks to submit.", 400);
    }

    const teacher = await getTeacherForUser(userId);
    const exam = await getExamById(examId.trim());

    if (!exam) {
        throw fail("Exam not found.", 404);
    }

    const cleanClassId = classId.trim();
    const cleanSectionId = sectionId.trim();
    const cleanSubjectId = subjectId.trim();

    const combination = exam.classSections.find(
        (item) => item.classId === cleanClassId && item.sectionId === cleanSectionId
    );

    if (!combination) {
        throw fail("This Class and Section combination is not part of the exam.", 400);
    }

    await assertTeacherCanAccess(teacher, cleanClassId, cleanSectionId, cleanSubjectId);

    if (exam.status !== "ACTIVE") {
        throw fail("Marks can only be entered while the exam is ACTIVE.", 409);
    }

    const configurations = await getExamSubjectConfigs(
        exam.examId,
        cleanClassId,
        cleanSectionId
    );
    const config = configurations.find((item) => item.subjectId === cleanSubjectId);

    if (!config) {
        throw fail(
            "Marks configuration for this subject has not been set by the Admin.",
            409
        );
    }

    const summary = await getResultSummary(
        exam.examId,
        cleanClassId,
        cleanSectionId
    );

    if (LOCKED_RESULT_STATUSES.includes(summary?.status || "PENDING")) {
        throw fail(
            "Results for this Class and Section are published and locked.",
            409
        );
    }

    const students = await getStudentsForClassSection(
        cleanClassId,
        cleanSectionId,
        combination.className,
        combination.sectionName
    );

    const studentIds = new Set(students.map((student) => student.studentId));

    // Validate the whole payload before touching the database.
    const seenStudents = new Set();
    const validated = [];

    for (const entry of marks) {
        if (!entry || typeof entry !== "object" || Array.isArray(entry)) {
            throw fail("Invalid mark entry.", 400);
        }

        const { studentId, obtainedMarks } = entry;

        if (typeof studentId !== "string" || !studentId.trim()) {
            throw fail("Each mark requires studentId.", 400);
        }

        const cleanStudentId = studentId.trim();

        if (seenStudents.has(cleanStudentId)) {
            throw fail(`Duplicate mark entry for student ${cleanStudentId}.`, 400);
        }

        seenStudents.add(cleanStudentId);

        if (!studentIds.has(cleanStudentId)) {
            throw fail(
                `Student ${cleanStudentId} is not in this Class and Section.`,
                400
            );
        }

        const value = Number(obtainedMarks);

        if (!Number.isFinite(value) || value < 0) {
            throw fail(
                `Obtained marks for student ${cleanStudentId} must be 0 or more.`,
                400
            );
        }

        if (value > config.fullMarks) {
            throw fail(
                `Obtained marks for student ${cleanStudentId} cannot exceed full marks (${config.fullMarks}).`,
                400
            );
        }

        validated.push({ studentId: cleanStudentId, obtainedMarks: value });
    }

    // Compare against existing marks to decide insert vs. change.
    const existingMarks = await getExamMarks({
        examId: exam.examId,
        classId: cleanClassId,
        sectionId: cleanSectionId,
        subjectId: cleanSubjectId,
    });
    const existingByStudent = new Map(
        existingMarks.map((mark) => [mark.studentId, mark])
    );

    const toInsert = [];
    const toUpdate = [];

    for (const entry of validated) {
        const existing = existingByStudent.get(entry.studentId);

        if (!existing) {
            toInsert.push(entry);
        } else if (existing.obtainedMarks !== entry.obtainedMarks) {
            toUpdate.push({
                ...entry,
                previousMarks: existing.obtainedMarks,
            });
        }
    }

    if (toInsert.length === 0 && toUpdate.length === 0) {
        throw fail("These marks are already submitted. Nothing to update.", 409);
    }

    let editRequest = null;

    if (toUpdate.length > 0) {
        editRequest = await getEditRequest({
            examId: exam.examId,
            classId: cleanClassId,
            sectionId: cleanSectionId,
            subjectId: cleanSubjectId,
            teacherUserId: userId,
            status: "APPROVED",
        });

        if (!editRequest) {
            throw fail(
                "Marks are already submitted. Request Admin approval before editing.",
                409
            );
        }
    }

    const now = new Date();

    if (toInsert.length > 0) {
        await insertExamMarks(
            toInsert.map((entry) => ({
                examId: exam.examId,
                classId: cleanClassId,
                sectionId: cleanSectionId,
                subjectId: cleanSubjectId,
                studentId: entry.studentId,
                obtainedMarks: entry.obtainedMarks,
                fullMarks: config.fullMarks,
                passMarks: config.passMarks,
                submittedBy: userId,
                submittedByName: teacher.name || "",
                submittedAt: now,
                marksHistory: [],
            }))
        );
    }

    for (const entry of toUpdate) {
        await updateExamMark(
            {
                examId: exam.examId,
                classId: cleanClassId,
                sectionId: cleanSectionId,
                subjectId: cleanSubjectId,
                studentId: entry.studentId,
            },
            {
                obtainedMarks: entry.obtainedMarks,
                fullMarks: config.fullMarks,
                passMarks: config.passMarks,
                submittedBy: userId,
                submittedByName: teacher.name || "",
                submittedAt: now,
                $push: {
                    marksHistory: {
                        previousMarks: entry.previousMarks,
                        updatedMarks: entry.obtainedMarks,
                        updatedBy: userId,
                        updatedByName: teacher.name || "",
                        updatedAt: now,
                        editRequestId: editRequest?.requestId || null,
                        reason: "Approved edit request",
                    },
                },
            }
        );
    }

    // Consume the approval — one approved request allows one edit round.
    if (editRequest) {
        await updateEditRequest(editRequest.requestId, {
            status: "COMPLETED",
            usedAt: now,
        });
    }

    await insertAuditLog({
        examId: exam.examId,
        classId: cleanClassId,
        sectionId: cleanSectionId,
        subjectId: cleanSubjectId,
        action: toUpdate.length > 0 ? "MARKS_EDITED" : "MARKS_SUBMITTED",
        actorId: userId,
        actorName: teacher.name || "",
        actorRole: "TEACHER",
        inserted: toInsert.length,
        updated: toUpdate.length,
        reason: editRequest ? `Edit request ${editRequest.requestId}` : "Initial submission",
        details: toUpdate.map((entry) => ({
            studentId: entry.studentId,
            previousMarks: entry.previousMarks,
            updatedMarks: entry.obtainedMarks,
        })),
    });

    return {
        inserted: toInsert.length,
        updated: toUpdate.length,
        editRequestConsumed: editRequest ? editRequest.requestId : null,
    };
};

// ---------------------------------------------------------------------------
// Edit Requests
// ---------------------------------------------------------------------------
export const createEditRequest = async (userId, input) => {
    const { examId, classId, sectionId, subjectId, reason } = input || {};

    if (
        typeof examId !== "string" ||
        !examId.trim() ||
        typeof classId !== "string" ||
        !classId.trim() ||
        typeof sectionId !== "string" ||
        !sectionId.trim() ||
        typeof subjectId !== "string" ||
        !subjectId.trim()
    ) {
        throw fail("examId, classId, sectionId and subjectId are required.", 400);
    }

    if (typeof reason !== "string" || !reason.trim()) {
        throw fail("A reason is required for the edit request.", 400);
    }

    if (reason.trim().length < 5) {
        throw fail("The reason must be at least 5 characters.", 400);
    }

    const teacher = await getTeacherForUser(userId);
    const exam = await getExamById(examId.trim());

    if (!exam) {
        throw fail("Exam not found.", 404);
    }

    const cleanClassId = classId.trim();
    const cleanSectionId = sectionId.trim();
    const cleanSubjectId = subjectId.trim();

    const combination = exam.classSections.find(
        (item) => item.classId === cleanClassId && item.sectionId === cleanSectionId
    );

    if (!combination) {
        throw fail("This Class and Section combination is not part of the exam.", 400);
    }

    await assertTeacherCanAccess(teacher, cleanClassId, cleanSectionId, cleanSubjectId);

    const summary = await getResultSummary(
        exam.examId,
        cleanClassId,
        cleanSectionId
    );

    if (LOCKED_RESULT_STATUSES.includes(summary?.status || "PENDING")) {
        throw fail(
            "Results for this Class and Section are published and locked.",
            409
        );
    }

    // Marks must already exist — there is nothing to edit otherwise.
    const existingMarks = await getExamMarks({
        examId: exam.examId,
        classId: cleanClassId,
        sectionId: cleanSectionId,
        subjectId: cleanSubjectId,
    });

    if (existingMarks.length === 0) {
        throw fail("No submitted marks found for this subject.", 404);
    }

    const pending = await getEditRequest({
        examId: exam.examId,
        classId: cleanClassId,
        sectionId: cleanSectionId,
        subjectId: cleanSubjectId,
        teacherUserId: userId,
        status: "PENDING",
    });

    if (pending) {
        throw fail("An edit request is already pending for this subject.", 409);
    }

    const approved = await getEditRequest({
        examId: exam.examId,
        classId: cleanClassId,
        sectionId: cleanSectionId,
        subjectId: cleanSubjectId,
        teacherUserId: userId,
        status: "APPROVED",
    });

    if (approved) {
        throw fail(
            "You already have an approved edit request for this subject.",
            409
        );
    }

    const requestId = await generateEditRequestId();

    const request = await insertEditRequest({
        requestId,
        examId: exam.examId,
        examName: exam.name,
        classId: cleanClassId,
        className: combination.className,
        sectionId: cleanSectionId,
        sectionName: combination.sectionName,
        subjectId: cleanSubjectId,
        teacherUserId: userId,
        teacherName: teacher.name || "",
        reason: reason.trim(),
        status: "PENDING",
        reviewedBy: null,
        reviewedByName: null,
        reviewedAt: null,
        reviewNote: null,
    });

    await insertAuditLog({
        examId: exam.examId,
        classId: cleanClassId,
        sectionId: cleanSectionId,
        subjectId: cleanSubjectId,
        action: "EDIT_REQUEST_CREATED",
        actorId: userId,
        actorName: teacher.name || "",
        actorRole: "TEACHER",
        reason: reason.trim(),
        details: { requestId },
    });

    let subjectName = "";

    try {
        const subject = await getSubjectById(cleanSubjectId);
        subjectName = subject?.name || "";
    } catch {
        subjectName = "";
    }

    await notifyEditRequestCreated({
        request,
        examName: exam.name,
        subjectName,
    });

    return request;
};

export const listTeacherEditRequests = async (userId) => {
    const requests = await getEditRequests({ teacherUserId: userId });

    if (requests.length === 0) return [];

    // Attach subject names for display.
    const subjectIds = [...new Set(requests.map((request) => request.subjectId))];
    const subjects = await getSubjects(null, subjectIds);
    const subjectMap = new Map(
        subjects.map((subject) => [subject.subjectId, subject.name])
    );

    return requests.map((request) => ({
        requestId: request.requestId,
        examId: request.examId,
        examName: request.examName,
        classId: request.classId,
        className: request.className,
        sectionId: request.sectionId,
        sectionName: request.sectionName,
        subjectId: request.subjectId,
        subjectName: subjectMap.get(request.subjectId) || request.subjectId,
        reason: request.reason,
        status: request.status,
        reviewNote: request.reviewNote,
        createdAt: request.createdAt,
        reviewedAt: request.reviewedAt,
    }));
};

export const listAdminEditRequests = async (query = {}) => {
    const status = query.status ? String(query.status).trim() : null;

    if (status && !["PENDING", "APPROVED", "REJECTED", "COMPLETED"].includes(status)) {
        throw fail("Invalid request status filter.", 400);
    }

    const requests = await getEditRequests({ status });

    // Attach subject names for the review table.
    const subjectIds = [...new Set(requests.map((request) => request.subjectId))];
    const subjects = await getSubjects(null, subjectIds);
    const subjectMap = new Map(subjects.map((subject) => [subject.subjectId, subject.name]));

    return requests.map((request) => ({
        requestId: request.requestId,
        examId: request.examId,
        examName: request.examName,
        classId: request.classId,
        className: request.className,
        sectionId: request.sectionId,
        sectionName: request.sectionName,
        subjectId: request.subjectId,
        subjectName:
            subjectMap.get(request.subjectId) || request.subjectId,
        teacherUserId: request.teacherUserId,
        teacherName: request.teacherName,
        reason: request.reason,
        status: request.status,
        reviewNote: request.reviewNote,
        reviewedByName: request.reviewedByName,
        createdAt: request.createdAt,
        reviewedAt: request.reviewedAt,
    }));
};

export const reviewEditRequest = async (adminUser, requestId, action, reviewNote) => {
    if (typeof requestId !== "string" || !requestId.trim()) {
        throw fail("Request ID is required.", 400);
    }

    if (!["APPROVED", "REJECTED"].includes(action)) {
        throw fail("Action must be APPROVED or REJECTED.", 400);
    }

    const request = await getEditRequestById(requestId.trim());

    if (!request) {
        throw fail("Edit request not found.", 404);
    }

    if (request.status !== "PENDING") {
        throw fail(`This request has already been ${request.status.toLowerCase()}.`, 409);
    }

    if (
        reviewNote !== undefined &&
        reviewNote !== null &&
        typeof reviewNote !== "string"
    ) {
        throw fail("Review note must be text.", 400);
    }

    const now = new Date();

    const updated = await updateEditRequest(request.requestId, {
        status: action,
        reviewedBy: adminUser.id,
        reviewedByName: adminUser.name || "",
        reviewedAt: now,
        reviewNote: typeof reviewNote === "string" ? reviewNote.trim() : "",
    });

    await insertAuditLog({
        examId: request.examId,
        classId: request.classId,
        sectionId: request.sectionId,
        subjectId: request.subjectId,
        action: action === "APPROVED" ? "EDIT_REQUEST_APPROVED" : "EDIT_REQUEST_REJECTED",
        actorId: adminUser.id,
        actorName: adminUser.name || "",
        actorRole: "ADMIN",
        reason:
            typeof reviewNote === "string" && reviewNote.trim()
                ? reviewNote.trim()
                : action,
        details: {
            requestId: request.requestId,
            teacherUserId: request.teacherUserId,
            teacherName: request.teacherName,
        },
    });

    let subjectName = "";

    try {
        const subject = await getSubjectById(request.subjectId);
        subjectName = subject?.name || "";
    } catch {
        subjectName = "";
    }

    await notifyEditRequestReviewed({
        request: updated || request,
        action,
        reviewNote,
        subjectName,
    });

    return updated;
};

// ---------------------------------------------------------------------------
// Admin: marks review + authorized corrections
// ---------------------------------------------------------------------------
export const getMarksOverview = async (examId) => {
    const exam = await getExamById(examId);

    if (!exam) {
        throw fail("Exam not found.", 404);
    }

    const configurations = await getExamSubjectConfigs(exam.examId);
    const allMarks = await getExamMarks({ examId: exam.examId });

    const summaries = await getResultSummariesByExam(exam.examId);
    const summaryMap = new Map(
        summaries.map((summary) => [
            `${summary.classId}_${summary.sectionId}`,
            summary,
        ])
    );

    const combinations = [];

    for (const combination of exam.classSections) {
        const students = await getStudentsForClassSection(
            combination.classId,
            combination.sectionId,
            combination.className,
            combination.sectionName
        );

        const comboConfigs = configurations.filter(
            (config) =>
                config.classId === combination.classId &&
                config.sectionId === combination.sectionId
        );

        const comboMarks = allMarks.filter(
            (mark) =>
                mark.classId === combination.classId &&
                mark.sectionId === combination.sectionId
        );

        const subjectProgress = comboConfigs.map((config) => {
            const submitted = comboMarks.filter(
                (mark) => mark.subjectId === config.subjectId
            ).length;

            return {
                subjectId: config.subjectId,
                subjectName: config.subjectName,
                fullMarks: config.fullMarks,
                passMarks: config.passMarks,
                submitted,
                expected: students.length,
                missing: Math.max(students.length - submitted, 0),
            };
        });

        const totalExpected = students.length * comboConfigs.length;
        const totalSubmitted = subjectProgress.reduce(
            (sum, item) => sum + item.submitted,
            0
        );

        const summary = summaryMap.get(
            `${combination.classId}_${combination.sectionId}`
        );

        combinations.push({
            classId: combination.classId,
            className: combination.className,
            sectionId: combination.sectionId,
            sectionName: combination.sectionName,
            studentCount: students.length,
            configuredSubjectCount: comboConfigs.length,
            subjects: subjectProgress,
            submittedCount: totalSubmitted,
            expectedCount: totalExpected,
            complete: totalExpected > 0 && totalSubmitted === totalExpected,
            resultStatus: summary?.status || "PENDING",
        });
    }

    return {
        exam: {
            examId: exam.examId,
            name: exam.name,
            status: exam.status,
            academicYearName: exam.academicYearName,
            startDate: exam.startDate,
            endDate: exam.endDate,
        },
        combinations,
    };
};

export const getMarksForReview = async (query) => {
    const { examId, classId, sectionId, subjectId } = query || {};

    if (
        typeof examId !== "string" ||
        !examId.trim() ||
        typeof classId !== "string" ||
        !classId.trim() ||
        typeof sectionId !== "string" ||
        !sectionId.trim()
    ) {
        throw fail("examId, classId and sectionId are required.", 400);
    }

    const exam = await getExamById(examId.trim());

    if (!exam) {
        throw fail("Exam not found.", 404);
    }

    const cleanClassId = classId.trim();
    const cleanSectionId = sectionId.trim();

    const combination = exam.classSections.find(
        (item) => item.classId === cleanClassId && item.sectionId === cleanSectionId
    );

    if (!combination) {
        throw fail("This Class and Section combination is not part of the exam.", 400);
    }

    const configurations = await getExamSubjectConfigs(
        exam.examId,
        cleanClassId,
        cleanSectionId
    );

    const marks = await getExamMarks({
        examId: exam.examId,
        classId: cleanClassId,
        sectionId: cleanSectionId,
        subjectId:
            typeof subjectId === "string" && subjectId.trim()
                ? subjectId.trim()
                : undefined,
    });

    const students = await getStudentsForClassSection(
        cleanClassId,
        cleanSectionId,
        combination.className,
        combination.sectionName
    );

    return {
        classSection: combination,
        configurations,
        students: students.map((student) => ({
            studentId: student.studentId,
            name: student.name,
            rollNumber: student.rollNumber || "",
        })),
        marks: marks.map((mark) => ({
            studentId: mark.studentId,
            subjectId: mark.subjectId,
            obtainedMarks: mark.obtainedMarks,
            fullMarks: mark.fullMarks,
            submittedByName: mark.submittedByName || "",
            submittedAt: mark.submittedAt || null,
            marksHistory: mark.marksHistory || [],
        })),
    };
};

// Admin correction — requires a reason, blocked while published.
export const correctMark = async (adminUser, input) => {
    const { examId, classId, sectionId, subjectId, studentId, obtainedMarks, reason } =
        input || {};

    if (
        typeof examId !== "string" ||
        !examId.trim() ||
        typeof classId !== "string" ||
        !classId.trim() ||
        typeof sectionId !== "string" ||
        !sectionId.trim() ||
        typeof subjectId !== "string" ||
        !subjectId.trim() ||
        typeof studentId !== "string" ||
        !studentId.trim()
    ) {
        throw fail(
            "examId, classId, sectionId, subjectId and studentId are required.",
            400
        );
    }

    if (typeof reason !== "string" || !reason.trim()) {
        throw fail("A reason is required for the correction.", 400);
    }

    const exam = await getExamById(examId.trim());

    if (!exam) {
        throw fail("Exam not found.", 404);
    }

    const cleanClassId = classId.trim();
    const cleanSectionId = sectionId.trim();
    const cleanSubjectId = subjectId.trim();
    const cleanStudentId = studentId.trim();

    const summary = await getResultSummary(
        exam.examId,
        cleanClassId,
        cleanSectionId
    );

    if (LOCKED_RESULT_STATUSES.includes(summary?.status || "PENDING")) {
        throw fail(
            "Results are published and locked. Reopen the result before correcting marks.",
            409
        );
    }

    const existing = await getExamMark({
        examId: exam.examId,
        classId: cleanClassId,
        sectionId: cleanSectionId,
        subjectId: cleanSubjectId,
        studentId: cleanStudentId,
    });

    if (!existing) {
        throw fail("No submitted mark found for this student and subject.", 404);
    }

    const value = Number(obtainedMarks);

    if (!Number.isFinite(value) || value < 0) {
        throw fail("Obtained marks must be 0 or more.", 400);
    }

    if (value > existing.fullMarks) {
        throw fail(
            `Obtained marks cannot exceed full marks (${existing.fullMarks}).`,
            400
        );
    }

    if (value === existing.obtainedMarks) {
        throw fail("The new marks are the same as the current marks.", 400);
    }

    const now = new Date();

    await updateExamMark(
        {
            examId: exam.examId,
            classId: cleanClassId,
            sectionId: cleanSectionId,
            subjectId: cleanSubjectId,
            studentId: cleanStudentId,
        },
        {
            obtainedMarks: value,
            submittedBy: adminUser.id,
            submittedByName: adminUser.name || "",
            submittedAt: now,
            $push: {
                marksHistory: {
                    previousMarks: existing.obtainedMarks,
                    updatedMarks: value,
                    updatedBy: adminUser.id,
                    updatedByName: adminUser.name || "",
                    updatedAt: now,
                    editRequestId: null,
                    reason: reason.trim(),
                },
            },
        }
    );

    await insertAuditLog({
        examId: exam.examId,
        classId: cleanClassId,
        sectionId: cleanSectionId,
        subjectId: cleanSubjectId,
        action: "MARKS_CORRECTED",
        actorId: adminUser.id,
        actorName: adminUser.name || "",
        actorRole: "ADMIN",
        reason: reason.trim(),
        details: {
            studentId: cleanStudentId,
            previousMarks: existing.obtainedMarks,
            updatedMarks: value,
        },
    });

    return {
        studentId: cleanStudentId,
        subjectId: cleanSubjectId,
        previousMarks: existing.obtainedMarks,
        obtainedMarks: value,
    };
};

// Convenience used by the student/parent result views.
export const getSubjectName = async (subjectId) => {
    const subject = await getSubjectById(subjectId);
    return subject?.name || subjectId;
};
