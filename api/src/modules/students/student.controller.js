
import {
    registerStudent,
    getMyStudentProfile,
    updateMyStudentProfile,
    getMyStudentPayments,
    recordAdminPayment,
    getAdminStudentsPage,
    getAdminStudentDetails,
    updateStudentByAdmin as updateStudentByAdminService,
} from "./student.service.js";

import { getAllStudents } from "./student.model.js";
import { initiateStudentOnlinePayment } from "../payments/payment.service.js";

// Register New Student
export const createStudentProfile = async (req, res) => {
    try {
        const result = await registerStudent(req.body, req.user.id);

        res.status(201).json({
            success: true,
            message: "Student registered successfully.",
            data: result,
        });
    } catch (error) {
        console.error("Student registration error:", error.message);

        res.status(400).json({
            success: false,
            message: error.message,
        });
    }
};

// Get All Students
// Legacy behavior (no management parameters): full list, or the
// projected search used by Admin Payment Collection. When class,
// section, status, page, or limit parameters are present, the
// paginated management response is returned instead.
export const getStudents = async (req, res) => {
    const { className, sectionName, accountStatus, page, limit } = req.query;

    const isManagementQuery = [
        className,
        sectionName,
        accountStatus,
        page,
        limit,
    ].some((value) => value !== undefined && value !== "");

    try {
        if (isManagementQuery) {
            const result = await getAdminStudentsPage(req.query);

            return res.status(200).json({
                success: true,
                message: "Students fetched successfully.",
                data: result,
            });
        }

        const students = await getAllStudents(req.query.search || "");

        res.status(200).json({
            success: true,
            message: "Students fetched successfully.",
            data: students,
        });
    } catch (error) {
        const isValidationError = /^Invalid/.test(error.message || "");

        res.status(isValidationError ? 400 : 500).json({
            success: false,
            message: error.message || "Failed to fetch students.",
        });
    }
};

// Get Student Details
export const getStudentDetails = async (req, res) => {
    try {
        const student = await getAdminStudentDetails(req.params.studentId);

        if (!student) {
            return res.status(404).json({
                success: false,
                message: "Student not found.",
            });
        }

        res.status(200).json({
            success: true,
            message: "Student fetched successfully.",
            data: student,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Failed to fetch student.",
        });
    }
};

// Record Student Payment (Admin Payment Collection)
// receivedBy always comes from the authenticated admin session.
export const recordStudentPayment = async (req, res) => {
    try {
        const result = await recordAdminPayment(
            req.params.studentId,
            req.body,
            req.user.id
        );

        if (!result) {
            return res.status(404).json({
                success: false,
                message: "Student not found.",
            });
        }

        res.status(201).json({
            success: true,
            message: "Payment recorded successfully.",
            data: result,
        });
    } catch (error) {
        console.error("Student payment recording error:", error.message);

        if (error.code === "PAYMENT_CONFLICT") {
            return res.status(409).json({
                success: false,
                message: error.message,
            });
        }

        res.status(400).json({
            success: false,
            message: error.message,
        });
    }
};

// Update Student (Admin edit)
// Updates the student document only — never the Better Auth user.
export const updateStudentByAdmin = async (req, res) => {
    try {
        const student = await updateStudentByAdminService(
            req.params.studentId,
            req.body
        );

        if (!student) {
            return res.status(404).json({
                success: false,
                message: "Student not found.",
            });
        }

        res.status(200).json({
            success: true,
            message: "Student updated successfully.",
            data: student,
        });
    } catch (error) {
        console.error("Student update error:", error.message);

        res.status(400).json({
            success: false,
            message: error.message,
        });
    }
};

// Get My Student Profile
export const getMyProfile = async (req, res) => {
    try {
        const student = await getMyStudentProfile(req.user.id);

        res.status(200).json({
            success: true,
            message: "Student profile fetched successfully.",
            data: {
                ...student,
                loginEmail: req.user.email,
            },
        });
    } catch (error) {
        console.error("Student profile error:", error.message);

        res.status(404).json({
            success: false,
            message: error.message,
        });
    }
};

// Get My Student Payments
export const getMyPayments = async (req, res) => {
    try {
        const payments = await getMyStudentPayments(req.user.id);

        res.status(200).json({
            success: true,
            message: "Student payments fetched successfully.",
            data: payments,
        });
    } catch (error) {
        console.error("Student payments error:", error.message);

        res.status(404).json({
            success: false,
            message: error.message,
        });
    }
};

// Update My Student Profile
export const updateMyProfile = async (req, res) => {
    try {
        const student = await updateMyStudentProfile(
            req.user.id,
            req.body
        );

        res.status(200).json({
            success: true,
            message: "Student profile updated successfully.",
            data: {
                ...student,
                loginEmail: req.user.email,
            },
        });
    } catch (error) {
        console.error("Student profile update error:", error.message);

        res.status(400).json({
            success: false,
            message: error.message,
        });
    }
};

export const initiateOnlinePayment = async (req, res) => {
    try {
        const result = await initiateStudentOnlinePayment({
            userId: req.user.id,
            email: req.user.email,
            amount: req.body.amount,
            phone: req.body.phone,
        });

        res.status(201).json({
            success: true,
            message: "Payment session created successfully.",
            data: result,
        });
    } catch (error) {
        console.error("Online payment initiation error:", error.message);

        res.status(400).json({
            success: false,
            message: error.message,
        });
    }
};

