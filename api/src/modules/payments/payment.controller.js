import {
    initiateStudentOnlinePayment,
    finalizeOnlinePayment,
} from "./payment.service.js";

import {
    getPaymentByTransactionId,
    updatePendingPayment,
} from "./payment.model.js";

import {
    validateSSLCommerzTransaction,
} from "./sslcommerz.service.js";

// Get Transaction ID
const getTransactionId = (req) =>
    req.body?.tran_id || req.query?.tran_id || "";

// Redirect to Payment Result Pages
const redirectToPaymentResult = (res, status, transactionId = "") => {
    let path = "/student-dashboard/payments";

    if (status === "success") {
        path = "/payment/success";
    } else if (status === "cancelled") {
        path = "/payment/cancel";
    }

    const url = new URL(
        path,
        process.env.CLIENT_URL || "http://localhost:3000"
    );

    url.searchParams.set("payment", status);

    if (transactionId) {
        url.searchParams.set("tran_id", transactionId);
    }

    return res.redirect(url.toString());
};

// Initiate Student Online Payment
export const initiateOnlinePayment = async (req, res) => {
    try {
        const result = await initiateStudentOnlinePayment({
            userId: req.user.id,
            email: req.user.email,
            amount: req.body.amount,
            phone: req.body.phone,
        });

        return res.status(201).json({
            success: true,
            message: "Payment session created successfully.",
            data: result,
        });
    } catch (error) {
        console.error(
            "Online payment initiation error:",
            error.message
        );

        return res.status(400).json({
            success: false,
            message: error.message,
        });
    }
};

// Common Success and IPN Verification + Finalization
const processSuccessfulCallback = async (req) => {
    const transactionId = getTransactionId(req);
    const validationId = req.body?.val_id || req.query?.val_id;

    if (!transactionId) {
        throw new Error("Missing transaction ID.");
    }

    const payment = await getPaymentByTransactionId(transactionId);

    if (!payment) {
        throw new Error("Payment transaction not found.");
    }

    // Already completed
    if (payment.status === "SUCCESS") {
        return payment;
    }

    // Verify transaction if not already verified
    if (payment.status === "PENDING") {
        if (!validationId) {
            throw new Error("Missing validation ID.");
        }

        const validation = await validateSSLCommerzTransaction({
            validationId,
            expectedTransactionId: payment.transactionId,
            expectedAmount: payment.amount,
        });

        const updated = await updatePendingPayment(
            transactionId,
            {
                status: "GATEWAY_VERIFIED",
                gatewayValidation: validation,
                verifiedAt: new Date(),
            }
        );

        if (!updated) {
            const latestPayment =
                await getPaymentByTransactionId(transactionId);

            if (
                latestPayment?.status !== "GATEWAY_VERIFIED" &&
                latestPayment?.status !== "SUCCESS"
            ) {
                throw new Error(
                    "Unable to update payment verification status."
                );
            }
        }
    } else if (payment.status !== "GATEWAY_VERIFIED") {
        throw new Error(
            "This payment is no longer pending."
        );
    }

    // Update student balance and generate receipt
    return await finalizeOnlinePayment(transactionId);
};

// Success Callback
export const paymentSuccessCallback = async (req, res) => {
    try {
        const payment = await processSuccessfulCallback(req);

        return redirectToPaymentResult(
            res,
            "success",
            payment.transactionId
        );
    } catch (error) {
        console.error(
            "Payment success verification error:",
            error.message
        );

        return redirectToPaymentResult(
            res,
            "verification_failed",
            getTransactionId(req)
        );
    }
};

// IPN Callback
export const paymentIPNCallback = async (req, res) => {
    try {
        await processSuccessfulCallback(req);

        return res.status(200).send("Payment processed successfully.");
    } catch (error) {
        console.error(
            "Payment IPN processing error:",
            error.message
        );

        return res.status(400).send(
            "Payment processing failed."
        );
    }
};

// Failed Payment Callback
export const paymentFailCallback = async (req, res) => {
    const transactionId = getTransactionId(req);

    return redirectToPaymentResult(
        res,
        "failed",
        transactionId
    );
};

// Cancelled Payment Callback
export const paymentCancelCallback = async (req, res) => {
    const transactionId = getTransactionId(req);

    return redirectToPaymentResult(
        res,
        "cancelled",
        transactionId
    );
};