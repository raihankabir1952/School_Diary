
import { db } from "../../config/db.js";

const examTypesCollection = db.collection("examTypes");
const examsCollection = db.collection("exams");
const examSubjectsCollection = db.collection("exam_subjects");
const examMarksCollection = db.collection("exam_marks");
const resultSummariesCollection = db.collection("result_summaries");
const editRequestsCollection = db.collection("result_edit_requests");
const gradingConfigsCollection = db.collection("grading_configurations");
const auditLogsCollection = db.collection("result_audit_logs");
const studentsCollection = db.collection("students");
const countersCollection = db.collection("counters");

// Generate a sequential human-readable ID using the counters collection
// (same atomic $inc pattern as academic/student/parent IDs).
const generateSequentialId = async (counterKey, prefix) => {
    const result = await countersCollection.findOneAndUpdate(
        { _id: counterKey },
        { $inc: { sequence: 1 } },
        { upsert: true, returnDocument: "after" }
    );

    const counter = result.value || result;
    const serial = String(counter.sequence).padStart(3, "0");

    return `${prefix}-${serial}`;
};

export const generateExamId = () => generateSequentialId("exam", "EXM");
export const generateExamTypeId = () => generateSequentialId("examType", "EXT");
export const generateEditRequestId = () =>
    generateSequentialId("editRequest", "RER");
export const generateAuditLogId = () =>
    generateSequentialId("auditLog", "RAL");

// Indexes (idempotent — awaited from index.js on every startup).
// The unique compound indexes are the database-level guarantees against
// duplicate marks, duplicate configurations and duplicate summaries.
export const ensureExamIndexes = async () => {
    await examTypesCollection.createIndex(
        { nameLower: 1 },
        { unique: true, name: "unique_exam_type_name" }
    );

    await examsCollection.createIndex(
        { examId: 1 },
        { unique: true, name: "unique_exam_id" }
    );
    await examsCollection.createIndex({ academicYearId: 1 });
    await examsCollection.createIndex({ status: 1 });

    await examSubjectsCollection.createIndex(
        { examId: 1, classId: 1, sectionId: 1, subjectId: 1 },
        { unique: true, name: "unique_exam_subject_config" }
    );
    await examSubjectsCollection.createIndex({ examId: 1, classId: 1, sectionId: 1 });

    await examMarksCollection.createIndex(
        { examId: 1, classId: 1, sectionId: 1, subjectId: 1, studentId: 1 },
        { unique: true, name: "unique_exam_mark" }
    );
    await examMarksCollection.createIndex({ examId: 1, studentId: 1 });
    await examMarksCollection.createIndex({ examId: 1, classId: 1, sectionId: 1 });

    await resultSummariesCollection.createIndex(
        { examId: 1, classId: 1, sectionId: 1 },
        { unique: true, name: "unique_result_summary" }
    );
    await resultSummariesCollection.createIndex({ status: 1 });

    // At most one PENDING edit request per teacher + subject scope.
    await editRequestsCollection.createIndex(
        { examId: 1, classId: 1, sectionId: 1, subjectId: 1, teacherUserId: 1 },
        {
            unique: true,
            partialFilterExpression: { status: "PENDING" },
            name: "unique_pending_edit_request",
        }
    );
    await editRequestsCollection.createIndex({ status: 1 });
    await editRequestsCollection.createIndex({ teacherUserId: 1 });

    await gradingConfigsCollection.createIndex(
        { academicYearId: 1 },
        { unique: true, name: "unique_grading_config_per_year" }
    );

    await auditLogsCollection.createIndex({ examId: 1, createdAt: -1 });
    await auditLogsCollection.createIndex({ studentId: 1 });
};

// Seed the four initial exam types — ONLY when the collection is empty.
// Admin can add/rename/deactivate types afterwards; nothing is hardcoded
// in application logic beyond this initial seed.
const DEFAULT_EXAM_TYPES = [
    "Class Test",
    "Half Yearly Examination",
    "Annual Examination",
    "Model Test",
];

export const seedExamTypesIfEmpty = async () => {
    const count = await examTypesCollection.countDocuments();

    if (count > 0) return;

    const now = new Date();

    for (const name of DEFAULT_EXAM_TYPES) {
        const typeId = await generateExamTypeId();

        await examTypesCollection.insertOne({
            typeId,
            name,
            nameLower: name.toLowerCase(),
            status: "ACTIVE",
            createdAt: now,
            updatedAt: now,
        });
    }

    console.log("Seeded initial exam types.");
};

// ----- Exam Types -----
export const getExamTypes = async (status = null) => {
    const filter = status ? { status } : {};

    return await examTypesCollection
        .find(filter)
        .sort({ createdAt: 1 })
        .toArray();
};

export const getExamTypeById = async (typeId) =>
    await examTypesCollection.findOne({ typeId });

export const getExamTypeByName = async (nameLower) =>
    await examTypesCollection.findOne({ nameLower });

export const insertExamType = async (doc) => {
    const result = await examTypesCollection.insertOne({
        ...doc,
        createdAt: new Date(),
        updatedAt: new Date(),
    });

    return await examTypesCollection.findOne({ _id: result.insertedId });
};

export const updateExamType = async (typeId, patch) => {
    await examTypesCollection.updateOne(
        { typeId },
        { $set: { ...patch, updatedAt: new Date() } }
    );

    return await getExamTypeById(typeId);
};

export const deleteExamType = async (typeId) =>
    (await examTypesCollection.deleteOne({ typeId })).deletedCount > 0;

export const countExamsByType = async (typeId) =>
    await examsCollection.countDocuments({ examTypeId: typeId });

// ----- Exams -----
export const insertExam = async (doc) => {
    const result = await examsCollection.insertOne({
        ...doc,
        createdAt: new Date(),
        updatedAt: new Date(),
    });

    return await examsCollection.findOne({ _id: result.insertedId });
};

export const getExamById = async (examId) =>
    await examsCollection.findOne({ examId });

export const getExams = async ({ search = "", academicYearId, classId, status } = {}) => {
    const filter = {};

    if (search) {
        const escaped = String(search).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        filter.name = { $regex: escaped, $options: "i" };
    }

    if (academicYearId) filter.academicYearId = academicYearId;
    if (status) filter.status = status;
    if (classId) filter["classSections.classId"] = classId;

    return await examsCollection.find(filter).sort({ createdAt: -1 }).toArray();
};

export const updateExam = async (examId, patch) => {
    await examsCollection.updateOne(
        { examId },
        { $set: { ...patch, updatedAt: new Date() } }
    );

    return await getExamById(examId);
};

export const deleteExam = async (examId) =>
    (await examsCollection.deleteOne({ examId })).deletedCount > 0;

// ----- Exam Subject Configurations (Full Marks / Pass Marks) -----
export const insertExamSubjectConfigs = async (docs) => {
    if (docs.length === 0) return;

    await examSubjectsCollection.insertMany(
        docs.map((doc) => ({ ...doc, createdAt: new Date(), updatedAt: new Date() }))
    );
};

export const getExamSubjectConfigs = async (examId, classId = null, sectionId = null) => {
    const filter = { examId };

    if (classId) filter.classId = classId;
    if (sectionId) filter.sectionId = sectionId;

    return await examSubjectsCollection.find(filter).toArray();
};

export const deleteExamSubjectConfigs = async (examId, classId, sectionId) =>
    (await examSubjectsCollection.deleteMany({ examId, classId, sectionId }))
        .deletedCount;

export const deleteExamSubjectConfig = async (examId, classId, sectionId, subjectId) =>
    (
        await examSubjectsCollection.deleteOne({
            examId,
            classId,
            sectionId,
            subjectId,
        })
    ).deletedCount > 0;

export const countExamSubjectConfigs = async (examId) =>
    await examSubjectsCollection.countDocuments({ examId });

// ----- Exam Marks -----
export const insertExamMarks = async (docs) => {
    if (docs.length === 0) return;

    await examMarksCollection.insertMany(
        docs.map((doc) => ({ ...doc, createdAt: new Date(), updatedAt: new Date() }))
    );
};

export const getExamMarks = async ({ examId, classId, sectionId, subjectId, studentIds } = {}) => {
    const filter = { examId };

    if (classId) filter.classId = classId;
    if (sectionId) filter.sectionId = sectionId;
    if (subjectId) filter.subjectId = subjectId;
    if (studentIds) filter.studentId = { $in: studentIds };

    return await examMarksCollection.find(filter).toArray();
};

export const getExamMark = async ({ examId, classId, sectionId, subjectId, studentId }) =>
    await examMarksCollection.findOne({ examId, classId, sectionId, subjectId, studentId });

export const updateExamMark = async (
    { examId, classId, sectionId, subjectId, studentId },
    patch
) => {
    const { $push, ...setFields } = patch || {};
    const update = { $set: { ...setFields, updatedAt: new Date() } };

    if ($push) update.$push = $push;

    return await examMarksCollection.updateOne(
        { examId, classId, sectionId, subjectId, studentId },
        update
    );
};

export const countExamMarks = async (examId) =>
    await examMarksCollection.countDocuments({ examId });

// ----- Result Summaries (per exam + class + section) -----
export const getResultSummary = async (examId, classId, sectionId) =>
    await resultSummariesCollection.findOne({ examId, classId, sectionId });

// Create-once helper: concurrent first reads race on the unique index.
export const ensureResultSummaryDoc = async (doc) => {
    try {
        const result = await resultSummariesCollection.insertOne({
            ...doc,
            createdAt: new Date(),
            updatedAt: new Date(),
        });

        return await resultSummariesCollection.findOne({ _id: result.insertedId });
    } catch (error) {
        if (error?.code === 11000) {
            return await getResultSummary(doc.examId, doc.classId, doc.sectionId);
        }

        throw error;
    }
};

export const getResultSummariesByExam = async (examId) =>
    await resultSummariesCollection.find({ examId }).toArray();

export const insertResultSummary = async (doc) => {
    const result = await resultSummariesCollection.insertOne({
        ...doc,
        createdAt: new Date(),
        updatedAt: new Date(),
    });

    return await resultSummariesCollection.findOne({ _id: result.insertedId });
};

export const updateResultSummary = async (examId, classId, sectionId, patch) => {
    await resultSummariesCollection.updateOne(
        { examId, classId, sectionId },
        { $set: { ...patch, updatedAt: new Date() } }
    );

    return await getResultSummary(examId, classId, sectionId);
};

export const deleteResultSummariesByExam = async (examId) =>
    (await resultSummariesCollection.deleteMany({ examId })).deletedCount;

// ----- Result Edit Requests -----
export const insertEditRequest = async (doc) => {
    const result = await editRequestsCollection.insertOne({
        ...doc,
        createdAt: new Date(),
        updatedAt: new Date(),
    });

    return await editRequestsCollection.findOne({ _id: result.insertedId });
};

export const getEditRequestById = async (requestId) =>
    await editRequestsCollection.findOne({ requestId });

export const getEditRequests = async ({ status = null, teacherUserId = null, examId = null } = {}) => {
    const filter = {};

    if (status) filter.status = status;
    if (teacherUserId) filter.teacherUserId = teacherUserId;
    if (examId) filter.examId = examId;

    return await editRequestsCollection.find(filter).sort({ createdAt: -1 }).toArray();
};

export const getEditRequest = async ({ examId, classId, sectionId, subjectId, teacherUserId, status }) => {
    const filter = { examId, classId, sectionId, subjectId, teacherUserId };

    if (status) filter.status = status;

    return await editRequestsCollection.findOne(filter);
};

export const updateEditRequest = async (requestId, patch) => {
    await editRequestsCollection.updateOne(
        { requestId },
        { $set: { ...patch, updatedAt: new Date() } }
    );

    return await getEditRequestById(requestId);
};

export const deleteEditRequestsByExam = async (examId) =>
    (await editRequestsCollection.deleteMany({ examId })).deletedCount;

// ----- Grading Configurations (per academic year) -----
export const getGradingConfig = async (academicYearId) =>
    await gradingConfigsCollection.findOne({ academicYearId });

export const getAllGradingConfigs = async () =>
    await gradingConfigsCollection.find({}).sort({ createdAt: 1 }).toArray();

export const upsertGradingConfig = async (academicYearId, patch) => {
    await gradingConfigsCollection.updateOne(
        { academicYearId },
        {
            $set: { ...patch, academicYearId, updatedAt: new Date() },
            $setOnInsert: { createdAt: new Date() },
        },
        { upsert: true }
    );

    return await getGradingConfig(academicYearId);
};

// ----- Result Audit Logs (append-only) -----
export const insertAuditLog = async (doc) => {
    const logId = await generateAuditLogId();

    const result = await auditLogsCollection.insertOne({
        logId,
        ...doc,
        createdAt: new Date(),
    });

    return await auditLogsCollection.findOne({ _id: result.insertedId });
};

export const getAuditLogsByExam = async (examId, limit = 200) =>
    await auditLogsCollection
        .find({ examId })
        .sort({ createdAt: -1 })
        .limit(limit)
        .toArray();

export const deleteAuditLogsByExam = async (examId) =>
    (await auditLogsCollection.deleteMany({ examId })).deletedCount;

// ----- Students for a Class + Section -----
// Students registered through the API carry classId/sectionId; older records
// may only carry denormalized names, so both shapes are matched.
export const getStudentsForClassSection = async (classId, sectionId, className, sectionName) => {
    const or = [];

    if (classId && sectionId) or.push({ classId, sectionId });
    if (className && sectionName) or.push({ className, sectionName });

    if (or.length === 0) return [];

    return await studentsCollection
        .find({ accountStatus: "ACTIVE", $or: or })
        .sort({ rollNumber: 1, name: 1 })
        .toArray();
};
