
import { db } from "../../config/db.js";

const studentsCollection = db.collection("students");

// Get Student Receipts By User ID
export const getStudentReceiptsByUserId = async (userId) => {
    const student = await studentsCollection.findOne(
        { userId },
        {
            projection: {
                _id: 0,
                studentId: 1,
                paymentHistory: 1,
            },
        }
    );

    if (!student) {
        return null;
    }

    const paymentHistory = Array.isArray(student.paymentHistory)
        ? student.paymentHistory
        : [];

    return paymentHistory
        .filter(
            (payment) =>
                payment.receiptNumber &&
                payment.receiptSnapshot
        )
        .sort(
            (a, b) =>
                new Date(b.createdAt || b.paymentDate).getTime() -
                new Date(a.createdAt || a.paymentDate).getTime()
        )
        .map((payment) => payment.receiptSnapshot);
};

// Get Single Student Receipt By User ID
export const getStudentReceiptByUserId = async (
    userId,
    receiptNumber
) => {
    const student = await studentsCollection.findOne(
        {
            userId,
            "paymentHistory.receiptNumber": receiptNumber,
        },
        {
            projection: {
                _id: 0,
                paymentHistory: 1,
            },
        }
    );

    if (!student) {
        return null;
    }

    const payment = (student.paymentHistory || []).find(
        (item) => item.receiptNumber === receiptNumber
    );

    return payment?.receiptSnapshot || null;
};

// Get Student Receipts By Student ID (Admin)
export const getStudentReceiptsByStudentId = async (studentId) => {
    const student = await studentsCollection.findOne(
        { studentId },
        {
            projection: {
                _id: 0,
                studentId: 1,
                paymentHistory: 1,
            },
        }
    );

    if (!student) {
        return null;
    }

    const paymentHistory = Array.isArray(student.paymentHistory)
        ? student.paymentHistory
        : [];

    return paymentHistory
        .filter(
            (payment) =>
                payment.receiptNumber &&
                payment.receiptSnapshot
        )
        .sort(
            (a, b) =>
                new Date(b.createdAt || b.paymentDate).getTime() -
                new Date(a.createdAt || a.paymentDate).getTime()
        )
        .map((payment) => payment.receiptSnapshot);
};

// Get Single Student Receipt By Student ID (Admin)
export const getStudentReceiptByStudentId = async (
    studentId,
    receiptNumber
) => {
    const student = await studentsCollection.findOne(
        {
            studentId,
            "paymentHistory.receiptNumber": receiptNumber,
        },
        {
            projection: {
                _id: 0,
                paymentHistory: 1,
            },
        }
    );

    if (!student) {
        return null;
    }

    const payment = (student.paymentHistory || []).find(
        (item) => item.receiptNumber === receiptNumber
    );

    return payment?.receiptSnapshot || null;
};
