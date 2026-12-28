
import express from "express";

import { chatController } from "./ai.controller.js";
import {
    verifyAuth,
    allowRoles,
} from "../../middlewares/auth.middleware.js";

const router = express.Router();

// Admin Only AI Chat
router.post(
    "/chat",
    verifyAuth,
    allowRoles("ADMIN"),
    chatController
);

export default router;
