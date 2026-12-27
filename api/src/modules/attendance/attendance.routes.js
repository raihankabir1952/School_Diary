import express from "express";

import {
    allowRoles,
    verifyAuth,
} from "../../middlewares/auth.middleware.js";
import {
    correctAttendance,
    getAdminAttendance,
    getAdminStudentHistory,
    getAdminSummary,
    getAssignments,
    getAttendanceForDate,
    getChildAttendance,
    getMyAttendance,
    getStudentsForAttendance,
    submitAttendance,
    updateAttendance,
} from "./attendance.controller.js";

const router = express.Router();

// Admin routes
router.get("/admin", verifyAuth, allowRoles("ADMIN"), getAdminAttendance);

router.get(
    "/admin/summary",
    verifyAuth,
    allowRoles("ADMIN"),
    getAdminSummary
);

router.get(
    "/admin/student/:studentId",
    verifyAuth,
    allowRoles("ADMIN"),
    getAdminStudentHistory
);

router.patch(
    "/admin/:attendanceId",
    verifyAuth,
    allowRoles("ADMIN"),
    correctAttendance
);

// Teacher routes
router.get(
    "/teacher/assignments",
    verifyAuth,
    allowRoles("TEACHER"),
    getAssignments
);

router.get(
    "/teacher/students",
    verifyAuth,
    allowRoles("TEACHER"),
    getStudentsForAttendance
);

router.get(
    "/teacher",
    verifyAuth,
    allowRoles("TEACHER"),
    getAttendanceForDate
);

router.post("/", verifyAuth, allowRoles("TEACHER"), submitAttendance);

router.patch(
    "/:attendanceId",
    verifyAuth,
    allowRoles("TEACHER"),
    updateAttendance
);

// Student routes
router.get("/student/my", verifyAuth, allowRoles("STUDENT"), getMyAttendance);

// Parent routes
router.get("/parent/my", verifyAuth, allowRoles("PARENT"), getChildAttendance);

export default router;
