
import express from "express";

import {
    createTeacherProfile,
    getTeachers,
    getTeacherDetails,
    updateTeacherByAdmin,
    updateTeacherAccountStatus,
    getMyProfile,
    updateMyProfile,
} from "./teacher.controller.js";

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

// Teacher Only
const verifyTeacher = (req, res, next) => {
    if (req.user?.userRole !== "TEACHER") {
        return res.status(403).json({
            success: false,
            message: "Access denied. Teacher only.",
        });
    }

    next();
};

// Teacher Profile Routes
// Must stay above the admin "/:teacherId" route so "my-profile"
// is not captured as a teacherId.
router.get("/my-profile", verifyAuth, verifyTeacher, getMyProfile);

router.patch("/my-profile", verifyAuth, verifyTeacher, updateMyProfile);

// Admin Teacher Routes
router.post("/", verifyAuth, verifyAdmin, createTeacherProfile);

router.get("/", verifyAuth, verifyAdmin, getTeachers);

router.get("/:teacherId", verifyAuth, verifyAdmin, getTeacherDetails);

router.patch("/:teacherId", verifyAuth, verifyAdmin, updateTeacherByAdmin);

router.patch(
    "/:teacherId/status",
    verifyAuth,
    verifyAdmin,
    updateTeacherAccountStatus
);

export default router;
