import express from "express";

import { verifyAuth } from "../../middlewares/auth.middleware.js";
import {
    deleteNotificationController,
    getNotificationsController,
    getUnreadNotificationCountController,
    markAllNotificationsReadController,
    markNotificationReadController,
} from "./notification.controller.js";

const router = express.Router();

// All notification routes operate on the authenticated user's own records.
router.use(verifyAuth);

// Static routes must be declared before :id routes.
router.get("/unread-count", getUnreadNotificationCountController);
router.patch("/read-all", markAllNotificationsReadController);

router.get("/", getNotificationsController);
router.patch("/:id/read", markNotificationReadController);
router.delete("/:id", deleteNotificationController);

export default router;
