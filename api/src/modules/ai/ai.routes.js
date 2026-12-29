
import express from "express";

import {
    chatController,
    publishAINoticeController,
    createAIConversationController,
    getAIConversationsController,
    getAIConversationController,
    deleteAIConversationController,
} from "./ai.controller.js";

import { verifyAuth, allowRoles } from "../../middlewares/auth.middleware.js";

const router = express.Router();

// Admin Access
const verifyAdmin = allowRoles("ADMIN");

// AI Chat
router.post("/chat", verifyAuth, verifyAdmin, chatController);

// AI Notice Publish
router.post(
    "/notices/publish",
    verifyAuth,
    verifyAdmin,
    publishAINoticeController
);

// Create New Conversation
router.post(
    "/conversations",
    verifyAuth,
    verifyAdmin,
    createAIConversationController
);

// Get All Conversations
router.get(
    "/conversations",
    verifyAuth,
    verifyAdmin,
    getAIConversationsController
);

// Get Single Conversation
router.get(
    "/conversations/:id",
    verifyAuth,
    verifyAdmin,
    getAIConversationController
);

// Delete Conversation
router.delete(
    "/conversations/:id",
    verifyAuth,
    verifyAdmin,
    deleteAIConversationController
);

export default router;
