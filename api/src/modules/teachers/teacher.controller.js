
import {
    registerTeacher,
    getAdminTeachersPage,
    getAdminTeacherDetails,
    updateTeacherByAdmin as updateTeacherByAdminService,
    updateTeacherStatus,
    getMyTeacherProfile,
    updateMyTeacherProfile,
} from "./teacher.service.js";

// Register New Teacher
export const createTeacherProfile = async (req, res) => {
    try {
        const result = await registerTeacher(req.body);

        res.status(201).json({
            success: true,
            message: "Teacher registered successfully.",
            data: result,
        });
    } catch (error) {
        console.error("Teacher registration error:", error.message);

        res.status(400).json({
            success: false,
            message: error.message,
        });
    }
};

// Get All Teachers (Admin list with search, filters, pagination)
export const getTeachers = async (req, res) => {
    try {
        const result = await getAdminTeachersPage(req.query);

        res.status(200).json({
            success: true,
            message: "Teachers fetched successfully.",
            data: result,
        });
    } catch (error) {
        const isValidationError = /^Invalid/.test(error.message || "");

        res.status(isValidationError ? 400 : 500).json({
            success: false,
            message: error.message || "Failed to fetch teachers.",
        });
    }
};

// Get Teacher Details
export const getTeacherDetails = async (req, res) => {
    try {
        const teacher = await getAdminTeacherDetails(req.params.teacherId);

        if (!teacher) {
            return res.status(404).json({
                success: false,
                message: "Teacher not found.",
            });
        }

        res.status(200).json({
            success: true,
            message: "Teacher fetched successfully.",
            data: teacher,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Failed to fetch teacher.",
        });
    }
};

// Update Teacher (Admin edit)
export const updateTeacherByAdmin = async (req, res) => {
    try {
        const teacher = await updateTeacherByAdminService(
            req.params.teacherId,
            req.body
        );

        if (!teacher) {
            return res.status(404).json({
                success: false,
                message: "Teacher not found.",
            });
        }

        res.status(200).json({
            success: true,
            message: "Teacher updated successfully.",
            data: teacher,
        });
    } catch (error) {
        console.error("Teacher update error:", error.message);

        res.status(400).json({
            success: false,
            message: error.message,
        });
    }
};

// Update Teacher Account Status (Admin)
export const updateTeacherAccountStatus = async (req, res) => {
    try {
        const teacher = await updateTeacherStatus(
            req.params.teacherId,
            req.body
        );

        if (!teacher) {
            return res.status(404).json({
                success: false,
                message: "Teacher not found.",
            });
        }

        res.status(200).json({
            success: true,
            message: "Teacher account status updated successfully.",
            data: teacher,
        });
    } catch (error) {
        console.error("Teacher status update error:", error.message);

        res.status(400).json({
            success: false,
            message: error.message || "Failed to update teacher status.",
        });
    }
};

// Get My Teacher Profile
export const getMyProfile = async (req, res) => {
    try {
        const teacher = await getMyTeacherProfile(req.user.id);

        if (teacher.accountStatus !== "ACTIVE") {
            return res.status(403).json({
                success: false,
                message: "Teacher account is inactive.",
            });
        }

        res.status(200).json({
            success: true,
            message: "Teacher profile fetched successfully.",
            data: teacher,
        });
    } catch (error) {
        console.error("Teacher profile error:", error.message);

        res.status(404).json({
            success: false,
            message: error.message,
        });
    }
};

// Update My Teacher Profile
export const updateMyProfile = async (req, res) => {
    try {
        const teacher = await updateMyTeacherProfile(req.user.id, req.body || {});

        res.status(200).json({
            success: true,
            message: "Teacher profile updated successfully.",
            data: teacher,
        });
    } catch (error) {
        console.error("Teacher profile update error:", error.message);

        const status = error.message === "Teacher profile not found." ? 404 : 400;

        res.status(status).json({
            success: false,
            message: error.message || "Failed to update teacher profile.",
        });
    }
};
