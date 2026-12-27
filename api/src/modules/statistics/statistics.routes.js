
import express from "express";
import { verifyAuth } from "../../middlewares/auth.middleware.js";
import { getStatisticsController } from "./statistics.controller.js";

const router = express.Router();

const verifyAdmin = (req, res, next) => {
    if (req.user?.userRole !== "ADMIN") {
        return res.status(403).json({
            success: false,
            message: "Access denied. Admin only.",
        });
    }

    next();
};

router.get("/", verifyAuth, verifyAdmin, getStatisticsController);

export default router;
