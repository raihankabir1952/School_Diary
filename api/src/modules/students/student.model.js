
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

// ===== AI Assistant Read-Only Helpers =====
// Every helper below is server-side, uses safe projections, and is capped
// so the AI can never request unrestricted database access.

const escapeSearchRegex = (value) =>
    String(value || "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const buildStudentPaymentMatch = ({
    classId,
    className,
    sectionId,
    sectionName,
} = {}) => {
    const filter = {};

    if (classId) filter.classId = classId;
    if (className) {
        filter.className = {
            $regex: `^${escapeSearchRegex(className)}$`,
            $options: "i",
        };
    }
    if (sectionId) filter.sectionId = sectionId;
    if (sectionName) {
        filter.sectionName = {
            $regex: `^${escapeSearchRegex(sectionName)}$`,
            $options: "i",
        };
    }

    return filter;
};

// Student overview: totals, status, class/section distribution, recent
// admissions and reliable gender breakdown. Optionally scoped to a class
// and/or section.
export const getStudentOverviewData = async (filters = {}) => {
    const match = buildStudentPaymentMatch(filters);

    const [
        totalStudents,
        statusRows,
        classRows,
        sectionRows,
        recentAdmissions,
        genderRows,
    ] = await Promise.all([
        studentsCollection.countDocuments(match),
        studentsCollection
            .aggregate([
                { $match: match },
                {
                    $group: {
                        _id: "$accountStatus",
                        count: { $sum: 1 },
                    },
                },
            ])
            .toArray(),
        studentsCollection
            .aggregate([
                { $match: match },
                {
                    $group: {
                        _id: "$className",
                        totalStudents: { $sum: 1 },
                    },
                },
                { $sort: { _id: 1 } },
                {
                    $project: {
                        _id: 0,
                        className: "$_id",
                        totalStudents: 1,
                    },
                },
                { $limit: 100 },
            ])
            .toArray(),
        studentsCollection
            .aggregate([
                { $match: match },
                {
                    $group: {
                        _id: {
                            className: "$className",
                            sectionName: "$sectionName",
                        },
                        totalStudents: { $sum: 1 },
                    },
                },
                {
                    $project: {
                        _id: 0,
                        className: "$_id.className",
                        sectionName: "$_id.sectionName",
                        totalStudents: 1,
                    },
                },
                {
                    $sort: {
                        className: 1,
                        sectionName: 1,
                    },
                },
                { $limit: 200 },
            ])
            .toArray(),
        studentsCollection
            .find(match, {
                projection: {
                    _id: 0,
                    studentId: 1,
                    name: 1,
                    className: 1,
                    sectionName: 1,
                    admissionDate: 1,
                    createdAt: 1,
                },
            })
            .sort({ admissionDate: -1, createdAt: -1 })
            .limit(5)
            .toArray(),
        studentsCollection
            .aggregate([
                {
                    $match: {
                        ...match,
                        gender: { $in: ["Male", "Female", "Other"] },
                    },
                },
                {
                    $group: {
                        _id: "$gender",
                        count: { $sum: 1 },
                    },
                },
                {
                    $project: {
                        _id: 0,
                        gender: "$_id",
                        count: 1,
                    },
                },
                { $sort: { gender: 1 } },
            ])
            .toArray(),
    ]);

    const statusMap = new Map(
        statusRows.map((row) => [row._id || "UNKNOWN", row.count])
    );

    return {
        totalStudents,
        activeStudents: statusMap.get("ACTIVE") || 0,
        inactiveStudents: statusMap.get("INACTIVE") || 0,
        otherStatusStudents:
            totalStudents -
            (statusMap.get("ACTIVE") || 0) -
            (statusMap.get("INACTIVE") || 0),
        classDistribution: classRows.filter((row) => row.className),
        sectionDistribution: sectionRows
            .filter((row) => row.className || row.sectionName)
            .map((row) => ({
                className: row.className || "Unassigned",
                sectionName: row.sectionName || "Unassigned",
                totalStudents: row.totalStudents,
            })),
        recentAdmissions,
        genderBreakdown: genderRows,
    };
};

// Search students by name or student ID with safe fields only.
export const searchStudentsForAI = async (query, limit = 8) => {
    const cleanQuery = String(query || "").trim();

    if (!cleanQuery) return [];

    const regex = {
        $regex: escapeSearchRegex(cleanQuery),
        $options: "i",
    };

    return await studentsCollection
        .find(
            {
                $or: [{ name: regex }, { studentId: regex }],
            },
            {
                projection: {
                    _id: 0,
                    studentId: 1,
                    name: 1,
                    className: 1,
                    sectionName: 1,
                    rollNumber: 1,
                    accountStatus: 1,
                },
            }
        )
        .sort({ name: 1, studentId: 1 })
        .limit(limit)
        .toArray();
};

// Detailed but minimal student profile for AI insights.
export const getStudentForAI = async (studentId) => {
    return await studentsCollection.findOne(
        { studentId },
        {
            projection: {
                _id: 0,
                studentId: 1,
                name: 1,
                className: 1,
                sectionName: 1,
                rollNumber: 1,
                academicYear: 1,
                accountStatus: 1,
                gender: 1,
                admissionDate: 1,
                phone: 1,
                payment: 1,
                guardian: 1,
            },
        }
    );
};

// Payment overview computed from the embedded student payment summary.
export const getPaymentOverviewData = async (filters = {}) => {
    const match = buildStudentPaymentMatch(filters);

    const [row] = await studentsCollection
        .aggregate([
            { $match: match },
            {
                $project: {
                    totalFee: {
                        $ifNull: ["$payment.totalFee", 0],
                    },
                    paidAmount: {
                        $ifNull: ["$payment.paidAmount", 0],
                    },
                    dueAmount: {
                        $ifNull: ["$payment.dueAmount", 0],
                    },
                    storedStatus: "$payment.paymentStatus",
                },
            },
            {
                $project: {
                    totalFee: 1,
                    paidAmount: 1,
                    dueAmount: 1,
                    derivedStatus: {
                        $switch: {
                            branches: [
                                {
                                    case: {
                                        $and: [
                                            { $gt: ["$totalFee", 0] },
                                            { $gte: ["$paidAmount", "$totalFee"] },
                                        ],
                                    },
                                    then: "PAID",
                                },
                                {
                                    case: { $gt: ["$paidAmount", 0] },
                                    then: "PARTIAL",
                                },
                            ],
                            default: "UNPAID",
                        },
                    },
                },
            },
            {
                $group: {
                    _id: null,
                    totalStudents: { $sum: 1 },
                    totalFee: { $sum: "$totalFee" },
                    totalCollected: { $sum: "$paidAmount" },
                    totalDue: { $sum: "$dueAmount" },
                    paidStudents: {
                        $sum: {
                            $cond: [{ $eq: ["$derivedStatus", "PAID"] }, 1, 0],
                        },
                    },
                    partialStudents: {
                        $sum: {
                            $cond: [{ $eq: ["$derivedStatus", "PARTIAL"] }, 1, 0],
                        },
                    },
                    unpaidStudents: {
                        $sum: {
                            $cond: [{ $eq: ["$derivedStatus", "UNPAID"] }, 1, 0],
                        },
                    },
                },
            },
        ])
        .toArray();

    const overview = row || {
        totalStudents: 0,
        totalFee: 0,
        totalCollected: 0,
        totalDue: 0,
        paidStudents: 0,
        partialStudents: 0,
        unpaidStudents: 0,
    };

    const round2 = (value) => Math.round(Number(value || 0) * 100) / 100;

    overview.totalFee = round2(overview.totalFee);
    overview.totalCollected = round2(overview.totalCollected);
    overview.totalDue = round2(overview.totalDue);
    overview.collectionPercentage =
        overview.totalFee > 0
            ? round2((overview.totalCollected / overview.totalFee) * 100)
            : 0;

    return overview;
};

export const getDueStudentsForAI = async ({
    classId,
    className,
    sectionId,
    sectionName,
    limit = 10,
} = {}) => {
    const filter = {
        ...buildStudentPaymentMatch({ classId, className, sectionId, sectionName }),
        "payment.dueAmount": { $gt: 0 },
    };

    return await studentsCollection
        .find(filter, {
            projection: {
                _id: 0,
                studentId: 1,
                name: 1,
                className: 1,
                sectionName: 1,
                "payment.totalFee": 1,
                "payment.paidAmount": 1,
                "payment.dueAmount": 1,
                "payment.paymentStatus": 1,
            },
        })
        .sort({ "payment.dueAmount": -1, name: 1 })
        .limit(limit)
        .toArray();
};

const buildPaymentDateRange = (dateFrom, dateTo) => {
    const range = {};

    if (dateFrom) range.$gte = dateFrom;
    if (dateTo) range.$lte = dateTo;

    return Object.keys(range).length > 0 ? range : null;
};

// Monthly collected totals from embedded payment history (canonical ledger).
export const getPaymentTrendFromHistory = async (dateFrom, dateTo) => {
    const range = buildPaymentDateRange(dateFrom, dateTo);

    const match = {};

    if (range) {
        match.$or = [
            { "paymentHistory.paymentDate": range },
            {
                "paymentHistory.paymentDate": { $exists: false },
                "paymentHistory.createdAt": range,
            },
        ];
    }

    return await studentsCollection
        .aggregate([
            { $unwind: "$paymentHistory" },
            { $match: match },
            {
                $addFields: {
                    effectiveDate: {
                        $ifNull: [
                            "$paymentHistory.paymentDate",
                            "$paymentHistory.createdAt",
                        ],
                    },
                    amount: { $ifNull: ["$paymentHistory.amount", 0] },
                },
            },
            {
                $match: {
                    amount: { $gt: 0 },
                },
            },
            {
                $group: {
                    _id: {
                        $dateToString: {
                            format: "%Y-%m",
                            date: "$effectiveDate",
                        },
                    },
                    amount: { $sum: "$amount" },
                    count: { $sum: 1 },
                },
            },
            {
                $project: {
                    _id: 0,
                    month: "$_id",
                    amount: { $round: ["$amount", 2] },
                    count: 1,
                },
            },
            { $sort: { month: 1 } },
            { $limit: 24 },
        ])
        .toArray();
};

// Recent collected payments from embedded payment history.
export const getRecentPaymentsFromHistory = async (limit = 10) => {
    return await studentsCollection
        .aggregate([
            { $unwind: "$paymentHistory" },
            {
                $addFields: {
                    effectiveDate: {
                        $ifNull: [
                            "$paymentHistory.paymentDate",
                            "$paymentHistory.createdAt",
                        ],
                    },
                    amount: { $ifNull: ["$paymentHistory.amount", 0] },
                },
            },
            {
                $match: {
                    amount: { $gt: 0 },
                },
            },
            {
                $sort: {
                    effectiveDate: -1,
                },
            },
            { $limit: limit },
            {
                $project: {
                    _id: 0,
                    studentId: "$studentId",
                    studentName: "$name",
                    className: "$className",
                    sectionName: "$sectionName",
                    amount: { $round: ["$amount", 2] },
                    paymentDate: "$effectiveDate",
                    paymentMethod: {
                        $ifNull: ["$paymentHistory.paymentMethod", "UNKNOWN"],
                    },
                    feeType: {
                        $ifNull: ["$paymentHistory.feeType", "School Fee"],
                    },
                    receiptNumber: {
                        $ifNull: ["$paymentHistory.receiptNumber", null],
                    },
                    transactionId: {
                        $ifNull: [
                            "$paymentHistory.transactionId",
                            "$paymentHistory.paymentId",
                        ],
                    },
                    source: "student_payment_history",
                },
            },
        ])
        .toArray();
};

