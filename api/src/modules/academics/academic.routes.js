
import express from "express";

import {
    createAcademicYear,
    getAcademicYears,
    updateAcademicYear,
    setCurrentAcademicYear,
    updateAcademicYearStatusHandler,
    createClass,
    getClasses,
    updateClass,
    updateClassStatusHandler,
    createSection,
    getSections,
    updateSection,
    updateSectionStatusHandler,
    createSubject,
    getSubjects,
    updateSubject,
    updateSubjectStatusHandler,
    assignSubject,
    getClassSubjects,
    updateClassSubjectStatusHandler,
} from "./academic.controller.js";

import { verifyAuth } from "../../middlewares/auth.middleware.js";

const router = express.Router();

// Admin Only (academic structure is managed by ADMIN only;
// read APIs stay ADMIN-only for now, per approved decisions)
const verifyAdmin = (req, res, next) => {
    if (req.user?.userRole !== "ADMIN") {
        return res.status(403).json({
            success: false,
            message: "Access denied. Admin only.",
        });
    }

    next();
};

// Academic Year Routes
router.post("/years", verifyAuth, verifyAdmin, createAcademicYear);
router.get("/years", verifyAuth, verifyAdmin, getAcademicYears);
router.patch("/years/:yearId", verifyAuth, verifyAdmin, updateAcademicYear);
router.post(
    "/years/:yearId/set-current",
    verifyAuth,
    verifyAdmin,
    setCurrentAcademicYear
);
router.patch(
    "/years/:yearId/status",
    verifyAuth,
    verifyAdmin,
    updateAcademicYearStatusHandler
);

// Class Routes
router.post("/classes", verifyAuth, verifyAdmin, createClass);
router.get("/classes", verifyAuth, verifyAdmin, getClasses);
router.patch("/classes/:classId", verifyAuth, verifyAdmin, updateClass);
router.patch(
    "/classes/:classId/status",
    verifyAuth,
    verifyAdmin,
    updateClassStatusHandler
);

// Section Routes
router.post("/sections", verifyAuth, verifyAdmin, createSection);
router.get("/sections", verifyAuth, verifyAdmin, getSections);
router.patch("/sections/:sectionId", verifyAuth, verifyAdmin, updateSection);
router.patch(
    "/sections/:sectionId/status",
    verifyAuth,
    verifyAdmin,
    updateSectionStatusHandler
);

// Subject Routes
router.post("/subjects", verifyAuth, verifyAdmin, createSubject);
router.get("/subjects", verifyAuth, verifyAdmin, getSubjects);
router.patch("/subjects/:subjectId", verifyAuth, verifyAdmin, updateSubject);
router.patch(
    "/subjects/:subjectId/status",
    verifyAuth,
    verifyAdmin,
    updateSubjectStatusHandler
);

// Class-Subject Assignment Routes
router.get("/classes/:classId/subjects", verifyAuth, verifyAdmin, getClassSubjects);
router.post("/classes/:classId/subjects", verifyAuth, verifyAdmin, assignSubject);
router.patch(
    "/class-subjects/:classSubjectId/status",
    verifyAuth,
    verifyAdmin,
    updateClassSubjectStatusHandler
);

export default router;
