import express from "express";

import {
    createRoutineController,
    getRoutinesController,
    getRoutineDetailsController,
    updateRoutineController,
    deleteRoutineController,
    getStudentRoutineController,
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

// Student Only
const verifyStudent = (req, res, next) => {
    if (req.user?.userRole !== "STUDENT") {
        return res.status(403).json({
            success: false,
            message: "Student access required.",
        });
    }

    next();
};

// Student Routine
router.get(
    "/my-routine",
    verifyAuth,
    verifyStudent,
    getStudentRoutineController
);

// Admin Routine Routes
router.post("/", verifyAuth, verifyAdmin, createRoutineController);

router.get("/", verifyAuth, verifyAdmin, getRoutinesController);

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