import { getDB } from "../../config/db.js";

const COLLECTION_NAME = "notifications";
const BATCH_SIZE = 500;

export const NOTIFICATION_TYPES = Object.freeze([
    "NOTICE",
    "ACTIVITY",
    "HOMEWORK",
    "ATTENDANCE",
    "LEAVE",
    "PAYMENT",
    "EXAM",
    "SYSTEM",
]);

const NOTIFICATION_TYPE_SET = new Set(NOTIFICATION_TYPES);

const LIMITS = Object.freeze({
    userId: 128,
    title: 160,
    message: 1000,
    link: 500,
    dedupeKey: 200,
    metadata: 2000,
});

const notificationsCollection = () => getDB().collection(COLLECTION_NAME);

// Indexes are created once during server startup (see api/src/index.js).
// - The compound unique + partial index prevents duplicate notifications for
//   the same user and event key while still allowing notifications without a
//   dedupeKey (and the same event key to fan out to different users).
// - The non-unique dedupeKey index supports looking up the original audience
//   of an event (used for activity cancellation notifications).
export const ensureNotificationIndexes = async () => {
    const collection = notificationsCollection();

    await collection.createIndex(
        { userId: 1, createdAt: -1, _id: -1 },
        { name: "notifications_by_user_created" }
    );

    await collection.createIndex(
        { userId: 1, isRead: 1 },
        { name: "notifications_by_user_read" }
    );

    await collection.createIndex(
        { userId: 1, dedupeKey: 1 },
        {
            unique: true,
            partialFilterExpression: { dedupeKey: { $type: "string" } },
            name: "unique_user_notification_dedupe_key",
        }
    );

    await collection.createIndex(
        { dedupeKey: 1 },
        { name: "notifications_by_dedupe_key" }
    );
};

const sanitizeUserId = (value) => {
    if (typeof value !== "string" || !value.trim()) {
        throw new Error("Notification userId is required.");
    }

    const userId = value.trim();

    if (userId.length > LIMITS.userId) {
        throw new Error("Notification userId is too long.");
    }

    return userId;
};

const sanitizeType = (value) => {
    if (typeof value !== "string") {
        throw new Error("Notification type is required.");
    }

    const type = value.trim().toUpperCase();

    if (!NOTIFICATION_TYPE_SET.has(type)) {
        throw new Error("Invalid notification type.");
    }

    return type;
};

const sanitizeText = (value, { field, maxLength, singleLine = false }) => {
    if (typeof value !== "string") {
        throw new Error(`Notification ${field} is required.`);
    }

    let text = value.trim();

    if (!text) {
        throw new Error(`Notification ${field} is required.`);
    }

    if (singleLine) {
        text = text.replace(/\s+/g, " ");
    } else {
        text = text
            .replace(/\r\n?/g, "\n")
            .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "");
    }

    if (text.length > maxLength) {
        throw new Error(
            `Notification ${field} must be ${maxLength} characters or fewer.`
        );
    }

    return text;
};

const sanitizeLink = (value) => {
    if (value === undefined || value === null || value === "") {
        return "/";
    }

    if (typeof value !== "string") {
        throw new Error("Notification link must be a string.");
    }

    const link = value.trim();

    if (!link || link.length > LIMITS.link) {
        throw new Error("Notification link is invalid.");
    }

    // Only safe internal absolute paths are allowed. Protocol-relative URLs,
    // external origins, backslashes and control characters are rejected.
    if (
        !link.startsWith("/") ||
        link.startsWith("//") ||
        link.includes("\\") ||
        /[\u0000-\u001F\u007F]/.test(link)
    ) {
        throw new Error("Notification link must be a safe internal path.");
    }

    return link;
};

const sanitizeDedupeKey = (value) => {
    if (value === undefined || value === null || value === "") {
        return undefined;
    }

    if (typeof value !== "string") {
        throw new Error("Notification dedupeKey must be a string.");
    }

    const dedupeKey = value.trim();

    if (!dedupeKey || dedupeKey.length > LIMITS.dedupeKey) {
        throw new Error("Notification dedupeKey is invalid.");
    }

    return dedupeKey;
};

const sanitizeMetadata = (value) => {
    if (value === undefined || value === null) {
        return {};
    }

    if (typeof value !== "object" || Array.isArray(value)) {
        throw new Error("Notification metadata must be an object.");
    }

    let serialized;

    try {
        serialized = JSON.stringify(value);
    } catch {
        throw new Error("Notification metadata must be JSON serializable.");
    }

    if (serialized.length > LIMITS.metadata) {
        throw new Error("Notification metadata is too large.");
    }

    const parsed = JSON.parse(serialized);

    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
        throw new Error("Notification metadata must be an object.");
    }

    const blockedKeys = new Set(["__proto__", "constructor", "prototype"]);
    const safeMetadata = {};

    for (const [key, entry] of Object.entries(parsed)) {
        if (!blockedKeys.has(key)) {
            safeMetadata[key] = entry;
        }
    }

    return safeMetadata;
};

export const sanitizeNotificationInput = (input) => {
    if (!input || typeof input !== "object" || Array.isArray(input)) {
        throw new Error("Notification data is required.");
    }

    const userId = sanitizeUserId(input.userId);
    const type = sanitizeType(input.type);
    const title = sanitizeText(input.title, {
        field: "title",
        maxLength: LIMITS.title,
        singleLine: true,
    });
    const message = sanitizeText(input.message, {
        field: "message",
        maxLength: LIMITS.message,
    });
    const link = sanitizeLink(input.link);
    const metadata = sanitizeMetadata(input.metadata);
    const dedupeKey = sanitizeDedupeKey(input.dedupeKey);

    const doc = {
        userId,
        type,
        title,
        message,
        link,
        metadata,
        isRead: false,
        readAt: null,
        createdAt: new Date(),
    };

    if (dedupeKey) {
        doc.dedupeKey = dedupeKey;
    }

    return doc;
};

const isDuplicateKeyError = (error) => {
    if (!error) return false;

    if (error.code === 11000 || error.code === 11001) {
        return true;
    }

    const message = String(error.errmsg || error.message || "");

    return message.includes("E11000") || message.includes("duplicate key");
};

// Create one notification. Duplicate dedupeKey for the same user returns the
// existing notification instead of throwing.
export const createNotification = async (input) => {
    const doc = sanitizeNotificationInput(input);
    const collection = notificationsCollection();

    try {
        const result = await collection.insertOne(doc);

        return { ...doc, _id: result.insertedId };
    } catch (error) {
        if (error?.code === 11000 && doc.dedupeKey) {
            return await collection.findOne({
                userId: doc.userId,
                dedupeKey: doc.dedupeKey,
            });
        }

        throw error;
    }
};

// Best-effort batched insert with per-user event deduplication.
// Duplicate keys and partial batch failures never throw to the caller.
export const createManyNotifications = async (inputs = []) => {
    if (!Array.isArray(inputs) || inputs.length === 0) {
        return { attempted: 0, inserted: 0, duplicates: 0, failed: 0 };
    }

    const collection = notificationsCollection();
    const invalidErrors = [];
    const docs = [];
    const seenEventKeys = new Set();
    let batchDuplicatesSkipped = 0;

    for (const input of inputs) {
        try {
            const doc = sanitizeNotificationInput(input);

            if (doc.dedupeKey) {
                const batchKey = `${doc.userId}\u0000${doc.dedupeKey}`;

                if (seenEventKeys.has(batchKey)) {
                    batchDuplicatesSkipped += 1;
                    continue;
                }

                seenEventKeys.add(batchKey);
            }

            docs.push(doc);
        } catch (error) {
            invalidErrors.push(error.message);
        }
    }

    if (invalidErrors.length > 0) {
        console.error(
            `Skipped ${invalidErrors.length} invalid notification(s):`,
            invalidErrors.slice(0, 5).join("; ")
        );
    }

    let inserted = 0;
    let duplicates = batchDuplicatesSkipped;
    let failed = invalidErrors.length;

    for (let start = 0; start < docs.length; start += BATCH_SIZE) {
        const batch = docs.slice(start, start + BATCH_SIZE);

        try {
            const result = await collection.insertMany(batch, {
                ordered: false,
            });

            inserted += Number(result?.insertedCount ?? batch.length);
        } catch (error) {
            const writeErrors = Array.isArray(error?.writeErrors)
                ? error.writeErrors
                : [];

            if (writeErrors.length > 0) {
                let batchDuplicates = 0;
                const otherErrors = [];

                for (const writeError of writeErrors) {
                    const cause = writeError?.err || writeError;

                    if (isDuplicateKeyError(cause)) {
                        batchDuplicates += 1;
                    } else {
                        otherErrors.push(
                            cause?.errmsg || cause?.message || "Unknown write error"
                        );
                    }
                }

                const rawInserted = Number(
                    error?.result?.insertedCount ?? error?.insertedCount ?? 0
                );
                const batchInserted = Number.isFinite(rawInserted)
                    ? Math.min(Math.max(rawInserted, 0), batch.length)
                    : 0;

                inserted += batchInserted;
                duplicates += batchDuplicates;
                failed += Math.max(
                    0,
                    batch.length - batchInserted - batchDuplicates
                );

                if (otherErrors.length > 0) {
                    console.error(
                        `Notification batch partial failure (${otherErrors.length}):`,
                        otherErrors.slice(0, 3).join("; ")
                    );
                }
            } else if (isDuplicateKeyError(error)) {
                duplicates += batch.length;
            } else {
                failed += batch.length;
                console.error(
                    "Notification batch insert failed:",
                    error?.message || error
                );
            }
        }
    }

    return {
        attempted: inputs.length,
        inserted,
        duplicates,
        failed,
    };
};

export const getNotificationsByUser = async (
    userId,
    { page = 1, limit = 15 } = {}
) => {
    const collection = notificationsCollection();
    const skip = (page - 1) * limit;

    const [notifications, total] = await Promise.all([
        collection
            .find({ userId })
            .sort({ createdAt: -1, _id: -1 })
            .skip(skip)
            .limit(limit)
            .toArray(),
        collection.countDocuments({ userId }),
    ]);

    return {
        notifications,
        pagination: {
            page,
            limit,
            total,
            totalPages: Math.max(1, Math.ceil(total / limit)),
            hasMore: skip + notifications.length < total,
        },
    };
};

export const getUnreadNotificationCount = async (userId) => {
    return await notificationsCollection().countDocuments({
        userId,
        isRead: false,
    });
};

// Marks a notification read only when it belongs to the given user.
// Returns null when the notification does not exist for that user.
export const markNotificationAsRead = async (userId, notificationObjectId) => {
    const collection = notificationsCollection();

    const updateResult = await collection.findOneAndUpdate(
        {
            _id: notificationObjectId,
            userId,
            isRead: false,
        },
        {
            $set: {
                isRead: true,
                readAt: new Date(),
            },
        },
        { returnDocument: "after" }
    );

    const updated = updateResult?.value || updateResult;

    if (updated) {
        return updated;
    }

    // Already read (or not owned / missing). The userId filter ensures no
    // information about another user's notification is ever returned.
    return await collection.findOne({
        _id: notificationObjectId,
        userId,
    });
};

export const markAllNotificationsAsRead = async (userId) => {
    const result = await notificationsCollection().updateMany(
        { userId, isRead: false },
        {
            $set: {
                isRead: true,
                readAt: new Date(),
            },
        }
    );

    return Number(result?.modifiedCount || 0);
};

// Deletes a notification only when it belongs to the given user.
export const deleteNotification = async (userId, notificationObjectId) => {
    const result = await notificationsCollection().deleteOne({
        _id: notificationObjectId,
        userId,
    });

    return Number(result?.deletedCount || 0) > 0;
};

// Returns the users who received an event with the given dedupeKey. Used to
// resolve the original published audience for activity cancellation.
export const getNotificationUserIdsByDedupeKey = async (dedupeKey) => {
    if (typeof dedupeKey !== "string" || !dedupeKey.trim()) {
        return [];
    }

    const rows = await notificationsCollection()
        .find(
            { dedupeKey: dedupeKey.trim() },
            { projection: { _id: 0, userId: 1 } }
        )
        .toArray();

    return [
        ...new Set(
            rows
                .map((row) => row.userId)
                .filter((value) => typeof value === "string" && value.trim())
        ),
    ];
};
