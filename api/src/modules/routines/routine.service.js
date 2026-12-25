import {
    createRoutine,
    generateRoutineId,
    getRoutineById,
    getRoutines,
    updateRoutine,
    deleteRoutine,
} from "./routine.model.js";

import {
    getClassById,
    getSectionById,
    getSubjectById,
    getClasses,
    getSections,
    getSubjects,
} from "../academics/academic.model.js";

import { getMyStudentProfile } from "../students/student.service.js";

const DAY_ORDER = {
    Saturday: 1,
    Sunday: 2,
    Monday: 3,
    Tuesday: 4,
    Wednesday: 5,
    Thursday: 6,
};

const throwError = (message, statusCode = 400) => {
    const error = new Error(message);
    error.statusCode = statusCode;
    throw error;
};

// Validate routine data
const validateRoutineData = async (data) => {
    const {
        classId,
        sectionId,
        subjectId,
        day,
        startTime,
        endTime,
    } = data;

    if (
        !classId ||
        !sectionId ||
        !subjectId ||
        !day ||
        !startTime ||
        !endTime
    ) {
        throwError("All routine fields are required.");
    }

    if (!DAY_ORDER[day]) {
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

    return {
        classId,
        sectionId,
        subjectId,
        day,
        dayOrder: DAY_ORDER[day],
        startTime,
        endTime,
    };
};

// Check time overlap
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

// Create routine
export const createRoutineRecord = async (data) => {
    const routineData = await validateRoutineData(data);

    await checkRoutineOverlap(routineData);

    const newRoutine = {
        routineId: await generateRoutineId(),
        ...routineData,
        createdAt: new Date(),
        updatedAt: new Date(),
    };

    return await createRoutine(newRoutine);
};

// Get all routines
export const getRoutinesList = async (filters = {}) => {
    return await getRoutines(filters);
};

// Get routine details
export const getRoutineDetails = async (routineId) => {
    const routine = await getRoutineById(routineId);

    if (!routine) {
        throwError("Routine not found.", 404);
    }

    return routine;
};

// Update routine
export const updateRoutineRecord = async (routineId, data) => {
    const existingRoutine = await getRoutineById(routineId);

    if (!existingRoutine) {
        throwError("Routine not found.", 404);
    }

    const routineData = await validateRoutineData(data);

    await checkRoutineOverlap(routineData, routineId);

    const updateData = {
        ...routineData,
        updatedAt: new Date(),
    };

    return await updateRoutine(routineId, updateData);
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
        ...routine,
        subjectName: subjectMap.get(routine.subjectId) || "Unknown Subject",
    }));
};