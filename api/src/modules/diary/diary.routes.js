
import express from "express";
import { verifyAuth } from "../../middlewares/auth.middleware.js";

import {
    createDiary,
    getMyDiaries,
    updateDiary,
    deleteDiary,
    getAdminDiaries,
    adminUpdateDiary,
    adminDeleteDiary,
    getStudentDiaries,
    getParentDiaries,
} from "./diary.controller.js";

const router = express.Router();

// Role authorization
const allowRoles = (...roles) => {
    return (req, res, next) => {
        if (!roles.includes(req.user.userRole)) {
            return res.status(403).json({
                success: false,
                message: "You do not have permission to perform this action.",
            });
        }

        next();
    };
};

// Admin routes
router.get(
    "/admin",
    verifyAuth,
    allowRoles("ADMIN"),
    getAdminDiaries
);

router.patch(
    "/admin/:diaryId",
    verifyAuth,
    allowRoles("ADMIN"),
    adminUpdateDiary
);

router.delete(
    "/admin/:diaryId",
    verifyAuth,
    allowRoles("ADMIN"),
    adminDeleteDiary
);

// Teacher routes
router.post(
    "/",
    verifyAuth,
    allowRoles("TEACHER"),
    createDiary
);

router.get(
    "/my",
    verifyAuth,
    allowRoles("TEACHER"),
    getMyDiaries
);

router.patch(
    "/:diaryId",
    verifyAuth,
    allowRoles("TEACHER"),
    updateDiary
);

router.delete(
    "/:diaryId",
    verifyAuth,
    allowRoles("TEACHER"),
    deleteDiary
);

// Student route
router.get(
    "/student/my",
    verifyAuth,
    allowRoles("STUDENT"),
    getStudentDiaries
);

// Parent route
router.get(
    "/parent/my",
    verifyAuth,
    allowRoles("PARENT"),
    getParentDiaries
);

export default router;
