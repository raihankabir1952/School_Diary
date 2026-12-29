
import { randomBytes } from "node:crypto";

import {
    getStudentByUserId,
    getStudentByObjectId,
    recordOnlineStudentPayment,
} from "../students/student.model.js";

import {
    createPendingPayment,
    getPaymentByTransactionId,
    updatePendingPayment,
    finalizeVerifiedPayment,
} from "./payment.model.js";

import { createSSLCommerzSession } from "./sslcommerz.service.js";
import { notifyOnlinePaymentSuccess } from "../notifications/notification.events.js";

// Generate Unique Receipt Number
const generateReceiptNumber = () => {
    const year = new Date().getFullYear();
    const random = randomBytes(5).toString("hex").toUpperCase();

    return `SDR-${year}-${random}`;
};

// Initiate Student Online Payment
export const initiateStudentOnlinePayment = async ({
    userId,
    email,
    amount,
    phone,
}) => {
    const student = await getStudentByUserId(userId);

    if (!student) {
        throw new Error("Student profile not found.");
    }

    const paymentAmount = Number(amount);

    if (!Number.isFinite(paymentAmount) || paymentAmount < 10) {
        throw new Error("Minimum online payment amount is 10 BDT.");
    }

    const previousPaid = Number(student.payment?.paidAmount || 0);
    const dueAmount = Number(student.payment?.dueAmount || 0);

    if (dueAmount <= 0) {
        throw new Error("You have no outstanding payment due.");
    }

    if (paymentAmount > dueAmount) {
        throw new Error(
            "Payment amount cannot exceed your current due."
        );
    }

    if (!phone || String(phone).trim().length < 6) {
        throw new Error("A valid phone number is required.");
    }

    const studentName =
        student.name ||
        student.fullName ||
        [student.firstName, student.lastName]
            .filter(Boolean)
            .join(" ") ||
        "School Student";

    const transactionId = `SD${randomBytes(12).toString("hex")}`;

    const paymentSnapshot = {
        studentId: student.studentId,
        studentName,
        className: student.className || "",
        sectionName: student.sectionName || "",
        rollNumber: student.rollNumber ?? "",
        previousPaid,
        previousDue: dueAmount,
        amount: paymentAmount,
        feeType: "School Fee",
    };

    const pendingPayment = await createPendingPayment({
        transactionId,
        studentObjectId: student._id,
        studentId: student.studentId,
        amount: paymentAmount,
        feeType: "School Fee",
        paymentSnapshot,
        studentEmail: email,
        studentPhone: String(phone).trim(),
    });

    const apiBaseUrl =
        process.env.API_BASE_URL || "http://localhost:5000";

    const callbackUrls = {
        success: `${apiBaseUrl}/api/payments/success`,
        fail: `${apiBaseUrl}/api/payments/fail`,
        cancel: `${apiBaseUrl}/api/payments/cancel`,
        ipn: `${apiBaseUrl}/api/payments/ipn`,
    };

    try {
        const session = await createSSLCommerzSession({
            amount: paymentAmount,
            transactionId,
            customer: {
                name: studentName,
                email,
                phone: String(phone).trim(),
            },
            callbackUrls,
        });

        await updatePendingPayment(transactionId, {
            gatewayUrl: session.gatewayUrl,
            sessionKey: session.sessionKey,
        });

        return {
            transactionId,
            gatewayUrl: session.gatewayUrl,
            amount: paymentAmount,
            status: pendingPayment.status,
        };
    } catch (error) {
        await updatePendingPayment(transactionId, {
            status: "FAILED",
            failureReason: error.message,
        });

        throw error;
    }
};

// Finalize Verified Online Payment
export const finalizeOnlinePayment = async (transactionId) => {
    const onlinePayment =
        await getPaymentByTransactionId(transactionId);

    if (!onlinePayment) {
        throw new Error("Payment transaction not found.");
    }

    // Already completed
    if (onlinePayment.status === "SUCCESS") {
        await notifyOnlinePaymentSuccess(onlinePayment);
        return onlinePayment;
    }

    if (onlinePayment.status !== "GATEWAY_VERIFIED") {
        throw new Error("Payment has not been gateway verified.");
    }

    const student = await getStudentByObjectId(
        onlinePayment.studentObjectId
    );

    if (!student) {
        throw new Error("Student profile not found.");
    }

    // Check whether this transaction was already recorded.
    const existingEntry = (student.paymentHistory || []).find(
        (entry) => entry.transactionId === transactionId
    );

    let receiptSnapshot;
    let receiptNumber;

    if (existingEntry) {
        // Recover safely if the student update succeeded
        // but payment finalization was interrupted.
        receiptNumber = existingEntry.receiptNumber;
        receiptSnapshot = existingEntry.receiptSnapshot;

        if (!receiptNumber || !receiptSnapshot) {
            throw new Error(
                "Existing payment receipt information is incomplete."
            );
        }
    } else {
        const previousPaid = Number(
            student.payment?.paidAmount || 0
        );

        const previousDue = Number(
            student.payment?.dueAmount || 0
        );

        const amount = Number(onlinePayment.amount);

        if (!Number.isFinite(amount) || amount <= 0) {
            throw new Error("Invalid payment amount.");
        }

        if (amount > previousDue) {
            throw new Error(
                "Student balance changed. Payment requires reconciliation."
            );
        }

        const newPaidAmount = previousPaid + amount;
        const newDueAmount = Math.max(0, previousDue - amount);

        const paymentStatus =
            newDueAmount === 0 ? "PAID" : "PARTIAL";

        receiptNumber = generateReceiptNumber();

        const paymentDate = new Date();

        receiptSnapshot = {
            receiptNumber,

            student: {
                studentId: student.studentId || "",
                name: student.name || student.fullName || "",
                className: student.className || "",
                sectionName: student.sectionName || "",
                rollNumber: student.rollNumber ?? "",
            },

            payment: {
                paymentDate,
                paymentMethod: "SSLCOMMERZ",
                transactionId,
                feeType: onlinePayment.feeType || "School Fee",
                amount,
                previousPaid,
                currentPaid: newPaidAmount,
                currentDue: newDueAmount,
                paymentStatus,
            },
        };

        const updatedPayment = {
            ...student.payment,
            paidAmount: newPaidAmount,
            dueAmount: newDueAmount,
            paymentStatus,
            status: paymentStatus,
        };

        const paymentEntry = {
            paymentId: transactionId,
            transactionId,
            amount,
            paymentDate,
            paymentMethod: "SSLCOMMERZ",
            feeType: onlinePayment.feeType || "School Fee",
            receiptNumber,
            receiptSnapshot,
            receivedBy: "SSLCOMMERZ",
            createdAt: new Date(),
        };

        const studentUpdated = await recordOnlineStudentPayment(
            student._id,
            previousPaid,
            updatedPayment,
            paymentEntry,
            transactionId
        );

        if (!studentUpdated) {
            // Check whether another callback already recorded it.
            const latestStudent = await getStudentByObjectId(
                onlinePayment.studentObjectId
            );

            const duplicateEntry = (
                latestStudent?.paymentHistory || []
            ).find(
                (entry) => entry.transactionId === transactionId
            );

            if (duplicateEntry) {
                receiptNumber = duplicateEntry.receiptNumber;
                receiptSnapshot = duplicateEntry.receiptSnapshot;
            } else {
                throw new Error(
                    "Student payment update conflict. Please retry finalization."
                );
            }
        }
    }

    // Finalize the online payment record
    const finalized = await finalizeVerifiedPayment(
        transactionId,
        {
            receiptNumber,
            receiptSnapshot,
        }
    );

    if (!finalized) {
        const latestPayment =
            await getPaymentByTransactionId(transactionId);

        if (latestPayment?.status === "SUCCESS") {
            await notifyOnlinePaymentSuccess(latestPayment);
            return latestPayment;
        }

        throw new Error(
            "Unable to finalize verified payment."
        );
    }

    const finalPayment = await getPaymentByTransactionId(transactionId);

    if (finalPayment?.status === "SUCCESS") {
        await notifyOnlinePaymentSuccess(finalPayment);
    }

    return finalPayment;
};
