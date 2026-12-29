import {
    deleteNotificationForUser,
    getUnreadCountForUser,
    listNotificationsForUser,
    markAllNotificationsReadForUser,
    markNotificationReadForUser,
} from "./notification.service.js";

const sendError = (res, error, fallbackMessage) => {
    const statusCode = Number.isInteger(error?.statusCode)
        ? error.statusCode
        : 500;

    if (statusCode >= 500) {
        console.error(`${fallbackMessage}:`, error?.message || error);
    }

    return res.status(statusCode).json({
        success: false,
        message:
            statusCode >= 500
                ? fallbackMessage
                : error?.message || fallbackMessage,
    });
};

// GET /api/notifications
export const getNotificationsController = async (req, res) => {
    try {
        const data = await listNotificationsForUser(req.user?.id, req.query);

        return res.status(200).json({
            success: true,
            message: "Notifications retrieved successfully.",
            data,
        });
    } catch (error) {
        return sendError(res, error, "Failed to retrieve notifications.");
    }
};

// GET /api/notifications/unread-count
export const getUnreadNotificationCountController = async (req, res) => {
    try {
        const unreadCount = await getUnreadCountForUser(req.user?.id);

        return res.status(200).json({
            success: true,
            message: "Unread notification count retrieved successfully.",
            data: { unreadCount },
        });
    } catch (error) {
        return sendError(
            res,
            error,
            "Failed to retrieve unread notification count."
        );
    }
};

// PATCH /api/notifications/:id/read
export const markNotificationReadController = async (req, res) => {
    try {
        const data = await markNotificationReadForUser(
            req.user?.id,
            req.params?.id
        );

        return res.status(200).json({
            success: true,
            message: "Notification marked as read.",
            data,
        });
    } catch (error) {
        return sendError(res, error, "Failed to mark notification as read.");
    }
};

// PATCH /api/notifications/read-all
export const markAllNotificationsReadController = async (req, res) => {
    try {
        const data = await markAllNotificationsReadForUser(req.user?.id);

        return res.status(200).json({
            success: true,
            message: "All notifications marked as read.",
            data,
        });
    } catch (error) {
        return sendError(
            res,
            error,
            "Failed to mark all notifications as read."
        );
    }
};

// DELETE /api/notifications/:id
export const deleteNotificationController = async (req, res) => {
    try {
        const data = await deleteNotificationForUser(
            req.user?.id,
            req.params?.id
        );

        return res.status(200).json({
            success: true,
            message: "Notification deleted successfully.",
            data,
        });
    } catch (error) {
        return sendError(res, error, "Failed to delete notification.");
    }
};
