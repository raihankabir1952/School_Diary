
import {
    countExamMarks,
    countExamSubjectConfigs,
    countExamsByType,
    deleteExam,
    deleteExamSubjectConfig,
    deleteExamSubjectConfigs,
    deleteEditRequestsByExam,
    deleteResultSummariesByExam,
    deleteAuditLogsByExam,
    deleteExamType,
    generateExamId,
    generateExamTypeId,
    getExamById,
    getExamMarks,
    getExamSubjectConfigs,
    getExamTypeById,
    getExamTypeByName,
    getExamTypes,
    getExams,
    insertExam,
    insertExamSubjectConfigs,
    insertExamType,
    updateExam,
    updateExamType,
} from "./exam.model.js";
import {
    getClassById,
    getSectionById,
    getSubjectById,
    getClassSubjects,
    getAcademicYearById,
} from "../academics/academic.model.js";

// Helper: build an error carrying an HTTP status
const fail = (message, status) => {
    const error = new Error(message);
    error.status = status;
    return error;
};

// ---------------------------------------------------------------------------
// Exam Types
// ---------------------------------------------------------------------------
export const listExamTypes = async (status = null) => {
    return await getExamTypes(status);
};

export const createExamType = async ({ name }) => {
    if (typeof name !== "string" || !name.trim()) {
        throw fail("Exam type name is required.", 400);
    }

    const trimmed = name.trim();

    if (trimmed.length > 80) {
        throw fail("Exam type name must be 80 characters or fewer.", 400);
    }

    const existing = await getExamTypeByName(trimmed.toLowerCase());

    if (existing) {
        throw fail("An exam type with this name already exists.", 409);
    }

    const typeId = await generateExamTypeId();

    return await insertExamType({
        typeId,
        name: trimmed,
        nameLower: trimmed.toLowerCase(),
        status: "ACTIVE",
    });
};

export const editExamType = async (typeId, patch) => {
    const examType = await getExamTypeById(typeId);

    if (!examType) {
        throw fail("Exam type not found.", 404);
    }

    const update = {};

    if (patch.name !== undefined) {
        if (typeof patch.name !== "string" || !patch.name.trim()) {
            throw fail("Exam type name is required.", 400);
        }

        const trimmed = patch.name.trim();
        const duplicate = await getExamTypeByName(trimmed.toLowerCase());

        if (duplicate && duplicate.typeId !== typeId) {
            throw fail("An exam type with this name already exists.", 409);
        }

        update.name = trimmed;
        update.nameLower = trimmed.toLowerCase();
    }

    if (patch.status !== undefined) {
        if (!["ACTIVE", "INACTIVE"].includes(patch.status)) {
            throw fail("Invalid exam type status.", 400);
        }

        update.status = patch.status;
    }

    if (Object.keys(update).length === 0) {
        throw fail("No valid fields to update.", 400);
    }

    return await updateExamType(typeId, update);
};

export const removeExamType = async (typeId) => {
    const examType = await getExamTypeById(typeId);

    if (!examType) {
        throw fail("Exam type not found.", 404);
    }

    const usedBy = await countExamsByType(typeId);

    if (usedBy > 0) {
        throw fail(
            `This exam type is used by ${usedBy} exam(s) and cannot be deleted.`,
            409
        );
    }

    await deleteExamType(typeId);
    return { typeId, deleted: true };
};

// ---------------------------------------------------------------------------
// Exams
// ---------------------------------------------------------------------------
const normalizeClassSections = async (classSections) => {
    if (!Array.isArray(classSections) || classSections.length === 0) {
        throw fail("Select at least one Class and Section.", 400);
    }

    const normalized = [];
    const seen = new Set();

    for (const entry of classSections) {
        if (!entry || typeof entry !== "object" || Array.isArray(entry)) {
            throw fail("Invalid Class/Section selection.", 400);
        }

        const { classId, sectionId } = entry;

        if (
            typeof classId !== "string" ||
            !classId.trim() ||
            typeof sectionId !== "string" ||
            !sectionId.trim()
        ) {
            throw fail("Each selection requires classId and sectionId.", 400);
        }

        const cleanClassId = classId.trim();
        const cleanSectionId = sectionId.trim();
        const key = `${cleanClassId}_${cleanSectionId}`;

        if (seen.has(key)) {
            throw fail("Duplicate Class and Section selection.", 400);
        }

        seen.add(key);

        const classData = await getClassById(cleanClassId);

        if (!classData || classData.status !== "ACTIVE") {
            throw fail(`Invalid or inactive class: ${cleanClassId}`, 400);
        }

        const sectionData = await getSectionById(cleanSectionId);

        if (
            !sectionData ||
            sectionData.status !== "ACTIVE" ||
            sectionData.classId !== cleanClassId
        ) {
            throw fail(
                `Section ${cleanSectionId} does not belong to class ${cleanClassId}.`,
                400
            );
        }

        normalized.push({
            classId: cleanClassId,
            className: classData.name,
            sectionId: cleanSectionId,
            sectionName: sectionData.name,
        });
    }

    return normalized;
};

const validateDate = (value, fieldName) => {
    if (typeof value !== "string" || !value.trim()) {
        throw fail(`${fieldName} is required.`, 400);
    }

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        throw fail(`${fieldName} must be a valid date.`, 400);
    }

    return value.trim();
};

export const createExamRecord = async (input, adminUserId) => {
    const {
        name,
        examTypeId,
        academicYearId,
        classSections,
        startDate,
        endDate,
        description,
    } = input || {};

    if (typeof name !== "string" || !name.trim()) {
        throw fail("Exam name is required.", 400);
    }

    if (typeof examTypeId !== "string" || !examTypeId.trim()) {
        throw fail("Exam type is required.", 400);
    }

    if (typeof academicYearId !== "string" || !academicYearId.trim()) {
        throw fail("Academic year is required.", 400);
    }

    const examType = await getExamTypeById(examTypeId.trim());

    if (!examType || examType.status !== "ACTIVE") {
        throw fail("The selected exam type does not exist or is inactive.", 400);
    }

    const academicYear = await getAcademicYearById(academicYearId.trim());

    if (!academicYear || academicYear.status !== "ACTIVE") {
        throw fail("The selected academic year does not exist or is inactive.", 400);
    }

    const cleanStart = validateDate(startDate, "Start date");
    const cleanEnd = validateDate(endDate, "End date");

    if (new Date(cleanEnd) < new Date(cleanStart)) {
        throw fail("End date cannot be before the start date.", 400);
    }

    if (description !== undefined && description !== null && typeof description !== "string") {
        throw fail("Description must be text.", 400);
    }

    const normalizedSections = await normalizeClassSections(classSections);

    const examId = await generateExamId();

    return await insertExam({
        examId,
        name: name.trim(),
        examTypeId: examType.typeId,
        examTypeName: examType.name,
        academicYearId: academicYear.yearId,
        academicYearName: academicYear.name,
        classSections: normalizedSections,
        startDate: cleanStart,
        endDate: cleanEnd,
        description: typeof description === "string" ? description.trim() : "",
        status: "DRAFT",
        createdBy: adminUserId,
        createdAt: new Date(),
        updatedAt: new Date(),
    });
};

export const getExamDetails = async (examId) => {
    const exam = await getExamById(examId);

    if (!exam) {
        throw fail("Exam not found.", 404);
    }

    const configurations = await getExamSubjectConfigs(examId);

    return { exam, configurations };
};

export const editExamRecord = async (examId, patch) => {
    const exam = await getExamById(examId);

    if (!exam) {
        throw fail("Exam not found.", 404);
    }

    const update = {};

    if (patch.name !== undefined) {
        if (typeof patch.name !== "string" || !patch.name.trim()) {
            throw fail("Exam name is required.", 400);
        }

        update.name = patch.name.trim();
    }

    if (patch.startDate !== undefined) {
        update.startDate = validateDate(patch.startDate, "Start date");
    }

    if (patch.endDate !== undefined) {
        update.endDate = validateDate(patch.endDate, "End date");
    }

    if (patch.description !== undefined) {
        if (patch.description !== null && typeof patch.description !== "string") {
            throw fail("Description must be text.", 400);
        }

        update.description =
            typeof patch.description === "string" ? patch.description.trim() : "";
    }

    if (patch.status !== undefined) {
        if (!["DRAFT", "ACTIVE", "COMPLETED", "ARCHIVED"].includes(patch.status)) {
            throw fail("Invalid exam status.", 400);
        }

        update.status = patch.status;
    }

    if (patch.classSections !== undefined) {
        // Changing the class/section set would orphan marks and summaries —
        // only allowed while no marks exist for this exam.
        const marksCount = await countExamMarks(examId);

        if (marksCount > 0) {
            throw fail(
                "Class and Section selection cannot be changed after marks exist.",
                409
            );
        }

        update.classSections = await normalizeClassSections(patch.classSections);

        // Drop configurations for combinations that are no longer selected.
        const validKeys = new Set(
            update.classSections.map((item) => `${item.classId}_${item.sectionId}`)
        );

        const configurations = await getExamSubjectConfigs(examId);

        for (const config of configurations) {
            if (!validKeys.has(`${config.classId}_${config.sectionId}`)) {
                await deleteExamSubjectConfig(
                    examId,
                    config.classId,
                    config.sectionId,
                    config.subjectId
                );
            }
        }
    }

    if (Object.keys(update).length === 0) {
        throw fail("No valid fields to update.", 400);
    }

    return await updateExam(examId, update);
};

export const removeExamRecord = async (examId) => {
    const exam = await getExamById(examId);

    if (!exam) {
        throw fail("Exam not found.", 404);
    }

    const marksCount = await countExamMarks(examId);

    if (marksCount > 0) {
        throw fail(
            "This exam already has marks and cannot be deleted. Archive it instead.",
            409
        );
    }

    await deleteExamSubjectConfigs(examId, null, null);
    await deleteResultSummariesByExam(examId);
    await deleteEditRequestsByExam(examId);
    await deleteAuditLogsByExam(examId);
    await deleteExam(examId);

    return { examId, deleted: true };
};

export const listExams = async (query = {}) => {
    return await getExams({
        search: String(query.search || "").trim(),
        academicYearId: query.academicYearId
            ? String(query.academicYearId).trim()
            : undefined,
        classId: query.classId ? String(query.classId).trim() : undefined,
        status: query.status ? String(query.status).trim() : undefined,
    });
};

// ---------------------------------------------------------------------------
// Subject Marks Configuration (Admin only — teachers cannot modify)
// ---------------------------------------------------------------------------
export const configureExamSubjects = async (examId, input) => {
    const exam = await getExamById(examId);

    if (!exam) {
        throw fail("Exam not found.", 404);
    }

    const { classId, sectionId, subjects } = input || {};

    if (typeof classId !== "string" || !classId.trim()) {
        throw fail("Class is required.", 400);
    }

    if (typeof sectionId !== "string" || !sectionId.trim()) {
        throw fail("Section is required.", 400);
    }

    const cleanClassId = classId.trim();
    const cleanSectionId = sectionId.trim();

    const isSelected = exam.classSections.some(
        (item) => item.classId === cleanClassId && item.sectionId === cleanSectionId
    );

    if (!isSelected) {
        throw fail(
            "This Class and Section combination is not part of the exam.",
            400
        );
    }

    if (!Array.isArray(subjects) || subjects.length === 0) {
        throw fail("Configure at least one subject.", 400);
    }

    // The subject must be assigned to this class in the Class Subjects module.
    const classSubjects = await getClassSubjects(cleanClassId, "ACTIVE");
    const availableSubjectIds = new Set(
        classSubjects.map((item) => item.subjectId)
    );

    const normalized = [];
    const seen = new Set();

    for (const entry of subjects) {
        if (!entry || typeof entry !== "object" || Array.isArray(entry)) {
            throw fail("Invalid subject configuration.", 400);
        }

        const { subjectId, fullMarks, passMarks } = entry;

        if (typeof subjectId !== "string" || !subjectId.trim()) {
            throw fail("Each subject configuration requires subjectId.", 400);
        }

        const cleanSubjectId = subjectId.trim();

        if (seen.has(cleanSubjectId)) {
            throw fail("Duplicate subject in configuration.", 400);
        }

        seen.add(cleanSubjectId);

        if (!availableSubjectIds.has(cleanSubjectId)) {
            throw fail(
                `Subject ${cleanSubjectId} is not assigned to this class.`,
                400
            );
        }

        const subject = await getSubjectById(cleanSubjectId);

        if (!subject || subject.status !== "ACTIVE") {
            throw fail(
                `Subject ${cleanSubjectId} does not exist or is inactive.`,
                400
            );
        }

        const full = Number(fullMarks);
        const pass = Number(passMarks);

        if (!Number.isFinite(full) || full <= 0) {
            throw fail(`Full marks for ${subject.name} must be greater than 0.`, 400);
        }

        if (!Number.isFinite(pass) || pass <= 0) {
            throw fail(`Pass marks for ${subject.name} must be greater than 0.`, 400);
        }

        if (pass > full) {
            throw fail(
                `Pass marks for ${subject.name} cannot exceed full marks.`,
                400
            );
        }

        normalized.push({
            subjectId: cleanSubjectId,
            subjectName: subject.name,
            fullMarks: full,
            passMarks: pass,
        });
    }

    // Marks already submitted for this combination? Only additive changes
    // (no removals, no full-marks reductions below existing obtained marks)
    // are safe. Keep it strict: block reconfiguration once marks exist.
    const existingMarks = await getExamMarks({
        examId,
        classId: cleanClassId,
        sectionId: cleanSectionId,
    });

    if (existingMarks.length > 0) {
        const existingBySubject = new Map();

        for (const mark of existingMarks) {
            if (!existingBySubject.has(mark.subjectId)) {
                existingBySubject.set(mark.subjectId, []);
            }

            existingBySubject.get(mark.subjectId).push(mark.obtainedMarks);
        }

        for (const config of normalized) {
            const marks = existingBySubject.get(config.subjectId) || [];

            for (const obtained of marks) {
                if (obtained > config.fullMarks) {
                    throw fail(
                        `Full marks for ${config.subjectName} cannot be reduced below already obtained marks.`,
                        409
                    );
                }
            }
        }

        const removedSubjectIds = [...existingBySubject.keys()].filter(
            (subjectId) => !seen.has(subjectId)
        );

        if (removedSubjectIds.length > 0) {
            throw fail(
                "Subjects with submitted marks cannot be removed from the configuration.",
                409
            );
        }
    }

    await deleteExamSubjectConfigs(examId, cleanClassId, cleanSectionId);

    await insertExamSubjectConfigs(
        normalized.map((entry) => ({
            examId,
            classId: cleanClassId,
            sectionId: cleanSectionId,
            ...entry,
        }))
    );

    const configurations = await getExamSubjectConfigs(
        examId,
        cleanClassId,
        cleanSectionId
    );

    const configCount = await countExamSubjectConfigs(examId);

    return { configurations, totalConfigured: configCount };
};

export const getConfigurationForCombination = async (examId, classId, sectionId) => {
    const exam = await getExamById(examId);

    if (!exam) {
        throw fail("Exam not found.", 404);
    }

    return await getExamSubjectConfigs(examId, classId, sectionId);
};
