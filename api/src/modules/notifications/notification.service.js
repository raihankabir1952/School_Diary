import { ObjectId } from "mongodb";

import {
    deleteNotification,
    getNotificationsByUser,
    getUnreadNotificationCount,
    markAllNotificationsAsRead,
    markNotificationAsRead,
} from "./notification.model.js";

const DEFAULT_PAGE_LIMIT = 15;
const MAX_PAGE_LIMIT = 50;

const fail = (message, statusCode = 400) => {
    const error = new Error(message);
    error.statusCode = statusCode;
    return error;
};

const requireUserId = (userId) => {
    if (typeof userId !== "string" || !userId.trim()) {
        throw fail("Unauthorized. Please login first.", 401);
    }

    return userId.trim();
};

const parsePagination = (query = {}) => {
    const rawPage = query?.page;
    const rawLimit = query?.limit;

    if (Array.isArray(rawPage) || Array.isArray(rawLimit)) {
        throw fail("Invalid pagination parameters.", 400);
    }

    const page =
        rawPage === undefined || rawPage === "" ? 1 : Number(rawPage);
    const limit =
        rawLimit === undefined || rawLimit === ""
            ? DEFAULT_PAGE_LIMIT
            : Number(rawLimit);

    if (
        !Number.isInteger(page) ||
        page < 1 ||
        !Number.isInteger(limit) ||
        limit < 1 ||
        limit > MAX_PAGE_LIMIT
    ) {
        throw fail("Invalid pagination parameters.", 400);
    }

    return { page, limit };
};

const parseNotificationObjectId = (value) => {
    if (typeof value !== "string" || !/^[0-9a-fA-F]{24}$/.test(value.trim())) {
        throw fail("Invalid notification ID.", 400);
    }

    return new ObjectId(value.trim());
};

const serializeNotification = (doc) => {
    if (!doc) {
        return null;
    }

    return {
        id: doc._id ? doc._id.toString() : "",
        type: doc.type,
        title: doc.title,
        message: doc.message,
        link: doc.link,
        metadata: doc.metadata || {},
        isRead: Boolean(doc.isRead),
        readAt: doc.readAt || null,
        createdAt: doc.createdAt || null,
    };
};

export const listNotificationsForUser = async (userId, query = {}) => {
    const cleanUserId = requireUserId(userId);
    const { page, limit } = parsePagination(query);
    const result = await getNotificationsByUser(cleanUserId, { page, limit });

    return {
        notifications: result.notifications.map(serializeNotification),
        pagination: result.pagination,
    };
};

export const getUnreadCountForUser = async (userId) => {
    const cleanUserId = requireUserId(userId);

    return await getUnreadNotificationCount(cleanUserId);
};

export const markNotificationReadForUser = async (
    userId,
    notificationId
) => {
    const cleanUserId = requireUserId(userId);
    const objectId = parseNotificationObjectId(notificationId);
    const updated = await markNotificationAsRead(cleanUserId, objectId);

    if (!updated) {
        throw fail("Notification not found.", 404);
    }

    return serializeNotification(updated);
};

export const markAllNotificationsReadForUser = async (userId) => {
    const cleanUserId = requireUserId(userId);
    const updatedCount = await markAllNotificationsAsRead(cleanUserId);

    return { updatedCount };
};

export const deleteNotificationForUser = async (userId, notificationId) => {
    const cleanUserId = requireUserId(userId);
    const objectId = parseNotificationObjectId(notificationId);
    const deleted = await deleteNotification(cleanUserId, objectId);

    if (!deleted) {
        throw fail("Notification not found.", 404);
    }

    return { id: notificationId.trim() };
};
