
import express from "express";

import { verifyAuth } from "../../middlewares/auth.middleware.js";

import {
    initiateOnlinePayment,
    paymentSuccessCallback,
    paymentFailCallback,
    paymentCancelCallback,
    paymentIPNCallback,
} from "./payment.controller.js";

const router = express.Router();

// Student Only
const verifyStudent = (req, res, next) => {
    if (req.user?.userRole !== "STUDENT") {
        return res.status(403).json({
            success: false,
            message: "Access denied. Student only.",
        });
    }

    next();
};

// Public SSLCommerz Callbacks
router.post("/success", paymentSuccessCallback);
router.post("/fail", paymentFailCallback);
router.post("/cancel", paymentCancelCallback);
router.post("/ipn", paymentIPNCallback);

// Authenticated Student Payment
router.post(
    "/initiate",
    verifyAuth,
    verifyStudent,
    initiateOnlinePayment
);

export default router;
