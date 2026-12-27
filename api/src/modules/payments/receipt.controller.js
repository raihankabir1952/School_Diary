
import {
    getMyReceipts,
    getMyReceipt,
    getChildReceipts,
    getChildReceipt,
    getAdminStudentReceipts,
    getAdminStudentReceipt,
} from "./receipt.service.js";
import { generateReceiptPDF } from "./receipt.pdf.service.js";

// Student: Get My Receipts
export const myReceiptsController = async (req, res) => {
    try {
        const receipts = await getMyReceipts(req.user.id);

        return res.status(200).json({
            success: true,
            message: "Receipts retrieved successfully.",
            data: receipts,
        });
    } catch (error) {
        return res.status(error.status || 500).json({
            success: false,
            message: error.message || "Failed to retrieve receipts.",
        });
    }
};

// Student: Get One Receipt
export const myReceiptController = async (req, res) => {
    try {
        const receipt = await getMyReceipt(
            req.user.id,
            req.params.receiptNumber
        );

        return res.status(200).json({
            success: true,
            message: "Receipt retrieved successfully.",
            data: receipt,
        });
    } catch (error) {
        return res.status(error.status || 500).json({
            success: false,
            message: error.message || "Failed to retrieve receipt.",
        });
    }
};

// Parent: Get Child Receipts
export const childReceiptsController = async (req, res) => {
    try {
        const receipts = await getChildReceipts(
            req.user.id,
            req.params.studentId
        );

        return res.status(200).json({
            success: true,
            message: "Child receipts retrieved successfully.",
            data: receipts,
        });
    } catch (error) {
        return res.status(error.status || 500).json({
            success: false,
            message: error.message || "Failed to retrieve child receipts.",
        });
    }
};

// Parent: Get One Child Receipt
export const childReceiptController = async (req, res) => {
    try {
        const receipt = await getChildReceipt(
            req.user.id,
            req.params.studentId,
            req.params.receiptNumber
        );

        return res.status(200).json({
            success: true,
            message: "Child receipt retrieved successfully.",
            data: receipt,
        });
    } catch (error) {
        return res.status(error.status || 500).json({
            success: false,
            message: error.message || "Failed to retrieve child receipt.",
        });
    }
};

// Admin: Get Student Receipts
export const adminStudentReceiptsController = async (req, res) => {
    try {
        const receipts = await getAdminStudentReceipts(
            req.params.studentId
        );

        return res.status(200).json({
            success: true,
            message: "Student receipts retrieved successfully.",
            data: receipts,
        });
    } catch (error) {
        return res.status(error.status || 500).json({
            success: false,
            message: error.message || "Failed to retrieve student receipts.",
        });
    }
};

// Admin: Get One Student Receipt
export const adminStudentReceiptController = async (req, res) => {
    try {
        const receipt = await getAdminStudentReceipt(
            req.params.studentId,
            req.params.receiptNumber
        );

        return res.status(200).json({
            success: true,
            message: "Student receipt retrieved successfully.",
            data: receipt,
        });
    } catch (error) {
        return res.status(error.status || 500).json({
            success: false,
            message: error.message || "Failed to retrieve student receipt.",
        });
    }
};

// Student: Download / Print Own Receipt
export const myReceiptPDFController = async (req, res) => {
    try {
        const receipt = await getMyReceipt(
            req.user.id,
            req.params.receiptNumber
        );

        return generateReceiptPDF(receipt, res);
    } catch (error) {
        if (res.headersSent) return;

        return res.status(error.status || 500).json({
            success: false,
            message: error.message || "Failed to generate receipt PDF.",
        });
    }
};

// Parent: Download / Print Child Receipt
export const childReceiptPDFController = async (req, res) => {
    try {
        const receipt = await getChildReceipt(
            req.user.id,
            req.params.studentId,
            req.params.receiptNumber
        );

        return generateReceiptPDF(receipt, res);
    } catch (error) {
        if (res.headersSent) return;

        return res.status(error.status || 500).json({
            success: false,
            message: error.message || "Failed to generate receipt PDF.",
        });
    }
};

// Admin: Download / Print Student Receipt
export const adminStudentReceiptPDFController = async (req, res) => {
    try {
        const receipt = await getAdminStudentReceipt(
            req.params.studentId,
            req.params.receiptNumber
        );

        return generateReceiptPDF(receipt, res);
    } catch (error) {
        if (res.headersSent) return;

        return res.status(error.status || 500).json({
            success: false,
            message: error.message || "Failed to generate receipt PDF.",
        });
    }
};

