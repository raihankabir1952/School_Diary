
import express from "express";

import {
    createStudentProfile,
    getStudents,
    getStudentDetails,
    getMyProfile,
    updateMyProfile,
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
router.get("/my-profile", verifyAuth, verifyStudent, getMyProfile);

router.patch("/my-profile", verifyAuth, verifyStudent, updateMyProfile);

// Admin Student Routes
router.post("/", verifyAuth, verifyAdmin, createStudentProfile);

router.get("/", verifyAuth, verifyAdmin, getStudents);

router.get("/:studentId", verifyAuth, verifyAdmin, getStudentDetails);

export default router;
