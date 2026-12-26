
import {
    configureExamSubjects,
    createExamRecord,
    createExamType,
    editExamRecord,
    editExamType,
    getConfigurationForCombination,
    getExamDetails,
    listExamTypes,
    listExams,
    removeExamRecord,
    removeExamType,
} from "./exam.service.js";
import {
    correctMark,
    createEditRequest,
    getMarksEntryData,
    getMarksForReview,
    getMarksOverview,
    listAdminEditRequests,
    listTeacherEditRequests,
    listTeacherExams,
    reviewEditRequest,
    submitMarks,
} from "./marks.service.js";
import {
    getCombinationResultDetail,
    getExamResultSummaries,
    getGradingConfiguration,
    getPublishedMarksheetResult,
    getPublishedResultsForParent,
    getPublishedResultsForStudent,
    listGradingConfigurations,
    listResultAcademicYears,
    saveGradingConfiguration,
    transitionResultStatus,
} from "./result.service.js";
import { generateMarksheetPdf } from "./marksheet.pdf.js";
import { getAuditLogsByExam } from "./exam.model.js";
import { getAcademicYears, getClasses } from "../academics/academic.model.js";

// Map service domain errors (error.status) to HTTP responses.
const sendError = (res, error, fallbackMessage) => {
    if (error?.status) {
        return res
            .status(error.status)
            .json({ success: false, message: error.message });
    }

    console.error(`${fallbackMessage}:`, error.message);
    return res
        .status(500)
        .json({ success: false, message: fallbackMessage });
};

// ---------------------------------------------------------------------------
// Exam Types (ADMIN)
// ---------------------------------------------------------------------------
export const getExamTypesController = async (req, res) => {
    try {
        const types = await listExamTypes(
            req.query.status ? String(req.query.status).trim() : null
        );

        res.status(200).json({
            success: true,
            message: "Exam types fetched successfully.",
            data: types,
        });
    } catch (error) {
        sendError(res, error, "Failed to fetch exam types.");
    }
};

export const createExamTypeController = async (req, res) => {
    try {
        const examType = await createExamType(req.body);

        res.status(201).json({
            success: true,
            message: "Exam type created successfully.",
            data: examType,
        });
    } catch (error) {
        sendError(res, error, "Failed to create exam type.");
    }
};

export const updateExamTypeController = async (req, res) => {
    try {
        const examType = await editExamType(req.params.typeId, req.body);

        res.status(200).json({
            success: true,
            message: "Exam type updated successfully.",
            data: examType,
        });
    } catch (error) {
        sendError(res, error, "Failed to update exam type.");
    }
};

export const deleteExamTypeController = async (req, res) => {
    try {
        const result = await removeExamType(req.params.typeId);

        res.status(200).json({
            success: true,
            message: "Exam type deleted successfully.",
            data: result,
        });
    } catch (error) {
        sendError(res, error, "Failed to delete exam type.");
    }
};

// ---------------------------------------------------------------------------
// Exams
// ---------------------------------------------------------------------------
export const getExamsController = async (req, res) => {
    try {
        const exams = await listExams(req.query);

        res.status(200).json({
            success: true,
            message: "Exams fetched successfully.",
            data: exams,
        });
    } catch (error) {
        sendError(res, error, "Failed to fetch exams.");
    }
};

export const createExamController = async (req, res) => {
    try {
        const exam = await createExamRecord(req.body, req.user.id);

        res.status(201).json({
            success: true,
            message: "Exam created successfully.",
            data: exam,
        });
    } catch (error) {
        sendError(res, error, "Failed to create exam.");
    }
};

export const getExamDetailsController = async (req, res) => {
    try {
        const data = await getExamDetails(req.params.examId);

        res.status(200).json({
            success: true,
            message: "Exam fetched successfully.",
            data,
        });
    } catch (error) {
        sendError(res, error, "Failed to fetch exam.");
    }
};

export const updateExamController = async (req, res) => {
    try {
        const exam = await editExamRecord(req.params.examId, req.body);

        res.status(200).json({
            success: true,
            message: "Exam updated successfully.",
            data: exam,
        });
    } catch (error) {
        sendError(res, error, "Failed to update exam.");
    }
};

export const deleteExamController = async (req, res) => {
    try {
        const result = await removeExamRecord(req.params.examId);

        res.status(200).json({
            success: true,
            message: "Exam deleted successfully.",
            data: result,
        });
    } catch (error) {
        sendError(res, error, "Failed to delete exam.");
    }
};

// ---------------------------------------------------------------------------
// Marks configuration (ADMIN only)
// ---------------------------------------------------------------------------
export const configureSubjectsController = async (req, res) => {
    try {
        const data = await configureExamSubjects(req.params.examId, req.body);

        res.status(200).json({
            success: true,
            message: "Subject marks configuration saved successfully.",
            data,
        });
    } catch (error) {
        sendError(res, error, "Failed to save marks configuration.");
    }
};

export const getConfigurationController = async (req, res) => {
    try {
        const { classId, sectionId } = req.query;

        const configurations = await getConfigurationForCombination(
            req.params.examId,
            String(classId || "").trim(),
            String(sectionId || "").trim()
        );

        res.status(200).json({
            success: true,
            message: "Configuration fetched successfully.",
            data: configurations,
        });
    } catch (error) {
        sendError(res, error, "Failed to fetch configuration.");
    }
};

// ---------------------------------------------------------------------------
// Teacher
// ---------------------------------------------------------------------------
export const getTeacherExamsController = async (req, res) => {
    try {
        const exams = await listTeacherExams(req.user.id);

        res.status(200).json({
            success: true,
            message: "Assigned exams fetched successfully.",
            data: exams,
        });
    } catch (error) {
        sendError(res, error, "Failed to fetch assigned exams.");
    }
};

export const getMarksEntryController = async (req, res) => {
    try {
        const data = await getMarksEntryData(req.user.id, req.query);

        res.status(200).json({
            success: true,
            message: "Marks entry data fetched successfully.",
            data,
        });
    } catch (error) {
        sendError(res, error, "Failed to fetch marks entry data.");
    }
};

export const submitMarksController = async (req, res) => {
    try {
        const data = await submitMarks(req.user.id, req.body);

        res.status(201).json({
            success: true,
            message:
                data.updated > 0
                    ? `Marks updated for ${data.updated} student(s).`
                    : `Marks submitted for ${data.inserted} student(s).`,
            data,
        });
    } catch (error) {
        sendError(res, error, "Failed to submit marks.");
    }
};

export const createEditRequestController = async (req, res) => {
    try {
        const request = await createEditRequest(req.user.id, req.body);

        res.status(201).json({
            success: true,
            message: "Edit request submitted for Admin approval.",
            data: request,
        });
    } catch (error) {
        sendError(res, error, "Failed to create edit request.");
    }
};

export const getTeacherEditRequestsController = async (req, res) => {
    try {
        const requests = await listTeacherEditRequests(req.user.id);

        res.status(200).json({
            success: true,
            message: "Edit requests fetched successfully.",
            data: requests,
        });
    } catch (error) {
        sendError(res, error, "Failed to fetch edit requests.");
    }
};

// ---------------------------------------------------------------------------
// Admin: review, corrections, edit requests
// ---------------------------------------------------------------------------
export const getMarksOverviewController = async (req, res) => {
    try {
        const data = await getMarksOverview(req.params.examId);

        res.status(200).json({
            success: true,
            message: "Marks overview fetched successfully.",
            data,
        });
    } catch (error) {
        sendError(res, error, "Failed to fetch marks overview.");
    }
};

export const getMarksReviewController = async (req, res) => {
    try {
        const data = await getMarksForReview(req.query);

        res.status(200).json({
            success: true,
            message: "Marks fetched successfully.",
            data,
        });
    } catch (error) {
        sendError(res, error, "Failed to fetch marks.");
    }
};

export const correctMarkController = async (req, res) => {
    try {
        const data = await correctMark(req.user, req.body);

        res.status(200).json({
            success: true,
            message: "Mark corrected successfully.",
            data,
        });
    } catch (error) {
        sendError(res, error, "Failed to correct mark.");
    }
};

export const getAdminEditRequestsController = async (req, res) => {
    try {
        const requests = await listAdminEditRequests(req.query);

        res.status(200).json({
            success: true,
            message: "Edit requests fetched successfully.",
            data: requests,
        });
    } catch (error) {
        sendError(res, error, "Failed to fetch edit requests.");
    }
};

export const reviewEditRequestController = async (req, res) => {
    try {
        const { action, reviewNote } = req.body || {};

        const request = await reviewEditRequest(
            req.user,
            req.params.requestId,
            action,
            reviewNote
        );

        res.status(200).json({
            success: true,
            message: `Edit request ${action.toLowerCase()} successfully.`,
            data: request,
        });
    } catch (error) {
        sendError(res, error, "Failed to review edit request.");
    }
};

// ---------------------------------------------------------------------------
// Results (ADMIN)
// ---------------------------------------------------------------------------
export const getExamResultsController = async (req, res) => {
    try {
        const data = await getExamResultSummaries(req.params.examId);

        res.status(200).json({
            success: true,
            message: "Result status fetched successfully.",
            data,
        });
    } catch (error) {
        sendError(res, error, "Failed to fetch result status.");
    }
};

export const getResultDetailController = async (req, res) => {
    try {
        const data = await getCombinationResultDetail(
            req.params.examId,
            req.params.classId,
            req.params.sectionId
        );

        res.status(200).json({
            success: true,
            message: "Result detail fetched successfully.",
            data,
        });
    } catch (error) {
        sendError(res, error, "Failed to fetch result detail.");
    }
};

export const transitionResultController = async (req, res) => {
    try {
        const { targetStatus, reason } = req.body || {};

        const summary = await transitionResultStatus(
            req.user,
            req.params.examId,
            req.params.classId,
            req.params.sectionId,
            targetStatus,
            reason
        );

        res.status(200).json({
            success: true,
            message: `Result status changed to ${summary.status}.`,
            data: summary,
        });
    } catch (error) {
        sendError(res, error, "Failed to change result status.");
    }
};

export const getAuditLogsController = async (req, res) => {
    try {
        const logs = await getAuditLogsByExam(req.params.examId);

        res.status(200).json({
            success: true,
            message: "Audit logs fetched successfully.",
            data: logs,
        });
    } catch (error) {
        sendError(res, error, "Failed to fetch audit logs.");
    }
};

// ---------------------------------------------------------------------------
// Grading configuration (ADMIN)
// ---------------------------------------------------------------------------
export const getGradingConfigsController = async (req, res) => {
    try {
        const configs = await listGradingConfigurations();

        res.status(200).json({
            success: true,
            message: "Grading configurations fetched successfully.",
            data: configs,
        });
    } catch (error) {
        sendError(res, error, "Failed to fetch grading configurations.");
    }
};

export const getGradingConfigController = async (req, res) => {
    try {
        const config = await getGradingConfiguration(req.params.academicYearId);

        res.status(200).json({
            success: true,
            message: "Grading configuration fetched successfully.",
            data: config,
        });
    } catch (error) {
        sendError(res, error, "Failed to fetch grading configuration.");
    }
};

export const saveGradingConfigController = async (req, res) => {
    try {
        const config = await saveGradingConfiguration(
            req.params.academicYearId,
            req.body?.grades,
            req.user
        );

        res.status(200).json({
            success: true,
            message: "Grading configuration saved successfully.",
            data: config,
        });
    } catch (error) {
        sendError(res, error, "Failed to save grading configuration.");
    }
};

// ---------------------------------------------------------------------------
// Published result views (STUDENT / PARENT)
// ---------------------------------------------------------------------------
export const getMyResultsController = async (req, res) => {
    try {
        const data = await getPublishedResultsForStudent(req.user.id, req.query);

        res.status(200).json({
            success: true,
            message: "Results fetched successfully.",
            data,
        });
    } catch (error) {
        sendError(res, error, "Failed to fetch results.");
    }
};

export const getChildResultsController = async (req, res) => {
    try {
        const data = await getPublishedResultsForParent(req.user.id, req.query);

        res.status(200).json({
            success: true,
            message: "Results fetched successfully.",
            data,
        });
    } catch (error) {
        sendError(res, error, "Failed to fetch results.");
    }
};

// ---------------------------------------------------------------------------
// Marksheet PDF download (STUDENT / PARENT / ADMIN)
// ---------------------------------------------------------------------------
// Ownership and parent-child relationships are verified server-side from
// the session identity before any PDF is produced. Only PUBLISHED results
// are ever rendered.
export const getMarksheetController = async (req, res) => {
    try {
        const studentId =
            typeof req.query.studentId === "string"
                ? req.query.studentId.trim()
                : "";

        const { published, student } = await getPublishedMarksheetResult(
            req.params.examId,
            studentId,
            { userRole: req.user?.userRole, userId: req.user?.id }
        );

        const { buffer, filename } = await generateMarksheetPdf({
            published,
            student,
        });

        res.status(200);
        res.set({
            "Content-Type": "application/pdf",
            "Content-Disposition": `attachment; filename="${filename}"`,
            "Content-Length": String(buffer.length),
            "Cache-Control": "no-store",
        });
        res.send(buffer);
    } catch (error) {
        sendError(res, error, "Failed to generate marksheet.");
    }
};

// ---------------------------------------------------------------------------
// Shared reference data for the admin exam pages
// ---------------------------------------------------------------------------
export const getExamReferenceController = async (req, res) => {
    try {
        const [types, academicYears, classes] = await Promise.all([
            listExamTypes("ACTIVE"),
            getAcademicYears("ACTIVE"),
            getClasses("ACTIVE"),
        ]);

        res.status(200).json({
            success: true,
            message: "Reference data fetched successfully.",
            data: { examTypes: types, academicYears, classes },
        });
    } catch (error) {
        sendError(res, error, "Failed to fetch reference data.");
    }
};

export const getResultYearsController = async (req, res) => {
    try {
        const years = await listResultAcademicYears();

        res.status(200).json({
            success: true,
            message: "Academic years fetched successfully.",
            data: years,
        });
    } catch (error) {
        sendError(res, error, "Failed to fetch academic years.");
    }
};
