
import { db } from "../../config/db.js";

const paymentsCollection = db.collection("onlinePayments");

// Create database indexes
export const createPaymentIndexes = async () => {
    await paymentsCollection.createIndex(
        { transactionId: 1 },
        {
            unique: true,
            name: "unique_transaction_id",
        }
    );

    await paymentsCollection.createIndex(
        { studentObjectId: 1, createdAt: -1 },
        {
            name: "student_payment_history",
        }
    );

    await paymentsCollection.createIndex(
        { status: 1, createdAt: -1 },
        {
            name: "payment_status_history",
        }
    );

    // Unique receipt number
    // Only string receipt numbers are indexed.
    await paymentsCollection.createIndex(
        { receiptNumber: 1 },
        {
            unique: true,
            name: "unique_receipt_number",
            partialFilterExpression: {
                receiptNumber: { $type: "string" },
            },
        }
    );

    console.log("Online payment indexes created successfully!");
};

// Create pending payment
export const createPendingPayment = async (paymentData) => {
    const now = new Date();

    const paymentDocument = {
        ...paymentData,
        status: "PENDING",
        receiptNumber: null,
        verifiedAt: null,
        createdAt: now,
        updatedAt: now,
    };

    const result = await paymentsCollection.insertOne(
        paymentDocument
    );

    return {
        ...paymentDocument,
        _id: result.insertedId,
    };
};

// Find payment by transaction ID
export const getPaymentByTransactionId = async (transactionId) => {
    return paymentsCollection.findOne({
        transactionId,
    });
};

// Update payment only if it is still pending
export const updatePendingPayment = async (
    transactionId,
    updateData
) => {
    const result = await paymentsCollection.updateOne(
        {
            transactionId,
            status: "PENDING",
        },
        {
            $set: {
                ...updateData,
                updatedAt: new Date(),
            },
        }
    );

    return result.modifiedCount === 1;
};

// Get payments of a student
export const getStudentOnlinePayments = async (studentObjectId) => {
    return paymentsCollection
        .find({ studentObjectId })
        .sort({ createdAt: -1 })
        .toArray();
};

// Finalize gateway-verified payment
export const finalizeVerifiedPayment = async (
    transactionId,
    receiptData
) => {
    const result = await paymentsCollection.updateOne(
        {
            transactionId,
            status: "GATEWAY_VERIFIED",
            receiptNumber: null,
        },
        {
            $set: {
                ...receiptData,
                status: "SUCCESS",
                completedAt: new Date(),
                updatedAt: new Date(),
            },
        }
    );

    return result.modifiedCount === 1;
};

// ===== AI Assistant Read-Only Helpers =====
// Successful online payments are included only when they are not already
// represented in the embedded student paymentHistory ledger, preventing
// double counting. Pending/failed transactions are never counted. Responses
// contain only safe display fields (no gateway secrets or payloads).

const buildOnlinePaymentDateRange = (dateFrom, dateTo) => {
    const range = {};

    if (dateFrom) range.$gte = dateFrom;
    if (dateTo) range.$lte = dateTo;

    return Object.keys(range).length > 0 ? range : null;
};

const buildSuccessfulOnlineMatch = (dateFrom, dateTo) => {
    const range = buildOnlinePaymentDateRange(dateFrom, dateTo);
    const match = { status: "SUCCESS" };

    if (range) {
        match.$or = [
            { completedAt: range },
            { completedAt: { $exists: false }, createdAt: range },
        ];
    }

    return match;
};

// Monthly totals of successful online payments not present in paymentHistory.
export const getPaymentTrendFromOnlinePayments = async (
    dateFrom,
    dateTo
) => {
    const match = buildSuccessfulOnlineMatch(dateFrom, dateTo);

    return await paymentsCollection
        .aggregate([
            { $match: match },
            {
                $lookup: {
                    from: "students",
                    localField: "transactionId",
                    foreignField: "paymentHistory.transactionId",
                    as: "embeddedMatches",
                },
            },
            { $match: { embeddedMatches: { $size: 0 } } },
            {
                $addFields: {
                    effectiveDate: {
                        $ifNull: ["$completedAt", "$createdAt"],
                    },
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
                    amount: { $sum: { $ifNull: ["$amount", 0] } },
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

// Total of successful online payments not present in student paymentHistory.
export const getUnmatchedOnlinePaymentTotal = async () => {
    const [row] = await paymentsCollection
        .aggregate([
            { $match: { status: "SUCCESS" } },
            {
                $lookup: {
                    from: "students",
                    localField: "transactionId",
                    foreignField: "paymentHistory.transactionId",
                    as: "embeddedMatches",
                },
            },
            { $match: { embeddedMatches: { $size: 0 } } },
            {
                $group: {
                    _id: null,
                    amount: { $sum: { $ifNull: ["$amount", 0] } },
                    count: { $sum: 1 },
                },
            },
            {
                $project: {
                    _id: 0,
                    amount: { $round: ["$amount", 2] },
                    count: 1,
                },
            },
        ])
        .toArray();

    return row || { amount: 0, count: 0 };
};

// Recent successful online payments not present in paymentHistory.
export const getRecentOnlinePaymentsForAI = async (limit = 10) => {
    return await paymentsCollection
        .aggregate([
            { $match: { status: "SUCCESS" } },
            {
                $lookup: {
                    from: "students",
                    localField: "transactionId",
                    foreignField: "paymentHistory.transactionId",
                    as: "embeddedMatches",
                },
            },
            { $match: { embeddedMatches: { $size: 0 } } },
            {
                $addFields: {
                    effectiveDate: {
                        $ifNull: ["$completedAt", "$createdAt"],
                    },
                },
            },
            { $sort: { effectiveDate: -1 } },
            { $limit: limit },
            {
                $project: {
                    _id: 0,
                    transactionId: 1,
                    amount: { $round: [{ $ifNull: ["$amount", 0] }, 2] },
                    paymentDate: "$effectiveDate",
                    paymentMethod: "SSLCOMMERZ",
                    feeType: { $ifNull: ["$feeType", "School Fee"] },
                    receiptNumber: { $ifNull: ["$receiptNumber", null] },
                    studentId: {
                        $ifNull: ["$paymentSnapshot.studentId", "$studentId"],
                    },
                    studentName: {
                        $ifNull: ["$paymentSnapshot.studentName", ""],
                    },
                    className: {
                        $ifNull: ["$paymentSnapshot.className", ""],
                    },
                    sectionName: {
                        $ifNull: ["$paymentSnapshot.sectionName", ""],
                    },
                    source: "online_payments",
                },
            },
        ])
        .toArray();
};
