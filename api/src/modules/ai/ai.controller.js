
import { generateAIResponse } from "./ai.service.js";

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

        const reply = await generateAIResponse(message.trim());

        return res.status(200).json({
            success: true,
            message: "AI response generated successfully.",
            data: {
                reply,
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
