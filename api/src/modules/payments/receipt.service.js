
import {
    getStudentReceiptsByUserId,
    getStudentReceiptByUserId,
    getStudentReceiptsByStudentId,
    getStudentReceiptByStudentId,
} from "./receipt.model.js";

import {
    assertParentCanAccessStudent,
} from "../parents/parent.service.js";

import {
    getStudentByUserId,
} from "../students/student.model.js";

// Student: Get My Receipts
export const getMyReceipts = async (userId) => {
    const receipts = await getStudentReceiptsByUserId(userId);

    if (receipts === null) {
        const error = new Error("Student profile not found.");
        error.status = 404;
        throw error;
    }

    return receipts;
};

// Student: Get My Single Receipt
export const getMyReceipt = async (userId, receiptNumber) => {
    if (
        typeof receiptNumber !== "string" ||
        !receiptNumber.trim()
    ) {
        const error = new Error("Receipt number is required.");
        error.status = 400;
        throw error;
    }

    const receipt = await getStudentReceiptByUserId(
        userId,
        receiptNumber.trim()
    );

    if (!receipt) {
        const error = new Error("Receipt not found.");
        error.status = 404;
        throw error;
    }

    return receipt;
};

// Parent: Get Linked Child Receipts
export const getChildReceipts = async (
    parentUserId,
    studentId
) => {
    await assertParentCanAccessStudent(
        parentUserId,
        studentId
    );

    const student = await getStudentReceiptsByStudentId(studentId);

    if (student === null) {
        const error = new Error("Student not found.");
        error.status = 404;
        throw error;
    }

    return student;
};

// Parent: Get One Linked Child Receipt
export const getChildReceipt = async (
    parentUserId,
    studentId,
    receiptNumber
) => {
    await assertParentCanAccessStudent(
        parentUserId,
        studentId
    );

    if (
        typeof receiptNumber !== "string" ||
        !receiptNumber.trim()
    ) {
        const error = new Error("Receipt number is required.");
        error.status = 400;
        throw error;
    }

    const receipt = await getStudentReceiptByStudentId(
        studentId,
        receiptNumber.trim()
    );

    if (!receipt) {
        const error = new Error("Receipt not found.");
        error.status = 404;
        throw error;
    }

    return receipt;
};

// Admin: Get Student Receipts
export const getAdminStudentReceipts = async (studentId) => {
    if (typeof studentId !== "string" || !studentId.trim()) {
        const error = new Error("Student ID is required.");
        error.status = 400;
        throw error;
    }

    const receipts = await getStudentReceiptsByStudentId(
        studentId.trim()
    );

    if (receipts === null) {
        const error = new Error("Student not found.");
        error.status = 404;
        throw error;
    }

    return receipts;
};

// Admin: Get One Student Receipt
export const getAdminStudentReceipt = async (
    studentId,
    receiptNumber
) => {
    if (typeof studentId !== "string" || !studentId.trim()) {
        const error = new Error("Student ID is required.");
        error.status = 400;
        throw error;
    }

    if (
        typeof receiptNumber !== "string" ||
        !receiptNumber.trim()
    ) {
        const error = new Error("Receipt number is required.");
        error.status = 400;
        throw error;
    }

    const receipt = await getStudentReceiptByStudentId(
        studentId.trim(),
        receiptNumber.trim()
    );

    if (!receipt) {
        const error = new Error("Receipt not found.");
        error.status = 404;
        throw error;
    }

    return receipt;
};
