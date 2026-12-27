import {
    createRoutine,
    generateRoutineId,
    getRoutineById,
    getRoutines,
    updateRoutine,
    deleteRoutine,
    ROUTINE_WEEKDAYS,
} from "./routine.model.js";

import {
    getClassById,
    getSectionById,
    getSubjectById,
    getClassSubjects,
    getClasses,
    getSections,
    getSubjects,
} from "../academics/academic.model.js";

import { getTeacherById } from "../teachers/teacher.model.js";
import { getTeacherByUserId } from "../teachers/teacher.model.js";
import { getMyStudentProfile } from "../students/student.service.js";
import { getMyChild } from "../parents/parent.service.js";

const DAY_ORDER = Object.fromEntries(
    ROUTINE_WEEKDAYS.map((day, index) => [day, index + 1])
);

const ROUTINE_FIELDS = [
    "classId",
    "sectionId",
    "subjectId",
    "teacherId",
    "day",
    "startTime",
    "endTime",
];

const ALLOWED_ROUTINE_FILTERS = new Set(["classId", "sectionId", "day"]);

const throwError = (message, statusCode = 400) => {
    const error = new Error(message);
    error.statusCode = statusCode;
    throw error;
};

const isSupportedDay = (day) =>
    Object.prototype.hasOwnProperty.call(DAY_ORDER, day);

const withRoutineTeacherFields = (routine) => ({
    ...routine,
    teacherId: routine.teacherId ?? null,
    teacherName: routine.teacherName ?? null,
});

const validateRoutineFilters = (filters = {}) => {
    if (
        !filters ||
        typeof filters !== "object" ||
        Array.isArray(filters)
    ) {
        throwError("Invalid routine filters.");
    }

    const validatedFilters = {};

    for (const [field, value] of Object.entries(filters)) {
        if (!ALLOWED_ROUTINE_FILTERS.has(field)) {
            throwError(`Unsupported routine filter: ${field}.`);
        }

        if (typeof value !== "string" || !value.trim()) {
            throwError(`Invalid ${field} filter.`);
        }

        const normalizedValue = value.trim();

        if (field === "day" && !isSupportedDay(normalizedValue)) {
            throwError("Invalid day. Use Saturday to Thursday.");
        }

        validatedFilters[field] = normalizedValue;
    }

    return validatedFilters;
};

// Validate routine data
const validateRoutineData = async (data) => {
    if (!data || typeof data !== "object" || Array.isArray(data)) {
        throwError("Routine data must be an object.");
    }

    if (
        ROUTINE_FIELDS.some(
            (field) =>
                typeof data[field] !== "string" || !data[field].trim()
        )
    ) {
        throwError("All routine fields are required.");
    }

    const classId = data.classId.trim();
    const sectionId = data.sectionId.trim();
    const subjectId = data.subjectId.trim();
    const teacherId = data.teacherId.trim();
    const day = data.day.trim();
    const startTime = data.startTime.trim();
    const endTime = data.endTime.trim();

    if (!isSupportedDay(day)) {
        throwError("Invalid day. Use Saturday to Thursday.");
    }

    const timeRegex = /^([01]\d|2[0-3]):([0-5]\d)$/;

    if (!timeRegex.test(startTime) || !timeRegex.test(endTime)) {
        throwError("Invalid time format. Use HH:MM.");
    }

    if (startTime >= endTime) {
        throwError("End time must be later than start time.");
    }

    const classData = await getClassById(classId);

    if (!classData || classData.status !== "ACTIVE") {
        throwError("Class not found or inactive.", 404);
    }

    const sectionData = await getSectionById(sectionId);

    if (
        !sectionData ||
        sectionData.status !== "ACTIVE" ||
        sectionData.classId !== classId
    ) {
        throwError("Invalid section for the selected class.", 404);
    }

    const subjectData = await getSubjectById(subjectId);

    if (!subjectData || subjectData.status !== "ACTIVE") {
        throwError("Subject not found or inactive.", 404);
    }

    const classSubjects = await getClassSubjects(classId, "ACTIVE");

    if (!classSubjects.some((item) => item.subjectId === subjectId)) {
        throwError(
            "Subject is not assigned to the selected class and section.",
            400
        );
    }

    const teacherData = await getTeacherById(teacherId);

    if (!teacherData) {
        throwError("Teacher not found.", 404);
    }

    if (teacherData.accountStatus !== "ACTIVE") {
        throwError("Teacher account is not active.", 400);
    }

    const teacherAssignments = Array.isArray(teacherData.assignedAssignments)
        ? teacherData.assignedAssignments
        : [];

    if (
        !teacherAssignments.some(
            (assignment) =>
                assignment &&
                assignment.classId === classId &&
                assignment.sectionId === sectionId
        )
    ) {
        throwError(
            "Teacher is not assigned to the selected class and section.",
            400
        );
    }

    const teacherName =
        typeof teacherData.name === "string" ? teacherData.name.trim() : "";

    if (!teacherName) {
        throwError("Teacher name is missing.", 400);
    }

    return {
        classId,
        sectionId,
        subjectId,
        teacherId,
        teacherName,
        day,
        dayOrder: DAY_ORDER[day],
        startTime,
        endTime,
    };
};

// Check class/section time overlap
const checkRoutineOverlap = async (routineData, excludeId = null) => {
    const existingRoutines = await getRoutines({
        classId: routineData.classId,
        sectionId: routineData.sectionId,
        day: routineData.day,
    });

    const hasOverlap = existingRoutines.some((routine) => {
        if (excludeId && routine.routineId === excludeId) {
            return false;
        }

        return (
            routineData.startTime < routine.endTime &&
            routineData.endTime > routine.startTime
        );
    });

    if (hasOverlap) {
        throwError("This time slot already has another class routine.", 409);
    }
};

// Check teacher schedule overlap across classes/sections on the same day
const checkTeacherOverlap = async (routineData, excludeId = null) => {
    const existingRoutines = await getRoutines({
        teacherId: routineData.teacherId,
        day: routineData.day,
    });

    const hasOverlap = existingRoutines.some((routine) => {
        if (excludeId && routine.routineId === excludeId) {
            return false;
        }

        return (
            routineData.startTime < routine.endTime &&
            routineData.endTime > routine.startTime
        );
    });

    if (hasOverlap) {
        throwError(
            "This teacher already has another routine during this time.",
            409
        );
    }
};

// Create routine
export const createRoutineRecord = async (data) => {
    const routineData = await validateRoutineData(data);

    await checkRoutineOverlap(routineData);
    await checkTeacherOverlap(routineData);

    const newRoutine = {
        routineId: await generateRoutineId(),
        ...routineData,
        createdAt: new Date(),
        updatedAt: new Date(),
    };

    return withRoutineTeacherFields(await createRoutine(newRoutine));
};

// Get all routines
export const getRoutinesList = async (filters = {}) => {
    const routines = await getRoutines(validateRoutineFilters(filters));

    return routines.map(withRoutineTeacherFields);
};

// Get routine details
export const getRoutineDetails = async (routineId) => {
    const routine = await getRoutineById(routineId);

    if (!routine) {
        throwError("Routine not found.", 404);
    }

    return withRoutineTeacherFields(routine);
};

// Update routine
export const updateRoutineRecord = async (routineId, data) => {
    const existingRoutine = await getRoutineById(routineId);

    if (!existingRoutine) {
        throwError("Routine not found.", 404);
    }

    const routineData = await validateRoutineData(data);

    await checkRoutineOverlap(routineData, routineId);
    await checkTeacherOverlap(routineData, routineId);

    const updateData = {
        ...routineData,
        updatedAt: new Date(),
    };

    return withRoutineTeacherFields(
        await updateRoutine(routineId, updateData)
    );
};

// Delete routine
export const deleteRoutineRecord = async (routineId) => {
    const existingRoutine = await getRoutineById(routineId);

    if (!existingRoutine) {
        throwError("Routine not found.", 404);
    }

    return await deleteRoutine(routineId);
};

// Get logged-in student's routine
export const getStudentRoutine = async (userId) => {
    const student = await getMyStudentProfile(userId);

    if (student.accountStatus !== "ACTIVE") {
        throwError("Your student account is not active.", 403);
    }

    // Find student's class
    const classes = await getClasses("ACTIVE");

    const studentClass = classes.find(
        (item) =>
            item.name.trim().toLowerCase() ===
            student.className.trim().toLowerCase()
    );

    if (!studentClass) {
        throwError("Your assigned class was not found.", 404);
    }

    // Find student's section
    const sections = await getSections(studentClass.classId, "ACTIVE");

    const studentSection = sections.find(
        (item) =>
            item.name.trim().toLowerCase() ===
            student.sectionName.trim().toLowerCase()
    );

    if (!studentSection) {
        throwError("Your assigned section was not found.", 404);
    }

    // Get routines for student's class and section
    const routines = await getRoutines({
        classId: studentClass.classId,
        sectionId: studentSection.sectionId,
    });

    // Get subject names
    const subjects = await getSubjects();

    const subjectMap = new Map(
        subjects.map((subject) => [
            subject.subjectId,
            subject.name,
        ])
    );

    return routines.map((routine) => ({
        ...withRoutineTeacherFields(routine),
        subjectName: subjectMap.get(routine.subjectId) || "Unknown Subject",
    }));
};
// Get logged-in teacher's routine
export const getTeacherRoutine = async (userId) => {
    const teacher = await getTeacherByUserId(userId);

    if (!teacher) {
        throwError("Teacher profile not found.", 404);
    }

    if (teacher.accountStatus !== "ACTIVE") {
        throwError("Your teacher account is not active.", 403);
    }

    // Get routines assigned to this teacher
    const routines = await getRoutines({
        teacherId: teacher.teacherId,
    });

    // Get subject names
    const subjects = await getSubjects();

    const subjectMap = new Map(
        subjects.map((subject) => [
            subject.subjectId,
            subject.name,
        ])
    );

    return routines.map((routine) => ({
        ...withRoutineTeacherFields(routine),
        subjectName:
            subjectMap.get(routine.subjectId) || "Unknown Subject",
    }));
};
// Get linked child's routine for logged-in parent
export const getParentChildRoutine = async (parentUserId, studentId) => {
    let student;

    try {
        // Verify parent-child relationship and get student profile
        student = await getMyChild(parentUserId, studentId);
    } catch (error) {
        throwError(
            error.message || "Unable to access this student.",
            error.status || 500
        );
    }

    if (student.accountStatus !== "ACTIVE") {
        throwError("Student account is not active.", 403);
    }

    // Find student's class
    const classes = await getClasses("ACTIVE");

    const studentClass = classes.find(
        (item) =>
            item.name.trim().toLowerCase() ===
            student.className.trim().toLowerCase()
    );

    if (!studentClass) {
        throwError("Student's assigned class was not found.", 404);
    }

    // Find student's section
    const sections = await getSections(studentClass.classId, "ACTIVE");

    const studentSection = sections.find(
        (item) =>
            item.name.trim().toLowerCase() ===
            student.sectionName.trim().toLowerCase()
    );

    if (!studentSection) {
        throwError("Student's assigned section was not found.", 404);
    }

    // Get routines for the linked child's class and section
    const routines = await getRoutines({
        classId: studentClass.classId,
        sectionId: studentSection.sectionId,
    });

    // Get subject names
    const subjects = await getSubjects();

    const subjectMap = new Map(
        subjects.map((subject) => [
            subject.subjectId,
            subject.name,
        ])
    );

    return routines.map((routine) => ({
        ...withRoutineTeacherFields(routine),
        subjectName:
            subjectMap.get(routine.subjectId) || "Unknown Subject",
        className: studentClass.name,
        sectionName: studentSection.name,
    }));
};
