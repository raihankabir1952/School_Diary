
import express from "express";

import {
    createStudentProfile,
    getStudents,
    getStudentDetails,
    getMyProfile,
    updateMyProfile,
    getMyPayments,
    recordStudentPayment,
    updateStudentByAdmin,
    initiateOnlinePayment,
} from "./student.controller.js";

import { verifyAuth } from "../../middlewares/auth.middleware.js";

const router = express.Router();

// Admin Only
const verifyAdmin = (req, res, next) => {
    if (req.user?.userRole !== "ADMIN") {
        return res.status(403).json({
            success: false,
            message: "Access denied. Admin only.",
        });
    }

    next();
};

// Student Only
const verifyStudent = (req, res, next) => {
    if (req.user?.userRole !== "STUDENT") {
        return res.status(403).json({
            success: false,
            message: "Access denied. Student only.",
        });
    }

    next();
};

// Student Profile Routes
router.get(
    "/my-profile",
    verifyAuth,
    verifyStudent,
    getMyProfile
);

router.patch(
    "/my-profile",
    verifyAuth,
    verifyStudent,
    updateMyProfile
);

// Student Payment Routes
router.get(
    "/my-payments",
    verifyAuth,
    verifyStudent,
    getMyPayments
);

// Student Online Payment Initiation
router.post(
    "/online-payment/initiate",
    verifyAuth,
    verifyStudent,
    initiateOnlinePayment
);

// Admin Student Routes
router.post(
    "/",
    verifyAuth,
    verifyAdmin,
    createStudentProfile
);

router.get(
    "/",
    verifyAuth,
    verifyAdmin,
    getStudents
);

router.get(
    "/:studentId",
    verifyAuth,
    verifyAdmin,
    getStudentDetails
);

router.patch(
    "/:studentId",
    verifyAuth,
    verifyAdmin,
    updateStudentByAdmin
);

// Admin Manual Payment Collection
router.post(
    "/:studentId/payments",
    verifyAuth,
    verifyAdmin,
    recordStudentPayment
);

export default router;
