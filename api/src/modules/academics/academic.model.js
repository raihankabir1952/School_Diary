
import { db } from "../../config/db.js";

const academicYearsCollection = db.collection("academicYears");
const classesCollection = db.collection("classes");
const sectionsCollection = db.collection("sections");
const subjectsCollection = db.collection("subjects");
const classSubjectsCollection = db.collection("classSubjects");
const countersCollection = db.collection("counters");

// Indexes (idempotent — safe to run on every startup).
// The partial unique index is the database-level guarantee that at
// most one academic year can be marked current.
const indexDefinitions = [
    [academicYearsCollection, { name: 1 }, { unique: true, name: "unique_academic_year_name" }],
    [
        academicYearsCollection,
        { isCurrent: 1 },
        {
            unique: true,
            partialFilterExpression: { isCurrent: true },
            name: "unique_current_academic_year",
        },
    ],
    [classesCollection, { nameLower: 1 }, { unique: true, name: "unique_class_name" }],
    [
        sectionsCollection,
        { classId: 1, nameLower: 1 },
        { unique: true, name: "unique_section_per_class" },
    ],
    [subjectsCollection, { nameLower: 1 }, { unique: true, name: "unique_subject_name" }],
    [
        classSubjectsCollection,
        { classId: 1, subjectId: 1, academicYearId: 1 },
        { unique: true, name: "unique_class_subject_assignment" },
    ],
    [sectionsCollection, { classId: 1 }, { name: "sections_by_class" }],
    [classSubjectsCollection, { classId: 1 }, { name: "class_subjects_by_class" }],
    [classSubjectsCollection, { subjectId: 1 }, { name: "class_subjects_by_subject" }],
];

for (const [collection, keys, options] of indexDefinitions) {
    collection.createIndex(keys, options).catch((error) => {
        console.error("Academic index creation failed:", error.message);
    });
}

// Generate a sequential human-readable ID using the counters
// collection (same atomic $inc pattern as student/teacher IDs).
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

export const generateAcademicYearId = () =>
    generateSequentialId("academicYear", "AYR");
export const generateClassId = () => generateSequentialId("class", "CLS");
export const generateSectionId = () => generateSequentialId("section", "SEC");
export const generateSubjectId = () => generateSequentialId("subject", "SUB");
export const generateClassSubjectId = () =>
    generateSequentialId("classSubject", "CSUB");

// Generic insert used by every academic entity (mirrors createStudent).
const insertAcademicDoc = async (collection, doc) => {
    const result = await collection.insertOne({
        ...doc,
        createdAt: new Date(),
        updatedAt: new Date(),
    });

    return await collection.findOne({ _id: result.insertedId });
};

// Generic find-by-code / update-by-code helpers.
const findByCode = async (collection, field, code) =>
    await collection.findOne({ [field]: code });

const updateByCode = async (collection, field, code, updateData) => {
    await collection.updateOne(
        { [field]: code },
        {
            $set: {
                ...updateData,
                updatedAt: new Date(),
            },
        }
    );

    return await findByCode(collection, field, code);
};

// ----- Academic Years -----
export const createAcademicYear = (doc) =>
    insertAcademicDoc(academicYearsCollection, doc);

export const getAcademicYearById = (yearId) =>
    findByCode(academicYearsCollection, "yearId", yearId);

export const getAcademicYears = async (status = null) => {
    const filter = status ? { status } : {};

    return await academicYearsCollection
        .find(filter)
        .sort({ name: -1 })
        .toArray();
};

export const updateAcademicYear = (yearId, updateData) =>
    updateByCode(academicYearsCollection, "yearId", yearId, updateData);

// Unset the current flag on every year except the given document.
export const unsetCurrentAcademicYears = async (exceptObjectId) => {
    await academicYearsCollection.updateMany(
        { isCurrent: true, _id: { $ne: exceptObjectId } },
        { $set: { isCurrent: false, updatedAt: new Date() } }
    );
};

// ----- Classes -----
export const createClass = (doc) => insertAcademicDoc(classesCollection, doc);

export const getClassById = (classId) =>
    findByCode(classesCollection, "classId", classId);

export const getClasses = async (status = null) => {
    const filter = status ? { status } : {};

    return await classesCollection
        .find(filter)
        .sort({ displayOrder: 1, name: 1 })
        .toArray();
};

export const updateClass = (classId, updateData) =>
    updateByCode(classesCollection, "classId", classId, updateData);

// ----- Sections -----
export const createSection = (doc) =>
    insertAcademicDoc(sectionsCollection, doc);

export const getSectionById = (sectionId) =>
    findByCode(sectionsCollection, "sectionId", sectionId);

export const getSections = async (classId = null, status = null) => {
    const filter = {};

    if (classId) filter.classId = classId;
    if (status) filter.status = status;

    return await sectionsCollection
        .find(filter)
        .sort({ displayOrder: 1, name: 1 })
        .toArray();
};

export const updateSection = (sectionId, updateData) =>
    updateByCode(sectionsCollection, "sectionId", sectionId, updateData);

export const countActiveSections = async (classId) =>
    await sectionsCollection.countDocuments({ classId, status: "ACTIVE" });

// ----- Subjects -----
export const createSubject = (doc) =>
    insertAcademicDoc(subjectsCollection, doc);

export const getSubjectById = (subjectId) =>
    findByCode(subjectsCollection, "subjectId", subjectId);

export const getSubjects = async (status = null, subjectIds = null) => {
    const filter = {};

    if (status) filter.status = status;
    if (subjectIds) filter.subjectId = { $in: subjectIds };

    return await subjectsCollection
        .find(filter)
        .sort({ name: 1 })
        .toArray();
};

export const updateSubject = (subjectId, updateData) =>
    updateByCode(subjectsCollection, "subjectId", subjectId, updateData);

// ----- Class Subjects -----
export const createClassSubject = (doc) =>
    insertAcademicDoc(classSubjectsCollection, doc);

export const getClassSubjectById = (classSubjectId) =>
    findByCode(classSubjectsCollection, "classSubjectId", classSubjectId);

export const getClassSubjects = async (classId, status = null) => {
    const filter = { classId };

    if (status) filter.status = status;

    return await classSubjectsCollection
        .find(filter)
        .sort({ createdAt: -1 })
        .toArray();
};

export const updateClassSubject = (classSubjectId, updateData) =>
    updateByCode(
        classSubjectsCollection,
        "classSubjectId",
        classSubjectId,
        updateData
    );

export const countActiveClassSubjectsForSubject = async (subjectId) =>
    await classSubjectsCollection.countDocuments({
        subjectId,
        status: "ACTIVE",
    });

// AI Assistant read-only helper: compact list of every class-subject assignment.
export const getAllClassSubjects = async () =>
    await classSubjectsCollection
        .find(
            {},
            {
                projection: {
                    _id: 0,
                    classSubjectId: 1,
                    classId: 1,
                    subjectId: 1,
                    academicYearId: 1,
                    status: 1,
                },
            }
        )
        .sort({ classId: 1, subjectId: 1 })
        .limit(1000)
        .toArray();
