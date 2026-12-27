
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
