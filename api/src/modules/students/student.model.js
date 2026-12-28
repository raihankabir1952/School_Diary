
import { ObjectId } from "mongodb";
import { db } from "../../config/db.js";

const studentsCollection = db.collection("students");
const countersCollection = db.collection("counters");

// Generate Student ID and Login Email
export const generateStudentCredentials = async (academicYear) => {
    const year =
        String(academicYear).match(/\d{4}/)?.[0] ||
        String(new Date().getFullYear());

    const result = await countersCollection.findOneAndUpdate(
        { _id: `student-${year}` },
        { $inc: { sequence: 1 } },
        { upsert: true, returnDocument: "after" }
    );

    const counter = result.value || result;
    const serial = String(counter.sequence).padStart(3, "0");

    return {
        studentId: `STU-${year}-${serial}`,
        loginEmail: `student${year}${serial}@schooldiary.com`,
    };
};

// Create Student
export const createStudent = async (studentData) => {
    const result = await studentsCollection.insertOne({
        ...studentData,
        createdAt: new Date(),
        updatedAt: new Date(),
    });

    return await studentsCollection.findOne({
        _id: result.insertedId,
    });
};

// Get All Students
// Without a search term the full list is returned (existing behavior).
// With a search term, matches by student ID or name (case-insensitive)
// and returns only the fields needed for student selection, capped at 20.
export const getAllStudents = async (search = "") => {
    const searchTerm = String(search || "").trim();

    if (!searchTerm) {
        return await studentsCollection
            .find({})
            .sort({ createdAt: -1 })
            .toArray();
    }

    const escapedSearch = searchTerm.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

    return await studentsCollection
        .find(
            {
                $or: [
                    { studentId: { $regex: escapedSearch, $options: "i" } },
                    { name: { $regex: escapedSearch, $options: "i" } },
                ],
            },
            {
                projection: {
                    _id: 0,
                    studentId: 1,
                    name: 1,
                    image: 1,
                    className: 1,
                    sectionName: 1,
                    rollNumber: 1,
                    payment: 1,
                    accountStatus: 1,
                },
            }
        )
        .sort({ createdAt: -1 })
        .limit(20)
        .toArray();
};

// Get Students Page (Admin All Students list)
// All provided filters work together (AND). Returns only the list
// fields, pagination metadata, and the distinct class/section values
// already present in the data (used as filter options).
export const getStudentsPage = async ({
    search = "",
    className = "",
    sectionName = "",
    accountStatus = "",
    page = 1,
    limit = 20,
}) => {
    const filter = {};

    const searchTerm = String(search || "").trim();

    if (searchTerm) {
        const escapedSearch = searchTerm.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        filter.$or = [
            { studentId: { $regex: escapedSearch, $options: "i" } },
            { name: { $regex: escapedSearch, $options: "i" } },
        ];
    }

    if (className) filter.className = className;
    if (sectionName) filter.sectionName = sectionName;
    if (accountStatus) filter.accountStatus = accountStatus;

    const total = await studentsCollection.countDocuments(filter);

    const students = await studentsCollection
        .find(filter, {
            projection: {
                _id: 0,
                studentId: 1,
                name: 1,
                image: 1,
                className: 1,
                sectionName: 1,
                rollNumber: 1,
                academicYear: 1,
                accountStatus: 1,
            },
        })
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .toArray();

    const [classes, sections] = await Promise.all([
        studentsCollection.distinct("className"),
        studentsCollection.distinct("sectionName"),
    ]);

    return {
        students,
        pagination: {
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit) || 1,
        },
        filters: {
            classes: classes.filter(Boolean).sort(),
            sections: sections.filter(Boolean).sort(),
        },
    };
};

// Get Student By ID
export const getStudentById = async (studentId) => {
    return await studentsCollection.findOne({ studentId });
};

// Get Student By MongoDB ObjectId
export const getStudentByObjectId = async (studentObjectId) => {
    return await studentsCollection.findOne({
        _id: studentObjectId,
    });
};


// Get Login Email By User ID (from the Better Auth user document)
export const getLoginEmailByUserId = async (userId) => {
    if (!ObjectId.isValid(userId)) {
        return null;
    }

    const user = await db
        .collection("user")
        .findOne(
            { _id: new ObjectId(userId) },
            { projection: { email: 1, _id: 0 } }
        );

    return user?.email || null;
};

// Update Student By Student ID (Admin edit — student document only)
export const updateStudentByStudentId = async (studentId, updateData) => {
    const result = await studentsCollection.updateOne(
        { studentId },
        {
            $set: {
                ...updateData,
                updatedAt: new Date(),
            },
        }
    );

    if (!result.matchedCount) {
        return null;
    }

    return await getStudentById(studentId);
};

// Get Student By User ID
export const getStudentByUserId = async (userId) => {
    return await studentsCollection.findOne({ userId });
};

// Get Student Payment By User ID
// Projection returns only payment fields — no unrelated personal data.
export const getStudentPaymentByUserId = async (userId) => {
    return await studentsCollection.findOne(
        { userId },
        {
            projection: {
                _id: 0,
                payment: 1,
                paymentHistory: 1,
            },
        }
    );
};

// Record Student Payment (atomic compare-and-set on one document)
// The payment summary and history entry are written in a single
// findOneAndUpdate so they can never diverge. The write only succeeds
// if paidAmount still equals the value the caller read — if another
// payment landed in between, no document matches and null is returned.
export const recordStudentPayment = async (
    studentObjectId,
    expectedPaidAmount,
    payment,
    paymentEntry
) => {
    const result = await studentsCollection.findOneAndUpdate(
        {
            _id: studentObjectId,
            "payment.paidAmount": expectedPaidAmount,
        },
        {
            $set: {
                payment,
                updatedAt: new Date(),
            },
            $push: {
                paymentHistory: paymentEntry,
            },
        },
        { returnDocument: "after" }
    );

    if (!result) {
        return null;
    }

    return result.value || result;
};
// Update Student Profile
export const updateStudentByUserId = async (userId, updateData) => {
    await studentsCollection.updateOne(
        { userId },
        {
            $set: {
                ...updateData,
                updatedAt: new Date(),
            },
        }
    );

    return await getStudentByUserId(userId);
};

// Record Online Student Payment
// Prevents the same transaction from being recorded twice.
export const recordOnlineStudentPayment = async (
    studentObjectId,
    expectedPaidAmount,
    payment,
    paymentEntry,
    transactionId
) => {
    const result = await studentsCollection.findOneAndUpdate(
        {
            _id: studentObjectId,
            "payment.paidAmount": expectedPaidAmount,
            "paymentHistory.transactionId": {
                $ne: transactionId,
            },
        },
        {
            $set: {
                payment,
                updatedAt: new Date(),
            },
            $push: {
                paymentHistory: paymentEntry,
            },
        },
        {
            returnDocument: "after",
        }
    );

    if (!result) {
        return null;
    }

    return result.value || result;
};
// Get Total Student Count (AI Assistant - Read Only)
export const getTotalStudentCount = async () => {
    return await studentsCollection.countDocuments({});
};
// Get Student Count Grouped By Class (AI Assistant - Read Only)
export const getStudentCountByClass = async () => {
    return await studentsCollection.aggregate([
        {
            $group: {
                _id: "$className",
                totalStudents: { $sum: 1 },
            },
        },
        {
            $sort: { _id: 1 },
        },
        {
            $project: {
                _id: 0,
                className: "$_id",
                totalStudents: 1,
            },
        },
    ]).toArray();
};

