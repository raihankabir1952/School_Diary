
import express from "express";

import {
    createNoticeController,
    getAllNoticesController,
    getPublishedNoticesController,
    getNoticeDetailsController,
    getPublishedNoticeDetailsController,
    updateNoticeController,
    deleteNoticeController,
} from "./notice.controller.js";

import { verifyAuth } from "../../middlewares/auth.middleware.js";

const router = express.Router();

// Admin Only
const verifyAdmin = (req, res, next) => {
    if (req.user?.userRole !== "ADMIN") {
        return res.status(403).json({
            success: false,
            message: "Admin access required.",
        });
    }

    next();
};

// Public: Get published notices
router.get("/", getPublishedNoticesController);

// Public: Get published notice details
router.get("/:noticeId", getPublishedNoticeDetailsController);

// Admin: Get all notices including drafts
router.get(
    "/admin/all",
    verifyAuth,
    verifyAdmin,
    getAllNoticesController
);

// Admin: Get any notice details
router.get(
    "/admin/:noticeId",
    verifyAuth,
    verifyAdmin,
    getNoticeDetailsController
);

// Admin: Create notice
router.post(
    "/",
    verifyAuth,
    verifyAdmin,
    createNoticeController
);

// Admin: Update notice
router.patch(
    "/:noticeId",
    verifyAuth,
    verifyAdmin,
    updateNoticeController
);

// Admin: Delete notice
router.delete(
    "/:noticeId",
    verifyAuth,
    verifyAdmin,
    deleteNoticeController
);

export default router;
