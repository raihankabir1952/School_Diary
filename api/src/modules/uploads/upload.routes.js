
import express from "express";
import multer from "multer";

import { verifyAuth } from "../../middlewares/auth.middleware.js";

import {
    uploadImageController,
    generateActivityImageController,
} from "./upload.controller.js";

const router = express.Router();

const allowedMimeTypes = [
    "image/jpeg",
    "image/png",
    "image/webp",
];

const upload = multer({
    storage: multer.memoryStorage(),

    limits: {
        fileSize: 5 * 1024 * 1024,
    },

    fileFilter: (req, file, callback) => {
        if (!allowedMimeTypes.includes(file.mimetype)) {
            return callback(
                new Error("Only JPG, PNG, and WEBP images are allowed.")
            );
        }

        callback(null, true);
    },
});

// Manual Image Upload
router.post(
    "/image",
    verifyAuth,
    (req, res, next) => {
        upload.single("image")(req, res, (error) => {
            if (error instanceof multer.MulterError) {
                if (error.code === "LIMIT_FILE_SIZE") {
                    return res.status(400).json({
                        success: false,
                        message: "Image size cannot exceed 5 MB.",
                    });
                }

                return res.status(400).json({
                    success: false,
                    message: error.message,
                });
            }

            if (error) {
                return res.status(400).json({
                    success: false,
                    message: error.message,
                });
            }

            next();
        });
    },
    uploadImageController
);

// AI Activity Image Generation
router.post(
    "/generate-activity",
    verifyAuth,
    generateActivityImageController
);

export default router;
