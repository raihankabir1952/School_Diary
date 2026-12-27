
import express from "express";

import {
    createRoutineController,
    getRoutinesController,
    getRoutineDetailsController,
    updateRoutineController,
    deleteRoutineController,
    getStudentRoutineController,
    getTeacherRoutineController,
    getParentChildRoutineController,
} from "./routine.controller.js";

import { verifyAuth } from "../../middlewares/auth.middleware.js";

const router = express.Router();

// Admin Only
const verifyAdmin = (req, res, next) => {
    if (req.user?.userRole !== "ADMIN") {
        return res.status(403).json({
            success: false,
            message: "Admin access required.",
        });
    }

    next();
};

// Student and Teacher Only
const verifyRoutineAccess = (req, res, next) => {
    if (!["STUDENT", "TEACHER"].includes(req.user?.userRole)) {
        return res.status(403).json({
            success: false,
            message: "Student or Teacher access required.",
        });
    }

    next();
};

// Parent Only
const verifyParentAccess = (req, res, next) => {
    if (req.user?.userRole !== "PARENT") {
        return res.status(403).json({
            success: false,
            message: "Parent access required.",
        });
    }

    next();
};

// Student and Teacher: Get Own Routine
router.get(
    "/my-routine",
    verifyAuth,
    verifyRoutineAccess,
    (req, res, next) => {
        if (req.user.userRole === "TEACHER") {
            return getTeacherRoutineController(req, res, next);
        }

        return getStudentRoutineController(req, res, next);
    }
);

// Parent: Get Linked Child's Routine
router.get(
    "/parent/:studentId",
    verifyAuth,
    verifyParentAccess,
    getParentChildRoutineController
);

// Admin: Routine Management
router.post(
    "/",
    verifyAuth,
    verifyAdmin,
    createRoutineController
);

router.get(
    "/",
    verifyAuth,
    verifyAdmin,
    getRoutinesController
);

// Keep this dynamic route after specific routes
router.get(
    "/:routineId",
    verifyAuth,
    verifyAdmin,
    getRoutineDetailsController
);

router.patch(
    "/:routineId",
    verifyAuth,
    verifyAdmin,
    updateRoutineController
);

router.delete(
    "/:routineId",
    verifyAuth,
    verifyAdmin,
    deleteRoutineController
);

export default router;
