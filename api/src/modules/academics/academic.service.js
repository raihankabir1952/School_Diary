
import {
    createAcademicYear,
    generateAcademicYearId,
    getAcademicYearById,
    getAcademicYears,
    updateAcademicYear,
    unsetCurrentAcademicYears,
    createClass,
    generateClassId,
    getClassById,
    getClasses,
    updateClass,
    createSection,
    generateSectionId,
    getSectionById,
    getSections,
    updateSection,
    countActiveSections,
    createSubject,
    generateSubjectId,
    getSubjectById,
    getSubjects,
    updateSubject,
    createClassSubject,
    generateClassSubjectId,
    getClassSubjectById,
    getClassSubjects,
    updateClassSubject,
    countActiveClassSubjectsForSubject,
} from "./academic.model.js";

const STATUSES = ["ACTIVE", "INACTIVE"];

// Domain errors carry a code the controller maps to HTTP status:
// NOT_FOUND -> 404, DUPLICATE -> 409, anything else -> 400.
const makeError = (message, code) => {
    const error = new Error(message);
    if (code) error.code = code;
    return error;
};

const notFoundError = (message) => makeError(message, "NOT_FOUND");
const duplicateError = (message) => makeError(message, "DUPLICATE");

// Convert a MongoDB duplicate-key error (unique index violation)
// into a domain DUPLICATE error.
const withDuplicateGuard = async (operation, duplicateMessage) => {
    try {
        return await operation();
    } catch (error) {
        if (error.code === 11000) {
            throw duplicateError(duplicateMessage);
        }
        throw error;
    }
};

const normalizeName = (value) => String(value || "").trim();

const requireString = (field, value) => {
    if (typeof value !== "string" || !value.trim()) {
        throw new Error(`${field} is required.`);
    }
    return value.trim();
};

const optionalString = (field, value) => {
    if (value === undefined) return undefined;
    if (typeof value !== "string") {
        throw new Error(`${field} must be a string.`);
    }
    return value.trim();
};

// Returns undefined when not provided, null when cleared, else a Date.
const optionalDate = (field, value) => {
    if (value === undefined) return undefined;
    if (value === null || value === "") return null;

    const parsed = new Date(value);

    if (Number.isNaN(parsed.getTime())) {
        throw new Error(`Invalid ${field}.`);
    }

    return parsed;
};

const validateStatus = (value) => {
    if (!STATUSES.includes(value)) {
        throw new Error("Invalid status.");
    }
    return value;
};

// List status filter: explicit status wins; includeInactive=true
// returns everything; otherwise ACTIVE records only.
const resolveStatusFilter = (query = {}) => {
    const status = String(query.status || "").trim();

    if (status) {
        return validateStatus(status);
    }

    if (query.includeInactive === "true") {
        return null;
    }

    return "ACTIVE";
};

const validateDisplayOrder = (value) => {
    if (value === undefined) return undefined;

    const order = Number(value);

    if (!Number.isInteger(order) || order < 0) {
        throw new Error("Display order must be a number greater than or equal to 0.");
    }

    return order;
};

const validateGradeLevel = (value) => {
    if (value === undefined || value === null || value === "") return null;

    const level = Number(value);

    if (!Number.isInteger(level) || level < 1 || level > 20) {
        throw new Error("Grade level must be a whole number between 1 and 20.");
    }

    return level;
};

// ================= Academic Years =================

const validateAcademicYearName = (value) => {
    const name = requireString("name", value);

    if (!/^\d{4}-\d{4}$/.test(name)) {
        throw new Error("Academic year must be in YYYY-YYYY format.");
    }

    return name;
};

export const createAcademicYearRecord = async (data = {}) => {
    const name = validateAcademicYearName(data.name);
    const startDate = optionalDate("startDate", data.startDate) ?? null;
    const endDate = optionalDate("endDate", data.endDate) ?? null;

    if (startDate && endDate && startDate >= endDate) {
        throw new Error("Start date must be before end date.");
    }

    const existing = await getAcademicYears(null);
    if (existing.some((year) => year.name === name)) {
        throw duplicateError("Academic year already exists.");
    }

    const yearId = await generateAcademicYearId();

    return await withDuplicateGuard(
        () =>
            createAcademicYear({
                yearId,
                name,
                startDate,
                endDate,
                isCurrent: false,
                status: "ACTIVE",
            }),
        "Academic year already exists."
    );
};

export const getAcademicYearsList = async (query = {}) =>
    await getAcademicYears(resolveStatusFilter(query));

export const updateAcademicYearRecord = async (yearId, patchData = {}) => {
    const allowedFields = new Set(["name", "startDate", "endDate"]);
    const providedFields = Object.keys(patchData || {});

    if (providedFields.length === 0) {
        throw new Error("No academic year information provided.");
    }

    for (const field of providedFields) {
        if (!allowedFields.has(field)) {
            throw new Error(`${field} cannot be updated.`);
        }
    }

    const year = await getAcademicYearById(yearId);

    if (!year) return null;

    const updateData = {};

    if (patchData.name !== undefined) {
        updateData.name = validateAcademicYearName(patchData.name);

        const existing = await getAcademicYears(null);
        if (
            existing.some(
                (other) =>
                    other.name === updateData.name && other._id.toString() !== year._id.toString()
            )
        ) {
            throw duplicateError("Academic year already exists.");
        }
    }

    const startDate = optionalDate("startDate", patchData.startDate);
    if (startDate !== undefined) updateData.startDate = startDate;

    const endDate = optionalDate("endDate", patchData.endDate);
    if (endDate !== undefined) updateData.endDate = endDate;

    const effectiveStart =
        startDate !== undefined ? startDate : year.startDate ? new Date(year.startDate) : null;
    const effectiveEnd =
        endDate !== undefined ? endDate : year.endDate ? new Date(year.endDate) : null;

    if (effectiveStart && effectiveEnd && effectiveStart >= effectiveEnd) {
        throw new Error("Start date must be before end date.");
    }

    return await withDuplicateGuard(
        () => updateAcademicYear(yearId, updateData),
        "Academic year already exists."
    );
};

export const setCurrentAcademicYear = async (yearId) => {
    const year = await getAcademicYearById(yearId);

    if (!year) return null;

    if (year.status !== "ACTIVE") {
        throw new Error("Cannot set an inactive academic year as current.");
    }

    if (year.isCurrent) {
        return year;
    }

    await unsetCurrentAcademicYears(year._id);

    return await withDuplicateGuard(
        () => updateAcademicYear(yearId, { isCurrent: true }),
        "Another academic year is already current."
    );
};

export const updateAcademicYearStatus = async (yearId, data = {}) => {
    const status = validateStatus(data.status);
    const year = await getAcademicYearById(yearId);

    if (!year) return null;

    if (status === "INACTIVE" && year.isCurrent) {
        throw new Error(
            "Cannot deactivate the current academic year. Set another academic year as current first."
        );
    }

    return await updateAcademicYear(yearId, { status });
};

// ================= Classes =================

export const createClassRecord = async (data = {}) => {
    const name = requireString("name", data.name);
    const nameLower = name.toLowerCase();
    const gradeLevel = validateGradeLevel(data.gradeLevel);
    const displayOrder = validateDisplayOrder(data.displayOrder) ?? 0;

    const existing = await getClasses(null);
    if (existing.some((cls) => cls.nameLower === nameLower)) {
        throw duplicateError("Class name already exists.");
    }

    const classId = await generateClassId();

    return await withDuplicateGuard(
        () =>
            createClass({
                classId,
                name,
                nameLower,
                gradeLevel,
                displayOrder,
                status: "ACTIVE",
            }),
        "Class name already exists."
    );
};

export const getClassesList = async (query = {}) =>
    await getClasses(resolveStatusFilter(query));

export const updateClassRecord = async (classId, patchData = {}) => {
    const allowedFields = new Set(["name", "gradeLevel", "displayOrder"]);
    const providedFields = Object.keys(patchData || {});

    if (providedFields.length === 0) {
        throw new Error("No class information provided.");
    }

    for (const field of providedFields) {
        if (!allowedFields.has(field)) {
            throw new Error(`${field} cannot be updated.`);
        }
    }

    const cls = await getClassById(classId);

    if (!cls) return null;

    const updateData = {};

    if (patchData.name !== undefined) {
        updateData.name = requireString("name", patchData.name);
        updateData.nameLower = updateData.name.toLowerCase();

        const existing = await getClasses(null);
        if (
            existing.some(
                (other) =>
                    other.nameLower === updateData.nameLower &&
                    other._id.toString() !== cls._id.toString()
            )
        ) {
            throw duplicateError("Class name already exists.");
        }
    }

    if (patchData.gradeLevel !== undefined) {
        updateData.gradeLevel = validateGradeLevel(patchData.gradeLevel);
    }

    const displayOrder = validateDisplayOrder(patchData.displayOrder);
    if (displayOrder !== undefined) {
        updateData.displayOrder = displayOrder;
    }

    return await withDuplicateGuard(
        () => updateClass(classId, updateData),
        "Class name already exists."
    );
};

export const updateClassStatus = async (classId, data = {}) => {
    const status = validateStatus(data.status);
    const cls = await getClassById(classId);

    if (!cls) return null;

    if (status === "INACTIVE") {
        const activeSections = await countActiveSections(classId);

        if (activeSections > 0) {
            throw new Error(
                "Cannot deactivate a class with active sections. Deactivate its sections first."
            );
        }
    }

    return await updateClass(classId, { status });
};

// ================= Sections =================

const assertNoDuplicateSection = async (classId, nameLower, excludeSectionId = null) => {
    const sections = await getSections(classId, null);

    if (
        sections.some(
            (section) =>
                section.nameLower === nameLower &&
                (!excludeSectionId || section._id.toString() !== excludeSectionId.toString())
        )
    ) {
        throw duplicateError("Section name already exists for this class.");
    }
};

export const createSectionRecord = async (data = {}) => {
    const classId = requireString("classId", data.classId);
    const name = requireString("name", data.name);
    const nameLower = name.toLowerCase();
    const displayOrder = validateDisplayOrder(data.displayOrder) ?? 0;

    const cls = await getClassById(classId);

    if (!cls) {
        throw notFoundError("Class not found.");
    }

    if (cls.status !== "ACTIVE") {
        throw new Error("Cannot create a section under an inactive class.");
    }

    await assertNoDuplicateSection(classId, nameLower);

    const sectionId = await generateSectionId();

    return await withDuplicateGuard(
        () =>
            createSection({
                sectionId,
                classId,
                name,
                nameLower,
                displayOrder,
                status: "ACTIVE",
            }),
        "Section name already exists for this class."
    );
};

export const getSectionsList = async (query = {}) => {
    const classId = String(query.classId || "").trim() || null;

    if (classId && !(await getClassById(classId))) {
        throw notFoundError("Class not found.");
    }

    return await getSections(classId, resolveStatusFilter(query));
};

export const updateSectionRecord = async (sectionId, patchData = {}) => {
    const allowedFields = new Set(["name", "displayOrder", "classId"]);
    const providedFields = Object.keys(patchData || {});

    if (providedFields.length === 0) {
        throw new Error("No section information provided.");
    }

    for (const field of providedFields) {
        if (!allowedFields.has(field)) {
            throw new Error(`${field} cannot be updated.`);
        }
    }

    const section = await getSectionById(sectionId);

    if (!section) return null;

    const updateData = {};

    let targetClassId = section.classId;

    if (patchData.classId !== undefined) {
        targetClassId = requireString("classId", patchData.classId);

        const targetClass = await getClassById(targetClassId);

        if (!targetClass) {
            throw notFoundError("Class not found.");
        }

        if (targetClassId !== section.classId && targetClass.status !== "ACTIVE") {
            throw new Error("Cannot move a section to an inactive class.");
        }

        updateData.classId = targetClassId;
    }

    if (patchData.name !== undefined) {
        updateData.name = requireString("name", patchData.name);
        updateData.nameLower = updateData.name.toLowerCase();
    }

    const displayOrder = validateDisplayOrder(patchData.displayOrder);
    if (displayOrder !== undefined) {
        updateData.displayOrder = displayOrder;
    }

    const effectiveNameLower = updateData.nameLower || section.nameLower;

    if (
        updateData.name !== undefined ||
        updateData.classId !== undefined
    ) {
        await assertNoDuplicateSection(
            targetClassId,
            effectiveNameLower,
            section._id
        );
    }

    return await withDuplicateGuard(
        () => updateSection(sectionId, updateData),
        "Section name already exists for this class."
    );
};

export const updateSectionStatus = async (sectionId, data = {}) => {
    const status = validateStatus(data.status);
    const section = await getSectionById(sectionId);

    if (!section) return null;

    return await updateSection(sectionId, { status });
};

// ================= Subjects =================

export const createSubjectRecord = async (data = {}) => {
    const name = requireString("name", data.name);
    const nameLower = name.toLowerCase();
    const code = optionalString("code", data.code) || null;

    const existing = await getSubjects(null);
    if (existing.some((subject) => subject.nameLower === nameLower)) {
        throw duplicateError("Subject name already exists.");
    }

    const subjectId = await generateSubjectId();

    return await withDuplicateGuard(
        () =>
            createSubject({
                subjectId,
                name,
                nameLower,
                code,
                status: "ACTIVE",
            }),
        "Subject name already exists."
    );
};

export const getSubjectsList = async (query = {}) => {
    const status = resolveStatusFilter(query);
    const classId = String(query.classId || "").trim();

    if (!classId) {
        return await getSubjects(status);
    }

    const cls = await getClassById(classId);

    if (!cls) {
        throw notFoundError("Class not found.");
    }

    const assignments = await getClassSubjects(
        classId,
        status === "ACTIVE" ? "ACTIVE" : null
    );
    const subjectIds = [
        ...new Set(assignments.map((assignment) => assignment.subjectId)),
    ];

    return await getSubjects(status, subjectIds);
};

export const updateSubjectRecord = async (subjectId, patchData = {}) => {
    const allowedFields = new Set(["name", "code"]);
    const providedFields = Object.keys(patchData || {});

    if (providedFields.length === 0) {
        throw new Error("No subject information provided.");
    }

    for (const field of providedFields) {
        if (!allowedFields.has(field)) {
            throw new Error(`${field} cannot be updated.`);
        }
    }

    const subject = await getSubjectById(subjectId);

    if (!subject) return null;

    const updateData = {};

    if (patchData.name !== undefined) {
        updateData.name = requireString("name", patchData.name);
        updateData.nameLower = updateData.name.toLowerCase();

        const existing = await getSubjects(null);
        if (
            existing.some(
                (other) =>
                    other.nameLower === updateData.nameLower &&
                    other._id.toString() !== subject._id.toString()
            )
        ) {
            throw duplicateError("Subject name already exists.");
        }
    }

    if (patchData.code !== undefined) {
        updateData.code = optionalString("code", patchData.code) || null;
    }

    return await withDuplicateGuard(
        () => updateSubject(subjectId, updateData),
        "Subject name already exists."
    );
};

export const updateSubjectStatus = async (subjectId, data = {}) => {
    const status = validateStatus(data.status);
    const subject = await getSubjectById(subjectId);

    if (!subject) return null;

    if (status === "INACTIVE") {
        const activeAssignments =
            await countActiveClassSubjectsForSubject(subjectId);

        if (activeAssignments > 0) {
            throw new Error(
                "Cannot deactivate a subject with active class assignments. Remove its class assignments first."
            );
        }
    }

    return await updateSubject(subjectId, { status });
};

// ================= Class Subjects =================

export const assignSubjectToClass = async (classId, data = {}) => {
    const subjectId = requireString("subjectId", data.subjectId);
    const academicYearId =
        data.academicYearId === undefined ||
        data.academicYearId === null ||
        data.academicYearId === ""
            ? null
            : requireString("academicYearId", data.academicYearId);

    const cls = await getClassById(classId);

    if (!cls) {
        throw notFoundError("Class not found.");
    }

    if (cls.status !== "ACTIVE") {
        throw new Error("Cannot assign subjects to an inactive class.");
    }

    const subject = await getSubjectById(subjectId);

    if (!subject) {
        throw notFoundError("Subject not found.");
    }

    if (subject.status !== "ACTIVE") {
        throw new Error("Cannot assign an inactive subject to a class.");
    }

    if (academicYearId) {
        const year = await getAcademicYearById(academicYearId);

        if (!year) {
            throw notFoundError("Academic year not found.");
        }

        if (year.status !== "ACTIVE") {
            throw new Error("Cannot assign subjects for an inactive academic year.");
        }
    }

    const assignments = await getClassSubjects(classId, null);

    if (
        assignments.some(
            (assignment) =>
                assignment.subjectId === subjectId &&
                (assignment.academicYearId || null) === academicYearId
        )
    ) {
        throw duplicateError("Subject is already assigned to this class.");
    }

    const classSubjectId = await generateClassSubjectId();

    return await withDuplicateGuard(
        () =>
            createClassSubject({
                classSubjectId,
                classId,
                subjectId,
                academicYearId,
                status: "ACTIVE",
            }),
        "Subject is already assigned to this class."
    );
};

export const getClassSubjectsList = async (classId) => {
    const cls = await getClassById(classId);

    if (!cls) return null;

    const assignments = await getClassSubjects(classId, null);

    const subjects = [];

    for (const assignment of assignments) {
        const subject = await getSubjectById(assignment.subjectId);

        subjects.push({
            ...assignment,
            subjectName: subject?.name || null,
            subjectCode: subject?.code || null,
            subjectStatus: subject?.status || null,
        });
    }

    return {
        classId: cls.classId,
        className: cls.name,
        assignments: subjects,
    };
};

export const updateClassSubjectStatus = async (classSubjectId, data = {}) => {
    const status = validateStatus(data.status);
    const assignment = await getClassSubjectById(classSubjectId);

    if (!assignment) return null;

    return await updateClassSubject(classSubjectId, { status });
};
