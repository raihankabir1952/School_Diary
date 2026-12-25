
import {
    createNoticeRecord,
    getAllNotices,
    getPublishedNotices,
    getNoticeDetails,
    getPublishedNoticeDetails,
    updateNoticeRecord,
    deleteNoticeRecord,
} from "./notice.service.js";

// Create notice
export const createNoticeController = async (req, res) => {
    try {
        const result = await createNoticeRecord(req.body);

        res.status(201).json({
            success: true,
            message: "Notice created successfully.",
            data: result,
        });
    } catch (error) {
        res.status(error.statusCode || 500).json({
            success: false,
            message: error.message || "Failed to create notice.",
        });
    }
};

// Get all notices for admin
export const getAllNoticesController = async (req, res) => {
    try {
        const result = await getAllNotices(req.query);

        res.status(200).json({
            success: true,
            message: "Notices retrieved successfully.",
            data: result,
        });
    } catch (error) {
        res.status(error.statusCode || 500).json({
            success: false,
            message: error.message || "Failed to retrieve notices.",
        });
    }
};

// Get published notices for public
export const getPublishedNoticesController = async (req, res) => {
    try {
        const result = await getPublishedNotices(req.query);

        res.status(200).json({
            success: true,
            message: "Published notices retrieved successfully.",
            data: result,
        });
    } catch (error) {
        res.status(error.statusCode || 500).json({
            success: false,
            message: error.message || "Failed to retrieve notices.",
        });
    }
};

// Get notice details for admin
export const getNoticeDetailsController = async (req, res) => {
    try {
        const { noticeId } = req.params;

        const result = await getNoticeDetails(noticeId);

        res.status(200).json({
            success: true,
            message: "Notice retrieved successfully.",
            data: result,
        });
    } catch (error) {
        res.status(error.statusCode || 500).json({
            success: false,
            message: error.message || "Failed to retrieve notice.",
        });
    }
};

// Get published notice details for public
export const getPublishedNoticeDetailsController = async (req, res) => {
    try {
        const { noticeId } = req.params;

        const result = await getPublishedNoticeDetails(noticeId);

        res.status(200).json({
            success: true,
            message: "Notice retrieved successfully.",
            data: result,
        });
    } catch (error) {
        res.status(error.statusCode || 500).json({
            success: false,
            message: error.message || "Failed to retrieve notice.",
        });
    }
};

// Update notice
export const updateNoticeController = async (req, res) => {
    try {
        const { noticeId } = req.params;

        const result = await updateNoticeRecord(noticeId, req.body);

        res.status(200).json({
            success: true,
            message: "Notice updated successfully.",
            data: result,
        });
    } catch (error) {
        res.status(error.statusCode || 500).json({
            success: false,
            message: error.message || "Failed to update notice.",
        });
    }
};

// Delete notice
export const deleteNoticeController = async (req, res) => {
    try {
        const { noticeId } = req.params;

        await deleteNoticeRecord(noticeId);

        res.status(200).json({
            success: true,
            message: "Notice deleted successfully.",
        });
    } catch (error) {
        res.status(error.statusCode || 500).json({
            success: false,
            message: error.message || "Failed to delete notice.",
        });
    }
};
