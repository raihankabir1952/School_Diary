
import {
    getAdminParentsPage,
    getMyChild,
    getMyChildren,
    getParentRelationshipDetails,
    linkStudentToParent,
    registerParent,
    unlinkStudentFromParent,
} from "./parent.service.js";

// Admin: Get Parent accounts (search + pagination)
export const getParents = async (req, res) => {
    try {
        const data = await getAdminParentsPage(req.query);

        res.status(200).json({
            success: true,
            message: "Parent accounts fetched successfully.",
            data,
        });
    } catch (error) {
        res.status(error.status || 400).json({
            success: false,
            message: error.message,
        });
    }
};

// Admin: Create a Parent login account
export const createParentAccount = async (req, res) => {
    try {
        const result = await registerParent(req.body);

        res.status(201).json({
            success: true,
            message: "Parent account created successfully.",
            data: result,
        });
    } catch (error) {
        console.error("Parent account creation error:", error.message);

        res.status(error.status || 400).json({
            success: false,
            message: error.message,
        });
    }
};

// Admin: Relationship details for one Parent
export const getParentRelationships = async (req, res) => {
    try {
        const data = await getParentRelationshipDetails(
            req.params.parentUserId
        );

        res.status(200).json({
            success: true,
            message: "Relationship details fetched successfully.",
            data,
        });
    } catch (error) {
        res.status(error.status || 400).json({
            success: false,
            message: error.message,
        });
    }
};

// Admin: Link a Student to a Parent
export const createLink = async (req, res) => {
    try {
        const { parentUserId, studentId } = req.body || {};

        const data = await linkStudentToParent(
            { parentUserId, studentId },
            req.user.id
        );

        res.status(201).json({
            success: true,
            message: "Student linked to parent successfully.",
            data,
        });
    } catch (error) {
        res.status(error.status || 400).json({
            success: false,
            message: error.message,
        });
    }
};

// Admin: Unlink a Student from a Parent
export const removeLink = async (req, res) => {
    try {
        const { parentUserId, studentId } = req.params;

        const data = await unlinkStudentFromParent(parentUserId, studentId);

        res.status(200).json({
            success: true,
            message: "Student unlinked from parent successfully.",
            data,
        });
    } catch (error) {
        res.status(error.status || 400).json({
            success: false,
            message: error.message,
        });
    }
};

// Parent: Get my linked children
export const getMyChildrenController = async (req, res) => {
    try {
        const children = await getMyChildren(req.user.id);

        res.status(200).json({
            success: true,
            message: "Linked children fetched successfully.",
            data: children,
        });
    } catch (error) {
        res.status(error.status || 500).json({
            success: false,
            message: error.message,
        });
    }
};

// Parent: Get one linked child's permitted profile
export const getMyChildController = async (req, res) => {
    try {
        const child = await getMyChild(req.user.id, req.params.studentId);

        res.status(200).json({
            success: true,
            message: "Child profile fetched successfully.",
            data: child,
        });
    } catch (error) {
        res.status(error.status || 500).json({
            success: false,
            message: error.message,
        });
    }
};
