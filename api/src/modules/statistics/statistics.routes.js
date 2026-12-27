import express from "express";
import { verifyAuth } from "../../middlewares/auth.middleware.js";

import {
    getStatisticsController,
    getPublicStatisticsController,
} from "./statistics.controller.js";

const router = express.Router();

// Admin Role Verification
const verifyAdmin = (req, res, next) => {
    if (req.user?.userRole !== "ADMIN") {
        return res.status(403).json({
            success: false,
            message: "Access denied. Admin only.",
        });
    }

    next();
};

// Public Homepage Statistics
router.get("/public", getPublicStatisticsController);

// Protected Admin Dashboard Statistics
router.get("/", verifyAuth, verifyAdmin, getStatisticsController);

export default router;