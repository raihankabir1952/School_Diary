
import { db } from "../../config/db.js";

const noticesCollection = db.collection("notices");
const countersCollection = db.collection("counters");

// Indexes
const indexDefinitions = [
    [
        noticesCollection,
        { noticeId: 1 },
        { unique: true, name: "unique_notice_id" },
    ],
    [
        noticesCollection,
        { status: 1, expiryDate: 1, createdAt: -1 },
        { name: "published_notices" },
    ],
    [
        noticesCollection,
        { category: 1 },
        { name: "notice_by_category" },
    ],
];

for (const [collection, keys, options] of indexDefinitions) {
    collection.createIndex(keys, options).catch((error) => {
        console.error("Notice index creation failed:", error.message);
    });
}

// Generate sequential notice ID
export const generateNoticeId = async () => {
    const result = await countersCollection.findOneAndUpdate(
        { _id: "notice" },
        { $inc: { sequence: 1 } },
        { upsert: true, returnDocument: "after" }
    );

    const counter = result.value || result;
    const serial = String(counter.sequence).padStart(3, "0");

    return `NOT-${serial}`;
};

// Create notice
export const createNotice = async (doc) => {
    const result = await noticesCollection.insertOne(doc);

    return await noticesCollection.findOne({
        _id: result.insertedId,
    });
};

// Get notice by ID
export const getNoticeById = async (noticeId) =>
    await noticesCollection.findOne({ noticeId });

// Get notices
export const getNotices = async (filters = {}) =>
    await noticesCollection
        .find(filters)
        .sort({ createdAt: -1 })
        .toArray();

// Update notice
export const updateNotice = async (noticeId, updateData) => {
    await noticesCollection.updateOne(
        { noticeId },
        {
            $set: {
                ...updateData,
                updatedAt: new Date(),
            },
        }
    );

    return await getNoticeById(noticeId);
};

// Delete notice
export const deleteNotice = async (noticeId) =>
    await noticesCollection.deleteOne({ noticeId });

// AI Assistant read-only helper: compact notice search.
export const searchNoticesForAI = async (query, limit = 8) => {
    const cleanQuery = String(query || "").trim();

    if (!cleanQuery) return [];

    const escaped = cleanQuery.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = { $regex: escaped, $options: "i" };

    return await noticesCollection
        .find(
            {
                $or: [{ title: regex }, { description: regex }],
            },
            {
                projection: {
                    _id: 0,
                    noticeId: 1,
                    title: 1,
                    category: 1,
                    priority: 1,
                    status: 1,
                    expiryDate: 1,
                    createdAt: 1,
                },
            }
        )
        .sort({ createdAt: -1 })
        .limit(limit)
        .toArray();
};
