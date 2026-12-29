import { randomUUID } from "node:crypto";

import { generateAIResponse } from "./ai.service.js";
import { createNoticeRecord } from "../notices/notice.service.js";

import {
    createConversation,
    getUserConversations,
    getConversationById,
    deleteConversation,
    addMessagesToConversation,
    updateMessagePublishedState,
} from "./ai.model.js";

const MAX_MESSAGE_LENGTH = 4000;

// AI Chat With Conversation History
export const chatController = async (req, res) => {
    try {
        const { message, conversationId } = req.body || {};

        if (
            !message ||
            typeof message !== "string" ||
            !message.trim()
        ) {
            return res.status(400).json({
                success: false,
                message: "Please provide a valid message.",
            });
        }

        if (message.length > MAX_MESSAGE_LENGTH) {
            return res.status(400).json({
                success: false,
                message: `Message cannot exceed ${MAX_MESSAGE_LENGTH} characters.`,
            });
        }

        if (!conversationId || typeof conversationId !== "string") {
            return res.status(400).json({
                success: false,
                message: "Please provide a valid conversation ID.",
            });
        }

        // Ownership is always checked against the authenticated user ID.
        const conversation = await getConversationById(
            conversationId,
            req.user.id
        );

        if (!conversation) {
            return res.status(404).json({
                success: false,
                message: "Conversation not found.",
            });
        }

        const userMessage = message.trim();
        const assistantMessageId = randomUUID();

        // Generate AI Response With Previous History
        const result = await generateAIResponse(
            userMessage,
            Array.isArray(conversation.messages) ? conversation.messages : []
        );

        const assistantContent =
            typeof result.reply === "string" ? result.reply : "";
        const noticeDraft =
            result.type === "notice_draft" ? result.noticeDraft || null : null;
        const blocks = Array.isArray(result.blocks) ? result.blocks : [];
        const report = result.report || null;
        const toolSummary = Array.isArray(result.toolSummary)
            ? result.toolSummary
            : [];

        // Save user and assistant messages in one atomic update.
        const saved = await addMessagesToConversation(
            conversationId,
            req.user.id,
            [
                {
                    messageId: randomUUID(),
                    role: "user",
                    content: userMessage,
                    createdAt: new Date(),
                },
                {
                    messageId: assistantMessageId,
                    role: "assistant",
                    content: assistantContent,
                    noticeDraft,
                    blocks,
                    report,
                    toolSummary,
                    publishedNotice: null,
                    createdAt: new Date(),
                },
            ]
        );

        if (!saved) {
            return res.status(404).json({
                success: false,
                message: "Conversation not found.",
            });
        }

        return res.status(200).json({
            success: true,
            message:
                result.type === "notice_draft"
                    ? "Notice draft generated successfully."
                    : "AI response generated successfully.",
            data: {
                type: result.type === "notice_draft" ? "notice_draft" : "text",
                reply: assistantContent,
                noticeDraft,
                blocks,
                report,
                toolSummary,
                messageId: assistantMessageId,
                conversationId,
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
            conversationId,
            messageId,
        } = req.body || {};

        if (
            conversationId !== undefined &&
            (typeof conversationId !== "string" || !conversationId.trim())
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid conversation ID.",
            });
        }

        if (
            messageId !== undefined &&
            (typeof messageId !== "string" || !messageId.trim())
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid message ID.",
            });
        }

        let conversation = null;

        if (conversationId) {
            conversation = await getConversationById(
                conversationId,
                req.user.id
            );

            if (!conversation) {
                return res.status(404).json({
                    success: false,
                    message: "Conversation not found.",
                });
            }

            if (messageId) {
                const existingMessage = (
                    Array.isArray(conversation.messages)
                        ? conversation.messages
                        : []
                ).find((item) => item.messageId === messageId);

                if (existingMessage?.publishedNotice) {
                    return res.status(200).json({
                        success: true,
                        message: "Notice has already been published.",
                        alreadyPublished: true,
                        data: existingMessage.publishedNotice,
                    });
                }
            }
        }

        const notice = await createNoticeRecord({
            title,
            description,
            category,
            priority,
            expiryDate: expiryDate || null,
            status: "PUBLISHED",
        });

        const publishedNotice = {
            noticeId: notice.noticeId,
            title: notice.title,
            description: notice.description,
            category: notice.category,
            priority: notice.priority,
            expiryDate: notice.expiryDate || null,
            status: notice.status || "PUBLISHED",
            createdAt: notice.createdAt || new Date(),
            publishedAt: new Date(),
        };

        let persisted = false;

        if (conversationId && messageId) {
            persisted = await updateMessagePublishedState(
                conversationId,
                req.user.id,
                messageId,
                publishedNotice
            );
        }

        return res.status(201).json({
            success: true,
            message: "Notice published successfully.",
            data: {
                ...publishedNotice,
                conversationId: conversationId || null,
                messageId: messageId || null,
                persisted,
            },
        });
    } catch (error) {
        return res.status(error.statusCode || 500).json({
            success: false,
            message: error.message || "Failed to publish Notice.",
        });
    }
};

// Create New AI Conversation
export const createAIConversationController = async (req, res) => {
    try {
        const conversation = await createConversation(req.user.id);

        return res.status(201).json({
            success: true,
            message: "New conversation created.",
            data: conversation,
        });
    } catch (error) {
        console.error("Create Conversation Error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Failed to create conversation.",
        });
    }
};

// Get All AI Conversations
export const getAIConversationsController = async (req, res) => {
    try {
        const conversations = await getUserConversations(req.user.id);

        return res.status(200).json({
            success: true,
            data: conversations,
        });
    } catch (error) {
        console.error("Get Conversations Error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Failed to load conversations.",
        });
    }
};

// Get Single AI Conversation
export const getAIConversationController = async (req, res) => {
    try {
        const conversation = await getConversationById(
            req.params.id,
            req.user.id
        );

        if (!conversation) {
            return res.status(404).json({
                success: false,
                message: "Conversation not found.",
            });
        }

        return res.status(200).json({
            success: true,
            data: conversation,
        });
    } catch (error) {
        console.error("Get Conversation Error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Failed to load conversation.",
        });
    }
};

// Delete AI Conversation
export const deleteAIConversationController = async (req, res) => {
    try {
        const deleted = await deleteConversation(
            req.params.id,
            req.user.id
        );

        if (!deleted) {
            return res.status(404).json({
                success: false,
                message: "Conversation not found.",
            });
        }

        return res.status(200).json({
            success: true,
            message: "Conversation deleted successfully.",
        });
    } catch (error) {
        console.error("Delete Conversation Error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Failed to delete conversation.",
        });
    }
};
