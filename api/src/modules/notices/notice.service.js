
import {
    createNotice,
    generateNoticeId,
    getNoticeById,
    getNotices,
    updateNotice,
    deleteNotice,
} from "./notice.model.js";
import { notifyNoticePublished } from "../notifications/notification.events.js";

const CATEGORIES = [
    "GENERAL",
    "ACADEMIC",
    "EXAM",
    "EVENT",
];

const PRIORITIES = [
    "NORMAL",
    "IMPORTANT",
];

const STATUSES = [
    "DRAFT",
    "PUBLISHED",
];

const throwError = (message, statusCode = 400) => {
    const error = new Error(message);
    error.statusCode = statusCode;
    throw error;
};

// Validate notice data
const validateNoticeData = (data) => {
    const {
        title,
        description,
        category,
        priority,
        status,
        expiryDate,
    } = data;

    if (!title?.trim()) {
        throwError("Notice title is required.");
    }

    if (!description?.trim()) {
        throwError("Notice description is required.");
    }

    if (!CATEGORIES.includes(category)) {
        throwError("Invalid notice category.");
    }

    if (!PRIORITIES.includes(priority)) {
        throwError("Invalid notice priority.");
    }

    if (status && !STATUSES.includes(status)) {
        throwError("Invalid notice status.");
    }

    let formattedExpiryDate = null;

    if (expiryDate) {
        formattedExpiryDate = new Date(expiryDate);

        if (Number.isNaN(formattedExpiryDate.getTime())) {
            throwError("Invalid expiry date.");
        }

        // Date-only input expires at the end of that date (UTC).
        if (/^\d{4}-\d{2}-\d{2}$/.test(expiryDate)) {
            formattedExpiryDate.setUTCHours(23, 59, 59, 999);
        }

        if (formattedExpiryDate <= new Date()) {
            throwError("Expiry date must be in the future.");
        }
    }

    return {
        title: title.trim(),
        description: description.trim(),
        category,
        priority,
        expiryDate: formattedExpiryDate,
    };
};

// Search and category filters
const buildNoticeFilters = (filters = {}) => {
    const query = {};

    if (filters.category) {
        if (!CATEGORIES.includes(filters.category)) {
            throwError("Invalid notice category.");
        }

        query.category = filters.category;
    }

    if (filters.search?.trim()) {
        const searchText = filters.search.trim().replace(
            /[.*+?^${}()|[\]\\]/g,
            "\\$&"
        );

        query.$or = [
            { title: { $regex: searchText, $options: "i" } },
            { description: { $regex: searchText, $options: "i" } },
        ];
    }

    return query;
};

// Check if notice is currently visible
const isNoticeActive = (notice) => {
    return (
        notice.status === "PUBLISHED" &&
        (!notice.expiryDate || notice.expiryDate > new Date())
    );
};

// Create notice
export const createNoticeRecord = async (data) => {
    const noticeData = validateNoticeData({
        ...data,
        status: data.status || "DRAFT",
        priority: data.priority || "NORMAL",
    });

    const newNotice = {
        noticeId: await generateNoticeId(),
        ...noticeData,
        status: data.status || "DRAFT",
        createdAt: new Date(),
        updatedAt: new Date(),
    };

    const createdNotice = await createNotice(newNotice);

    if (createdNotice?.status === "PUBLISHED") {
        await notifyNoticePublished(createdNotice);
    }

    return createdNotice;
};

// Get all notices for admin
export const getAllNotices = async (filters = {}) => {
    const query = buildNoticeFilters(filters);

    if (filters.status) {
        if (!STATUSES.includes(filters.status)) {
            throwError("Invalid notice status.");
        }

        query.status = filters.status;
    }

    return await getNotices(query);
};

// Get published notices for public
export const getPublishedNotices = async (filters = {}) => {
    const query = buildNoticeFilters(filters);
    const now = new Date();

    query.status = "PUBLISHED";
    query.$and = [
        {
            $or: [
                { expiryDate: null },
                { expiryDate: { $exists: false } },
                { expiryDate: { $gt: now } },
            ],
        },
    ];

    return await getNotices(query);
};

// Get notice details for admin
export const getNoticeDetails = async (noticeId) => {
    const notice = await getNoticeById(noticeId);

    if (!notice) {
        throwError("Notice not found.", 404);
    }

    return notice;
};

// Get published notice details for public
export const getPublishedNoticeDetails = async (noticeId) => {
    const notice = await getNoticeById(noticeId);

    if (!notice || !isNoticeActive(notice)) {
        throwError("Notice not found.", 404);
    }

    return notice;
};

// Update notice
export const updateNoticeRecord = async (noticeId, data) => {
    const existingNotice = await getNoticeById(noticeId);

    if (!existingNotice) {
        throwError("Notice not found.", 404);
    }

    const updatedData = {
        title: data.title ?? existingNotice.title,
        description: data.description ?? existingNotice.description,
        category: data.category ?? existingNotice.category,
        priority: data.priority ?? existingNotice.priority,
        status: data.status ?? existingNotice.status,
        expiryDate:
            data.expiryDate !== undefined
                ? data.expiryDate
                : existingNotice.expiryDate,
    };

    const noticeData = validateNoticeData(updatedData);
    const updatedNotice = await updateNotice(noticeId, noticeData);

    if (
        existingNotice.status !== "PUBLISHED" &&
        updatedNotice?.status === "PUBLISHED"
    ) {
        await notifyNoticePublished(updatedNotice);
    }

    return updatedNotice;
};

// Delete notice
export const deleteNoticeRecord = async (noticeId) => {
    const existingNotice = await getNoticeById(noticeId);

    if (!existingNotice) {
        throwError("Notice not found.", 404);
    }

    return await deleteNotice(noticeId);
};
