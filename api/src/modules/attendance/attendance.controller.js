import {
    correctAdminAttendance,
    getAdminAttendanceList,
    getAdminAttendanceSummary,
    getAdminStudentAttendance,
    getParentChildAttendance,
    getStudentOwnAttendance,
    getTeacherAssignments as getTeacherAssignmentsService,
    getTeacherAttendanceForDate,
    getTeacherStudents as getTeacherStudentsService,
    submitTeacherAttendance,
    updateTeacherAttendance as updateTeacherAttendanceService,
} from "./attendance.service.js";

const sendSuccess = (res, status, message, data, pagination = null) => {
    const payload = {
        success: true,
        message,
        data,
    };

    if (pagination) {
        payload.pagination = pagination;
    }

    return res.status(status).json(payload);
};

const sendError = (res, error, fallbackMessage) => {
    if (error?.status) {
        return res.status(error.status).json({
            success: false,
            message: error.message,
        });
    }

    console.error("Attendance error:", error);

    return res.status(500).json({
        success: false,
        message: fallbackMessage,
    });
};

// ----- Admin -----

export const getAdminAttendance = async (req, res) => {
    try {
        const { data, pagination } = await getAdminAttendanceList(req.query);

        return sendSuccess(
            res,
            200,
            "Attendance records fetched successfully.",
            data,
            pagination
        );
    } catch (error) {
        return sendError(res, error, "Failed to fetch attendance records.");
    }
};

export const getAdminSummary = async (req, res) => {
    try {
        const data = await getAdminAttendanceSummary(req.query);

        return sendSuccess(
            res,
            200,
            "Attendance summary fetched successfully.",
            data
        );
    } catch (error) {
        return sendError(res, error, "Failed to fetch attendance summary.");
    }
};

export const getAdminStudentHistory = async (req, res) => {
    try {
        const { data, pagination } = await getAdminStudentAttendance(
            req.params.studentId,
            req.query
        );

        return sendSuccess(
            res,
            200,
            "Student attendance fetched successfully.",
            data,
            pagination
        );
    } catch (error) {
        return sendError(res, error, "Failed to fetch student attendance.");
    }
};

export const correctAttendance = async (req, res) => {
    try {
        const data = await correctAdminAttendance(
            req.params.attendanceId,
            req.body,
            req.user
        );

        return sendSuccess(
            res,
            200,
            "Attendance corrected successfully.",
            data
        );
    } catch (error) {
        return sendError(res, error, "Failed to correct attendance.");
    }
};

// ----- Teacher -----

export const getAssignments = async (req, res) => {
    try {
        const data = await getTeacherAssignmentsService(req.user.id);

        return sendSuccess(
            res,
            200,
            "Teacher assignments fetched successfully.",
            data
        );
    } catch (error) {
        return sendError(res, error, "Failed to fetch teacher assignments.");
    }
};

export const getStudentsForAttendance = async (req, res) => {
    try {
        const data = await getTeacherStudentsService(req.user.id, req.query);

        return sendSuccess(res, 200, "Students fetched successfully.", data);
    } catch (error) {
        return sendError(res, error, "Failed to fetch students.");
    }
};

export const getAttendanceForDate = async (req, res) => {
    try {
        const data = await getTeacherAttendanceForDate(req.user.id, req.query);

        return sendSuccess(
            res,
            200,
            "Attendance fetched successfully.",
            data
        );
    } catch (error) {
        return sendError(res, error, "Failed to fetch attendance.");
    }
};

export const submitAttendance = async (req, res) => {
    try {
        const data = await submitTeacherAttendance(req.user.id, req.body);

        return sendSuccess(
            res,
            201,
            "Attendance submitted successfully.",
            data
        );
    } catch (error) {
        return sendError(res, error, "Failed to submit attendance.");
    }
};

export const updateAttendance = async (req, res) => {
    try {
        const data = await updateTeacherAttendanceService(
            req.user.id,
            req.params.attendanceId,
            req.body
        );

        return sendSuccess(
            res,
            200,
            "Attendance updated successfully.",
            data
        );
    } catch (error) {
        return sendError(res, error, "Failed to update attendance.");
    }
};

// ----- Student -----

export const getMyAttendance = async (req, res) => {
    try {
        const { data, pagination } = await getStudentOwnAttendance(
            req.user.id,
            req.query
        );

        return sendSuccess(
            res,
            200,
            "Attendance fetched successfully.",
            data,
            pagination
        );
    } catch (error) {
        return sendError(res, error, "Failed to fetch attendance.");
    }
};

// ----- Parent -----

export const getChildAttendance = async (req, res) => {
    try {
        const { data, pagination } = await getParentChildAttendance(
            req.user.id,
            req.query
        );

        return sendSuccess(
            res,
            200,
            "Child attendance fetched successfully.",
            data,
            pagination
        );
    } catch (error) {
        return sendError(res, error, "Failed to fetch child attendance.");
    }
};
