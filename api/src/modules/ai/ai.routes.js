import express from "express";
import {
    chatController,
    publishAINoticeController,
} from "./ai.controller.js";
import { verifyAuth } from "../../middlewares/auth.middleware.js";

const router = express.Router();

// Verify Admin
const verifyAdmin = (req, res, next) => {
    if (req.user?.userRole !== "ADMIN") {
        return res.status(403).json({
            success: false,
            message: "Admin access required.",
        });
    }

    next();
};

// AI Chat
router.post("/chat", verifyAuth, verifyAdmin, chatController);

// Publish AI Generated Notice
router.post(
    "/notices/publish",
    verifyAuth,
    verifyAdmin,
    publishAINoticeController
);

export default router;