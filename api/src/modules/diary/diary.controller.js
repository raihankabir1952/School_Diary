
import {
    createDiary as saveDiary,
    getDiaryById,
    getDiaryByTeacher,
    getAllDiaries,
    updateDiaryById,
    deleteDiaryById,
    getDiaryForClass,
} from "./diary.service.js";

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

const fail = (message, status = 400) => {
    const error = new Error(message);
    error.status = status;
    throw error;
};

const sendError = (res, error) => {
    console.error("Diary error:", error);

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

// Validate Diary Input
const validateDiaryData = (data) => {
    const requiredFields = [
        "title",
        "description",
        "classId",
        "sectionId",
        "subjectId",
        "date",
    ];

    for (const field of requiredFields) {
        if (
            typeof data[field] !== "string" ||
            !data[field].trim()
        ) {
            fail(`${field} is required.`);
        }
    }

    const diaryDate = new Date(data.date);

    if (Number.isNaN(diaryDate.getTime())) {
        fail("Invalid diary date.");
    }

    const allowedStatuses = ["DRAFT", "PUBLISHED"];
    const status = data.status || "PUBLISHED";

    if (!allowedStatuses.includes(status)) {
        fail("Invalid diary status.");
    }

    return {
        title: data.title.trim(),
        description: data.description.trim(),
        classId: data.classId.trim(),
        sectionId: data.sectionId.trim(),
        subjectId: data.subjectId.trim(),
        date: diaryDate,
        status,
    };
};

// Add display names to Diaries
const addDiaryNames = async (diaries) => {
    return await Promise.all(
        diaries.map(async (item) => {
            const [classData, sectionData, subject] =
                await Promise.all([
                    getClassById(item.classId),
                    getSectionById(item.sectionId),
                    getSubjectById(item.subjectId),
                ]);

            return {
                ...item,
                className: classData?.name || item.classId,
                sectionName: sectionData?.name || item.sectionId,
                subjectName: subject?.name || item.subjectId,
            };
        })
    );
};

// Teacher: Create Diary
export const createDiary = async (req, res) => {
    try {
        const teacher = await getTeacher(req.user.id);
        const data = validateDiaryData(req.body || {});

        validateTeacherAssignment(teacher, data);

        const diary = await saveDiary({
            ...data,
            teacherId: teacher.teacherId,
            teacherName: teacher.name,
        });

        const [result] = await addDiaryNames([diary]);

        return res.status(201).json({
            success: true,
            message: "Diary created successfully.",
            data: result,
        });
    } catch (error) {
        return sendError(res, error);
    }
};

// Teacher: Get Own Diaries
export const getMyDiaries = async (req, res) => {
    try {
        const teacher = await getTeacher(req.user.id);

        const diaries = await getDiaryByTeacher(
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

        const diariesWithNames = await addDiaryNames(diaries);

        return res.status(200).json({
            success: true,
            data: diariesWithNames,
            assignments,
        });
    } catch (error) {
        return sendError(res, error);
    }
};

// Teacher: Update Own Diary
export const updateDiary = async (req, res) => {
    try {
        const teacher = await getTeacher(req.user.id);

        const existing = await getDiaryById(
            req.params.diaryId
        );

        if (!existing) {
            fail("Diary not found.", 404);
        }

        if (existing.teacherId !== teacher.teacherId) {
            fail("You cannot update another teacher's diary.", 403);
        }

        const data = validateDiaryData(req.body || {});

        validateTeacherAssignment(teacher, data);

        const updated = await updateDiaryById(
            req.params.diaryId,
            data,
            teacher.teacherId
        );

        const [result] = await addDiaryNames([updated]);

        return res.status(200).json({
            success: true,
            message: "Diary updated successfully.",
            data: result,
        });
    } catch (error) {
        return sendError(res, error);
    }
};

// Teacher: Delete Own Diary
export const deleteDiary = async (req, res) => {
    try {
        const teacher = await getTeacher(req.user.id);

        const existing = await getDiaryById(
            req.params.diaryId
        );

        if (!existing) {
            fail("Diary not found.", 404);
        }

        if (existing.teacherId !== teacher.teacherId) {
            fail("You cannot delete another teacher's diary.", 403);
        }

        await deleteDiaryById(
            req.params.diaryId,
            teacher.teacherId
        );

        return res.status(200).json({
            success: true,
            message: "Diary deleted successfully.",
        });
    } catch (error) {
        return sendError(res, error);
    }
};

// Admin: Get All Diaries
export const getAdminDiaries = async (req, res) => {
    try {
        const diaries = await getAllDiaries();
        const diariesWithNames = await addDiaryNames(diaries);

        return res.status(200).json({
            success: true,
            data: diariesWithNames,
        });
    } catch (error) {
        return sendError(res, error);
    }
};

// Admin: Update Any Diary
export const adminUpdateDiary = async (req, res) => {
    try {
        const existing = await getDiaryById(
            req.params.diaryId
        );

        if (!existing) {
            fail("Diary not found.", 404);
        }

        const data = validateDiaryData(req.body || {});

        const updated = await updateDiaryById(
            req.params.diaryId,
            data
        );

        const [result] = await addDiaryNames([updated]);

        return res.status(200).json({
            success: true,
            message: "Diary updated successfully.",
            data: result,
        });
    } catch (error) {
        return sendError(res, error);
    }
};

// Admin: Delete Any Diary
export const adminDeleteDiary = async (req, res) => {
    try {
        const existing = await getDiaryById(
            req.params.diaryId
        );

        if (!existing) {
            fail("Diary not found.", 404);
        }

        await deleteDiaryById(req.params.diaryId);

        return res.status(200).json({
            success: true,
            message: "Diary deleted successfully.",
        });
    } catch (error) {
        return sendError(res, error);
    }
};

// Student: Get Own Class Published Diaries
export const getStudentDiaries = async (req, res) => {
    try {
        const student = await getStudentByUserId(req.user.id);

        if (!student) {
            fail("Student profile not found.", 404);
        }

        const { classId, sectionId } =
            await resolveStudentClass(student);

        const diaries = await getDiaryForClass(
            classId,
            sectionId
        );

        const diariesWithNames = await addDiaryNames(diaries);

        return res.status(200).json({
            success: true,
            data: diariesWithNames,
        });
    } catch (error) {
        return sendError(res, error);
    }
};

// Parent: Get Linked Child Published Diaries
export const getParentDiaries = async (req, res) => {
    try {
        const studentId = req.query.studentId;

        if (
            typeof studentId !== "string" ||
            !studentId.trim()
        ) {
            fail("Student ID is required.", 400);
        }

        const cleanStudentId = studentId.trim();

        await assertParentCanAccessStudent(
            req.user.id,
            cleanStudentId
        );

        const student = await getStudentForParent(
            cleanStudentId
        );

        if (!student) {
            fail("Student not found.", 404);
        }

        const { classId, sectionId } =
            await resolveStudentClass(student);

        const diaries = await getDiaryForClass(
            classId,
            sectionId
        );

        const diariesWithNames = await addDiaryNames(diaries);

        return res.status(200).json({
            success: true,
            data: diariesWithNames,
        });
    } catch (error) {
        return sendError(res, error);
    }
};
