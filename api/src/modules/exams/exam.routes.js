import express from "express";
import { verifyAuth, allowRoles } from "../../middlewares/auth.middleware.js";
import {
    configureSubjectsController,
    correctMarkController,
    createExamController,
    createExamTypeController,
    createEditRequestController,
    deleteExamController,
    deleteExamTypeController,
    getAdminEditRequestsController,
    getConfigurationController,
    getExamDetailsController,
    getExamResultsController,
    getExamReferenceController,
    getExamTypesController,
    getExamsController,
    getGradingConfigController,
    getGradingConfigsController,
    getMarksEntryController,
    getMarksOverviewController,
    getMarksReviewController,
    getMarksheetController,
    getMyResultsController,
    getAuditLogsController,
    getChildResultsController,
    getResultDetailController,
    getResultYearsController,
    getTeacherEditRequestsController,
    getTeacherExamsController,
    reviewEditRequestController,
    saveGradingConfigController,
    submitMarksController,
    transitionResultController,
    updateExamController,
    updateExamTypeController,
} from "./exam.controller.js";

const router = express.Router();

const ADMIN = allowRoles("ADMIN");
const TEACHER = allowRoles("TEACHER");

// ---------------------------------------------------------------------------
// Shared reference data (Admin exam pages)
// ---------------------------------------------------------------------------
router.get("/reference", verifyAuth, ADMIN, getExamReferenceController);
router.get("/result-years", verifyAuth, getResultYearsController);

// ---------------------------------------------------------------------------
// Published result views (STUDENT / PARENT) — declared before parameterized
// routes so "results" is never captured as an examId.
// ---------------------------------------------------------------------------
router.get("/my-results", verifyAuth, allowRoles("STUDENT"), getMyResultsController);
router.get(
    "/child-results",
    verifyAuth,
    allowRoles("PARENT"),
    getChildResultsController
);

// Marksheet PDF download (STUDENT / PARENT / ADMIN). Ownership and
// parent-child relationships are verified from the session identity
// inside the service; only PUBLISHED results are ever rendered.
router.get(
    "/:examId/marksheet",
    verifyAuth,
    allowRoles("STUDENT", "PARENT", "ADMIN"),
    getMarksheetController
);

// ---------------------------------------------------------------------------
// Exam Types (ADMIN)
// ---------------------------------------------------------------------------
router.get("/types", verifyAuth, ADMIN, getExamTypesController);
router.post("/types", verifyAuth, ADMIN, createExamTypeController);
router.patch("/types/:typeId", verifyAuth, ADMIN, updateExamTypeController);
router.delete("/types/:typeId", verifyAuth, ADMIN, deleteExamTypeController);

// ---------------------------------------------------------------------------
// Teacher
// ---------------------------------------------------------------------------
router.get("/teacher/exams", verifyAuth, TEACHER, getTeacherExamsController);
router.get("/teacher/marks-entry", verifyAuth, TEACHER, getMarksEntryController);
router.post("/teacher/marks", verifyAuth, TEACHER, submitMarksController);
router.post("/teacher/edit-requests", verifyAuth, TEACHER, createEditRequestController);
router.get(
    "/teacher/edit-requests",
    verifyAuth,
    TEACHER,
    getTeacherEditRequestsController
);

// ---------------------------------------------------------------------------
// Admin: edit requests + marks review
// ---------------------------------------------------------------------------
router.get("/edit-requests", verifyAuth, ADMIN, getAdminEditRequestsController);
router.patch(
    "/edit-requests/:requestId",
    verifyAuth,
    ADMIN,
    reviewEditRequestController
);
router.get("/marks-overview/:examId", verifyAuth, ADMIN, getMarksOverviewController);
router.get("/marks", verifyAuth, ADMIN, getMarksReviewController);
router.put("/marks/correct", verifyAuth, ADMIN, correctMarkController);

// ---------------------------------------------------------------------------
// Grading configuration (ADMIN)
// ---------------------------------------------------------------------------
router.get("/grading", verifyAuth, ADMIN, getGradingConfigsController);
router.get("/grading/:academicYearId", verifyAuth, ADMIN, getGradingConfigController);
router.put("/grading/:academicYearId", verifyAuth, ADMIN, saveGradingConfigController);

// ---------------------------------------------------------------------------
// Exams (ADMIN)
// ---------------------------------------------------------------------------
router.get("/", verifyAuth, ADMIN, getExamsController);
router.post("/", verifyAuth, ADMIN, createExamController);
router.get("/:examId", verifyAuth, ADMIN, getExamDetailsController);
router.patch("/:examId", verifyAuth, ADMIN, updateExamController);
router.delete("/:examId", verifyAuth, ADMIN, deleteExamController);

// Marks configuration (ADMIN only — teachers cannot modify configuration)
router.put(
    "/:examId/configuration",
    verifyAuth,
    ADMIN,
    configureSubjectsController
);
router.get("/:examId/configuration", verifyAuth, ADMIN, getConfigurationController);

// Result workflow (ADMIN only — teachers can never publish)
router.get("/:examId/results", verifyAuth, ADMIN, getExamResultsController);
router.get(
    "/:examId/results/:classId/:sectionId",
    verifyAuth,
    ADMIN,
    getResultDetailController
);
router.post(
    "/:examId/results/:classId/:sectionId/transition",
    verifyAuth,
    ADMIN,
    transitionResultController
);

// Audit trail (ADMIN)
router.get("/:examId/audit-logs", verifyAuth, ADMIN, getAuditLogsController);

export default router;
