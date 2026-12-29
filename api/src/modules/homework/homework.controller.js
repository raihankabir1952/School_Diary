import {
    createHomework as saveHomework,
    getHomeworkById,
    getHomeworkByTeacher,
    updateHomeworkById,
    deleteHomeworkById,
    getHomeworkForClass,
} from "./homework.service.js";

import { getTeacherByUserId } from "../teachers/teacher.model.js";
import { getStudentByUserId } from "../students/student.model.js";

import {
    getStudentForParent,
} from "../parents/parent.model.js";

import {
    assertParentCanAccessStudent,
} from "../parents/parent.service.js";

import {
    getClasses,
    getSections,
    getClassById,
    getSectionById,
    getSubjects,
    getSubjectById,
} from "../academics/academic.model.js";

import {
    notifyHomeworkCreated,
    notifyHomeworkUpdated,
} from "../notifications/notification.events.js";

const fail = (message, status = 400) => {
    const error = new Error(message);
    error.status = status;
    throw error;
};

const sendError = (res, error) => {
    console.error("Homework error:", error);

    return res.status(error.status || 500).json({
        success: false,
        message: error.message || "Something went wrong.",
    });
};

// Get active Class and Section IDs from Student profile
const resolveStudentClass = async (student) => {
    if (!student?.className || !student?.sectionName) {
        fail("Student class or section information is missing.", 400);
    }

    const classes = await getClasses("ACTIVE");

    const classData = classes.find(
        (item) => item.name === student.className
    );

    if (!classData) {
        fail("Student class not found.", 404);
    }

    const sections = await getSections(
        classData.classId,
        "ACTIVE"
    );

    const sectionData = sections.find(
        (item) => item.name === student.sectionName
    );

    if (!sectionData) {
        fail("Student section not found.", 404);
    }

    return {
        classId: classData.classId,
        sectionId: sectionData.sectionId,
    };
};

// Get Active Teacher
const getTeacher = async (userId) => {
    const teacher = await getTeacherByUserId(userId);

    if (!teacher || teacher.accountStatus !== "ACTIVE") {
        fail("Active teacher profile not found.", 403);
    }

    return teacher;
};

// Validate Teacher Assignment
const validateTeacherAssignment = (teacher, data) => {
    const assignments = teacher.assignedAssignments || [];

    const isAssigned = assignments.some(
        (assignment) =>
            assignment.classId === data.classId &&
            assignment.sectionId === data.sectionId &&
            Array.isArray(assignment.subjectIds) &&
            assignment.subjectIds.includes(data.subjectId)
    );

    if (!isAssigned) {
        fail(
            "You are not assigned to this class, section and subject.",
            403
        );
    }
};

// Validate Homework Input
const validateHomeworkData = (data) => {
    const requiredFields = [
        "title",
        "description",
        "classId",
        "sectionId",
        "subjectId",
        "dueDate",
    ];

    for (const field of requiredFields) {
        if (
            typeof data[field] !== "string" ||
            !data[field].trim()
        ) {
            fail(`${field} is required.`);
        }
    }

    const dueDate = new Date(data.dueDate);

    if (Number.isNaN(dueDate.getTime())) {
        fail("Invalid due date.");
    }

    return {
        title: data.title.trim(),
        description: data.description.trim(),
        classId: data.classId.trim(),
        sectionId: data.sectionId.trim(),
        subjectId: data.subjectId.trim(),
        dueDate,
    };
};

// Teacher: Create Homework
export const createHomework = async (req, res) => {
    try {
        const teacher = await getTeacher(req.user.id);
        const data = validateHomeworkData(req.body || {});

        validateTeacherAssignment(teacher, data);

        const homework = await saveHomework({
            ...data,
            teacherId: teacher.teacherId,
            teacherName: teacher.name,
            status: "PUBLISHED",
        });

        await notifyHomeworkCreated(homework);

        return res.status(201).json({
            success: true,
            message: "Homework created successfully.",
            data: homework,
        });
    } catch (error) {
        return sendError(res, error);
    }
};

// Teacher: Get Own Homework
export const getMyHomework = async (req, res) => {
    try {
        const teacher = await getTeacher(req.user.id);

        const homework = await getHomeworkByTeacher(
            teacher.teacherId
        );

        const assignments = await Promise.all(
            (teacher.assignedAssignments || []).map(
                async (assignment) => {
                    const [classData, sectionData, subjects] =
                        await Promise.all([
                            getClassById(assignment.classId),
                            getSectionById(assignment.sectionId),
                            getSubjects(
                                "ACTIVE",
                                assignment.subjectIds || []
                            ),
                        ]);

                    return {
                        classId: assignment.classId,
                        className: classData?.name || assignment.classId,

                        sectionId: assignment.sectionId,
                        sectionName:
                            sectionData?.name || assignment.sectionId,

                        subjects: subjects.map((subject) => ({
                            subjectId: subject.subjectId,
                            subjectName: subject.name,
                        })),
                    };
                }
            )
        );

        const homeworkWithNames = homework.map((item) => {
            const assignment = assignments.find(
                (entry) =>
                    entry.classId === item.classId &&
                    entry.sectionId === item.sectionId
            );

            const subject = assignment?.subjects.find(
                (entry) => entry.subjectId === item.subjectId
            );

            return {
                ...item,
                className: assignment?.className || item.classId,
                sectionName:
                    assignment?.sectionName || item.sectionId,
                subjectName: subject?.subjectName || item.subjectId,
            };
        });

        return res.status(200).json({
            success: true,
            data: homeworkWithNames,
            assignments,
        });
    } catch (error) {
        return sendError(res, error);
    }
};

// Teacher: Update Own Homework
export const updateHomework = async (req, res) => {
    try {
        const teacher = await getTeacher(req.user.id);

        const existing = await getHomeworkById(
            req.params.homeworkId
        );

        if (!existing) {
            fail("Homework not found.", 404);
        }

        if (existing.teacherId !== teacher.teacherId) {
            fail("You cannot update another teacher's homework.", 403);
        }

        const data = validateHomeworkData(req.body || {});

        validateTeacherAssignment(teacher, data);

        const updated = await updateHomeworkById(
            req.params.homeworkId,
            teacher.teacherId,
            data
        );

        if (updated) {
            const previousDescription = String(existing.description || "").trim();
            const nextDescription = String(updated.description || "").trim();
            const previousDueTime = new Date(existing.dueDate).getTime();
            const nextDueTime = new Date(updated.dueDate).getTime();
            const instructionsChanged = previousDescription !== nextDescription;
            const deadlineChanged =
                Number.isFinite(previousDueTime) && Number.isFinite(nextDueTime)
                    ? previousDueTime !== nextDueTime
                    : String(existing.dueDate || "") !== String(updated.dueDate || "");

            if (instructionsChanged || deadlineChanged) {
                await notifyHomeworkUpdated(updated);
            }
        }

        return res.status(200).json({
            success: true,
            message: "Homework updated successfully.",
            data: updated,
        });
    } catch (error) {
        return sendError(res, error);
    }
};

// Teacher: Delete Own Homework
export const deleteHomework = async (req, res) => {
    try {
        const teacher = await getTeacher(req.user.id);

        const existing = await getHomeworkById(
            req.params.homeworkId
        );

        if (!existing) {
            fail("Homework not found.", 404);
        }

        if (existing.teacherId !== teacher.teacherId) {
            fail("You cannot delete another teacher's homework.", 403);
        }

        await deleteHomeworkById(
            req.params.homeworkId,
            teacher.teacherId
        );

        return res.status(200).json({
            success: true,
            message: "Homework deleted successfully.",
        });
    } catch (error) {
        return sendError(res, error);
    }
};

// Student: Get Own Class Homework
export const getStudentHomework = async (req, res) => {
    try {
        const student = await getStudentByUserId(req.user.id);

        if (!student) {
            fail("Student profile not found.", 404);
        }

        const { classId, sectionId } =
            await resolveStudentClass(student);

        const homework = await getHomeworkForClass(
            classId,
            sectionId
        );

        return res.status(200).json({
            success: true,
            data: homework,
        });
    } catch (error) {
        return sendError(res, error);
    }
};

// Parent: Get Linked Child Homework

export const getParentHomework = async (req, res) => {
    try {
        const studentId = req.query.studentId;

        if (
            typeof studentId !== "string" ||
            !studentId.trim()
        ) {
            fail("Student ID is required.", 400);
        }

        const cleanStudentId = studentId.trim();

        // Verify parent-child relationship
        await assertParentCanAccessStudent(
            req.user.id,
            cleanStudentId
        );

        // Get student
        const student = await getStudentForParent(
            cleanStudentId
        );

        if (!student) {
            fail("Student not found.", 404);
        }

        // Resolve student's class and section
        const { classId, sectionId } =
            await resolveStudentClass(student);

        // Get published homework
        const homework = await getHomeworkForClass(
            classId,
            sectionId
        );

        // Get class and section names
        const [classData, sectionData] = await Promise.all([
            getClassById(classId),
            getSectionById(sectionId),
        ]);

        // Add display names to homework
        const homeworkWithNames = await Promise.all(
            homework.map(async (item) => {
                const subject = await getSubjectById(
                    item.subjectId
                );

                return {
                    ...item,
                    className: classData?.name || classId,
                    sectionName: sectionData?.name || sectionId,
                    subjectName:
                        subject?.name || item.subjectId,
                };
            })
        );

        return res.status(200).json({
            success: true,
            data: homeworkWithNames,
        });
    } catch (error) {
        return sendError(res, error);
    }
};
