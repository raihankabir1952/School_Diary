
import {
    createAcademicYearRecord,
    getAcademicYearsList,
    updateAcademicYearRecord,
    setCurrentAcademicYear as setCurrentAcademicYearService,
    updateAcademicYearStatus,
    createClassRecord,
    getClassesList,
    updateClassRecord,
    updateClassStatus,
    createSectionRecord,
    getSectionsList,
    updateSectionRecord,
    updateSectionStatus,
    createSubjectRecord,
    getSubjectsList,
    updateSubjectRecord,
    updateSubjectStatus,
    assignSubjectToClass,
    getClassSubjectsList,
    updateClassSubjectStatus,
} from "./academic.service.js";

// Map service domain errors to HTTP status codes.
const sendServiceError = (res, error, fallbackMessage) => {
    if (error.code === "NOT_FOUND") {
        return res.status(404).json({
            success: false,
            message: error.message,
        });
    }

    if (error.code === "DUPLICATE") {
        return res.status(409).json({
            success: false,
            message: error.message,
        });
    }

    return res.status(400).json({
        success: false,
        message: error.message || fallbackMessage,
    });
};

const sendNotFound = (res) =>
    res.status(404).json({
        success: false,
        message: "Record not found.",
    });

// ----- Academic Years -----

export const createAcademicYear = async (req, res) => {
    try {
        const year = await createAcademicYearRecord(req.body);

        res.status(201).json({
            success: true,
            message: "Academic year created successfully.",
            data: year,
        });
    } catch (error) {
        console.error("Academic year creation error:", error.message);
        sendServiceError(res, error, "Failed to create academic year.");
    }
};

export const getAcademicYears = async (req, res) => {
    try {
        const years = await getAcademicYearsList(req.query);

        res.status(200).json({
            success: true,
            message: "Academic years fetched successfully.",
            data: years,
        });
    } catch (error) {
        console.error("Academic years fetch error:", error.message);
        sendServiceError(res, error, "Failed to fetch academic years.");
    }
};

export const updateAcademicYear = async (req, res) => {
    try {
        const year = await updateAcademicYearRecord(req.params.yearId, req.body);

        if (!year) return sendNotFound(res);

        res.status(200).json({
            success: true,
            message: "Academic year updated successfully.",
            data: year,
        });
    } catch (error) {
        console.error("Academic year update error:", error.message);
        sendServiceError(res, error, "Failed to update academic year.");
    }
};

export const setCurrentAcademicYear = async (req, res) => {
    try {
        const year = await setCurrentAcademicYearService(req.params.yearId);

        if (!year) return sendNotFound(res);

        res.status(200).json({
            success: true,
            message: "Current academic year updated successfully.",
            data: year,
        });
    } catch (error) {
        console.error("Current academic year error:", error.message);
        sendServiceError(res, error, "Failed to set current academic year.");
    }
};

export const updateAcademicYearStatusHandler = async (req, res) => {
    try {
        const year = await updateAcademicYearStatus(req.params.yearId, req.body);

        if (!year) return sendNotFound(res);

        res.status(200).json({
            success: true,
            message: "Academic year status updated successfully.",
            data: year,
        });
    } catch (error) {
        console.error("Academic year status error:", error.message);
        sendServiceError(res, error, "Failed to update academic year status.");
    }
};

// ----- Classes -----

export const createClass = async (req, res) => {
    try {
        const cls = await createClassRecord(req.body);

        res.status(201).json({
            success: true,
            message: "Class created successfully.",
            data: cls,
        });
    } catch (error) {
        console.error("Class creation error:", error.message);
        sendServiceError(res, error, "Failed to create class.");
    }
};

export const getClasses = async (req, res) => {
    try {
        const classes = await getClassesList(req.query);

        res.status(200).json({
            success: true,
            message: "Classes fetched successfully.",
            data: classes,
        });
    } catch (error) {
        console.error("Classes fetch error:", error.message);
        sendServiceError(res, error, "Failed to fetch classes.");
    }
};

export const updateClass = async (req, res) => {
    try {
        const cls = await updateClassRecord(req.params.classId, req.body);

        if (!cls) return sendNotFound(res);

        res.status(200).json({
            success: true,
            message: "Class updated successfully.",
            data: cls,
        });
    } catch (error) {
        console.error("Class update error:", error.message);
        sendServiceError(res, error, "Failed to update class.");
    }
};

export const updateClassStatusHandler = async (req, res) => {
    try {
        const cls = await updateClassStatus(req.params.classId, req.body);

        if (!cls) return sendNotFound(res);

        res.status(200).json({
            success: true,
            message: "Class status updated successfully.",
            data: cls,
        });
    } catch (error) {
        console.error("Class status error:", error.message);
        sendServiceError(res, error, "Failed to update class status.");
    }
};

// ----- Sections -----

export const createSection = async (req, res) => {
    try {
        const section = await createSectionRecord(req.body);

        res.status(201).json({
            success: true,
            message: "Section created successfully.",
            data: section,
        });
    } catch (error) {
        console.error("Section creation error:", error.message);
        sendServiceError(res, error, "Failed to create section.");
    }
};

export const getSections = async (req, res) => {
    try {
        const sections = await getSectionsList(req.query);

        res.status(200).json({
            success: true,
            message: "Sections fetched successfully.",
            data: sections,
        });
    } catch (error) {
        console.error("Sections fetch error:", error.message);
        sendServiceError(res, error, "Failed to fetch sections.");
    }
};

export const updateSection = async (req, res) => {
    try {
        const section = await updateSectionRecord(req.params.sectionId, req.body);

        if (!section) return sendNotFound(res);

        res.status(200).json({
            success: true,
            message: "Section updated successfully.",
            data: section,
        });
    } catch (error) {
        console.error("Section update error:", error.message);
        sendServiceError(res, error, "Failed to update section.");
    }
};

export const updateSectionStatusHandler = async (req, res) => {
    try {
        const section = await updateSectionStatus(req.params.sectionId, req.body);

        if (!section) return sendNotFound(res);

        res.status(200).json({
            success: true,
            message: "Section status updated successfully.",
            data: section,
        });
    } catch (error) {
        console.error("Section status error:", error.message);
        sendServiceError(res, error, "Failed to update section status.");
    }
};

// ----- Subjects -----

export const createSubject = async (req, res) => {
    try {
        const subject = await createSubjectRecord(req.body);

        res.status(201).json({
            success: true,
            message: "Subject created successfully.",
            data: subject,
        });
    } catch (error) {
        console.error("Subject creation error:", error.message);
        sendServiceError(res, error, "Failed to create subject.");
    }
};

export const getSubjects = async (req, res) => {
    try {
        const subjects = await getSubjectsList(req.query);

        res.status(200).json({
            success: true,
            message: "Subjects fetched successfully.",
            data: subjects,
        });
    } catch (error) {
        console.error("Subjects fetch error:", error.message);
        sendServiceError(res, error, "Failed to fetch subjects.");
    }
};

export const updateSubject = async (req, res) => {
    try {
        const subject = await updateSubjectRecord(req.params.subjectId, req.body);

        if (!subject) return sendNotFound(res);

        res.status(200).json({
            success: true,
            message: "Subject updated successfully.",
            data: subject,
        });
    } catch (error) {
        console.error("Subject update error:", error.message);
        sendServiceError(res, error, "Failed to update subject.");
    }
};

export const updateSubjectStatusHandler = async (req, res) => {
    try {
        const subject = await updateSubjectStatus(req.params.subjectId, req.body);

        if (!subject) return sendNotFound(res);

        res.status(200).json({
            success: true,
            message: "Subject status updated successfully.",
            data: subject,
        });
    } catch (error) {
        console.error("Subject status error:", error.message);
        sendServiceError(res, error, "Failed to update subject status.");
    }
};

// ----- Class Subjects -----

export const assignSubject = async (req, res) => {
    try {
        const assignment = await assignSubjectToClass(req.params.classId, req.body);

        res.status(201).json({
            success: true,
            message: "Subject assigned to class successfully.",
            data: assignment,
        });
    } catch (error) {
        console.error("Class subject assignment error:", error.message);
        sendServiceError(res, error, "Failed to assign subject to class.");
    }
};

export const getClassSubjects = async (req, res) => {
    try {
        const result = await getClassSubjectsList(req.params.classId);

        if (!result) return sendNotFound(res);

        res.status(200).json({
            success: true,
            message: "Class subjects fetched successfully.",
            data: result,
        });
    } catch (error) {
        console.error("Class subjects fetch error:", error.message);
        sendServiceError(res, error, "Failed to fetch class subjects.");
    }
};

export const updateClassSubjectStatusHandler = async (req, res) => {
    try {
        const assignment = await updateClassSubjectStatus(
            req.params.classSubjectId,
            req.body
        );

        if (!assignment) return sendNotFound(res);

        res.status(200).json({
            success: true,
            message: "Class subject status updated successfully.",
            data: assignment,
        });
    } catch (error) {
        console.error("Class subject status error:", error.message);
        sendServiceError(res, error, "Failed to update class subject status.");
    }
};
