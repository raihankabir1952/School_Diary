
import { ObjectId } from "mongodb";
import { db } from "../../config/db.js";

const conversationsCollection = db.collection("aiConversations");

// Create indexes
export const createAIConversationIndexes = async () => {
    await conversationsCollection.createIndex({
        userId: 1,
        updatedAt: -1,
    });
};

// Create new conversation
export const createConversation = async (userId) => {
    const now = new Date();

    const conversation = {
        userId,
        title: "New Chat",
        messages: [],
        createdAt: now,
        updatedAt: now,
    };

    const result = await conversationsCollection.insertOne(conversation);

    return {
        ...conversation,
        _id: result.insertedId,
    };
};

// Get user's conversations
export const getUserConversations = async (userId) => {
    return conversationsCollection
        .find(
            { userId },
            {
                projection: {
                    messages: 0,
                },
            }
        )
        .sort({ updatedAt: -1 })
        .toArray();
};

// Get one conversation
export const getConversationById = async (conversationId, userId) => {
    if (!ObjectId.isValid(conversationId)) return null;

    return conversationsCollection.findOne({
        _id: new ObjectId(conversationId),
        userId,
    });
};

// Add messages to conversation
export const addMessagesToConversation = async (
    conversationId,
    userId,
    messages
) => {
    if (!ObjectId.isValid(conversationId)) return null;

    const conversation = await getConversationById(conversationId, userId);

    if (!conversation) return null;

    const now = new Date();

    const updateData = {
        $push: {
            messages: {
                $each: messages,
            },
        },
        $set: {
            updatedAt: now,
        },
    };

    if (conversation.messages.length === 0 && messages[0]?.role === "user") {
        updateData.$set.title = messages[0].content.slice(0, 50);
    }

    await conversationsCollection.updateOne(
        {
            _id: new ObjectId(conversationId),
            userId,
        },
        updateData
    );

    return true;
};

// Persist the published notice state on an exact assistant message.
// Returns false when the message is missing, legacy (no messageId), or
// already has a published notice recorded.
export const updateMessagePublishedState = async (
    conversationId,
    userId,
    messageId,
    publishedNotice
) => {
    if (!ObjectId.isValid(conversationId) || !messageId) return false;

    const result = await conversationsCollection.updateOne(
        {
            _id: new ObjectId(conversationId),
            userId,
            messages: {
                $elemMatch: {
                    messageId,
                    $or: [
                        { publishedNotice: { $exists: false } },
                        { publishedNotice: null },
                    ],
                },
            },
        },
        {
            $set: {
                "messages.$.publishedNotice": publishedNotice,
                updatedAt: new Date(),
            },
        }
    );

    return result.modifiedCount > 0;
};

// Delete conversation
export const deleteConversation = async (conversationId, userId) => {
    if (!ObjectId.isValid(conversationId)) return false;

    const result = await conversationsCollection.deleteOne({
        _id: new ObjectId(conversationId),
        userId,
    });

    return result.deletedCount > 0;
};
