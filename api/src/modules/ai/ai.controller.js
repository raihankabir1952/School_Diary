
import { generateAIResponse } from "./ai.service.js";
import { createNoticeRecord } from "../notices/notice.service.js";

// AI Chat
export const chatController = async (req, res) => {
    try {
        const { message } = req.body;

        if (!message || typeof message !== "string" || !message.trim()) {
            return res.status(400).json({
                success: false,
                message: "Please provide a valid message.",
            });
        }

        if (message.length > 4000) {
            return res.status(400).json({
                success: false,
                message: "Message cannot exceed 4000 characters.",
            });
        }

        const result = await generateAIResponse(message.trim());

        if (typeof result === "object" && result.type === "notice_draft") {
            return res.status(200).json({
                success: true,
                message: "Notice draft generated successfully.",
                data: result,
            });
        }

        return res.status(200).json({
            success: true,
            message: "AI response generated successfully.",
            data: {
                reply: result,
                noticeDraft: null,
            },
        });
    } catch (error) {
        console.error("AI Chat Error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Unable to generate AI response. Please try again.",
        });
    }
};

// Confirm and Publish AI-generated Notice
export const publishAINoticeController = async (req, res) => {
    try {
        const {
            title,
            description,
            category,
            priority,
            expiryDate,
        } = req.body;

        const notice = await createNoticeRecord({
            title,
            description,
            category,
            priority,
            expiryDate: expiryDate || null,
            status: "PUBLISHED",
        });

        return res.status(201).json({
            success: true,
            message: "Notice published successfully.",
            data: notice,
        });
    } catch (error) {
        return res.status(error.statusCode || 500).json({
            success: false,
            message: error.message || "Failed to publish Notice.",
        });
    }
};
