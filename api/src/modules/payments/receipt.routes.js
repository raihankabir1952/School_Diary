
import express from "express";

import { verifyAuth } from "../../middlewares/auth.middleware.js";

import {
    myReceiptsController,
    myReceiptController,
    childReceiptsController,
    childReceiptController,
    adminStudentReceiptsController,
    adminStudentReceiptController,
    myReceiptPDFController,
    childReceiptPDFController,
    adminStudentReceiptPDFController,
} from "./receipt.controller.js";

const router = express.Router();

// Role Guards
const verifyStudent = (req, res, next) => {
    if (req.user?.userRole !== "STUDENT") {
        return res.status(403).json({
            success: false,
            message: "Access denied. Student only.",
        });
    }

    next();
};

const verifyParent = (req, res, next) => {
    if (req.user?.userRole !== "PARENT") {
        return res.status(403).json({
            success: false,
            message: "Access denied. Parent only.",
        });
    }

    next();
};

const verifyAdmin = (req, res, next) => {
    if (req.user?.userRole !== "ADMIN") {
        return res.status(403).json({
            success: false,
            message: "Access denied. Admin only.",
        });
    }

    next();
};

// All routes require authentication
router.use(verifyAuth);

// ========================================
// STUDENT RECEIPTS
// ========================================

// Get My Receipts
router.get(
    "/my",
    verifyStudent,
    myReceiptsController
);

// Get Single Receipt
router.get(
    "/my/:receiptNumber",
    verifyStudent,
    myReceiptController
);

// Download / Print Receipt PDF
router.get(
    "/my/:receiptNumber/pdf",
    verifyStudent,
    myReceiptPDFController
);

// ========================================
// PARENT RECEIPTS
// ========================================

// Get Linked Child Receipts
router.get(
    "/children/:studentId",
    verifyParent,
    childReceiptsController
);

// Get Single Child Receipt
router.get(
    "/children/:studentId/:receiptNumber",
    verifyParent,
    childReceiptController
);

// Download / Print Child Receipt PDF
router.get(
    "/children/:studentId/:receiptNumber/pdf",
    verifyParent,
    childReceiptPDFController
);

// ========================================
// ADMIN RECEIPTS
// ========================================

// Get Student Receipts
router.get(
    "/students/:studentId",
    verifyAdmin,
    adminStudentReceiptsController
);

// Get Single Student Receipt
router.get(
    "/students/:studentId/:receiptNumber",
    verifyAdmin,
    adminStudentReceiptController
);

// Download / Print Student Receipt PDF
router.get(
    "/students/:studentId/:receiptNumber/pdf",
    verifyAdmin,
    adminStudentReceiptPDFController
);

export default router;
