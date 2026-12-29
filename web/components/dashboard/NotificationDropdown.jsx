"use client";

import { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  CheckCheck,
  ChevronDown,
  Inbox,
  Loader2,
  RefreshCw,
  X,
} from "lucide-react";
import { toast } from "sonner";

import {
  deleteNotification,
  fetchNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from "@/lib/notification-api";
import NotificationItem from "./NotificationItem";
import NotificationsSkeleton from "./NotificationsSkeleton";

const PAGE_SIZE = 10;

const NotificationDropdown = ({
  id,
  className = "",
  unreadCount = 0,
  setUnreadCount,
  onClose,
}) => {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState("");
  const [retryToken, setRetryToken] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [markingAll, setMarkingAll] = useState(false);
  const [pendingReadIds, setPendingReadIds] = useState({});
  const [pendingDeleteIds, setPendingDeleteIds] = useState({});

  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;
    };
  }, []);

  // Load the first page whenever the dropdown mounts or the user retries.
  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    const loadFirstPage = async () => {
      try {
        const data = await fetchNotifications({
          page: 1,
          limit: PAGE_SIZE,
          signal: controller.signal,
        });

        if (!active) return;

        setNotifications(data.notifications);
        setHasMore(Boolean(data.pagination?.hasMore));
        setError("");
      } catch (loadError) {
        if (!active || loadError?.name === "AbortError") return;

        setError(loadError?.message || "Failed to load notifications.");
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    loadFirstPage();

    return () => {
      active = false;
      controller.abort();
    };
  }, [retryToken]);

  const updateSharedUnreadCount = (valueOrUpdater) => {
    if (typeof setUnreadCount === "function") {
      setUnreadCount(valueOrUpdater);
    }
  };

  const handleRetry = () => {
    setError("");
    setLoading(true);
    setRetryToken((value) => value + 1);
  };

  const handleMarkRead = async (notification, { fromLink = false } = {}) => {
    if (!notification?.id || notification.isRead) return;
    if (pendingReadIds[notification.id]) return;

    const notificationId = notification.id;
    const previousReadAt = notification.readAt ?? null;

    setPendingReadIds((previous) => ({
      ...previous,
      [notificationId]: true,
    }));
    setNotifications((previous) =>
      previous.map((item) =>
        item.id === notificationId
          ? { ...item, isRead: true, readAt: item.readAt || new Date().toISOString() }
          : item
      )
    );
    updateSharedUnreadCount((count) => Math.max(0, Number(count || 0) - 1));

    try {
      const updated = await markNotificationRead(notificationId);

      if (mountedRef.current && updated) {
        setNotifications((previous) =>
          previous.map((item) =>
            item.id === notificationId
              ? {
                  ...item,
                  ...updated,
                  isRead: true,
                  readAt: updated.readAt || item.readAt,
                }
              : item
          )
        );

        if (!fromLink) {
          toast.success("Notification marked as read.");
        }
      }
    } catch (markError) {
      if (mountedRef.current) {
        setNotifications((previous) =>
          previous.map((item) =>
            item.id === notificationId
              ? { ...item, isRead: false, readAt: previousReadAt }
              : item
          )
        );
      }

      updateSharedUnreadCount((count) => Number(count || 0) + 1);
      toast.error(
        markError?.message || "Failed to mark notification as read."
      );
    } finally {
      if (mountedRef.current) {
        setPendingReadIds((previous) => {
          const next = { ...previous };
          delete next[notificationId];
          return next;
        });
      }
    }
  };

  const handleMarkAllRead = async () => {
    if (markingAll || Number(unreadCount) <= 0) return;

    const previousUnreadCount = Number(unreadCount) || 0;
    const unreadIds = new Set(
      notifications.filter((item) => !item.isRead).map((item) => item.id)
    );
    const previousReadAtById = new Map(
      notifications
        .filter((item) => !item.isRead)
        .map((item) => [item.id, item.readAt ?? null])
    );
    const nowIso = new Date().toISOString();

    setMarkingAll(true);
    setNotifications((previous) =>
      previous.map((item) =>
        item.isRead
          ? item
          : { ...item, isRead: true, readAt: item.readAt || nowIso }
      )
    );
    updateSharedUnreadCount(0);

    try {
      await markAllNotificationsRead();

      if (mountedRef.current) {
        setNotifications((previous) =>
          previous.map((item) =>
            item.isRead
              ? item
              : { ...item, isRead: true, readAt: item.readAt || nowIso }
          )
        );
        toast.success("All notifications marked as read.");
      }
    } catch (markAllError) {
      if (mountedRef.current) {
        setNotifications((previous) =>
          previous.map((item) =>
            unreadIds.has(item.id)
              ? {
                  ...item,
                  isRead: false,
                  readAt: previousReadAtById.get(item.id) ?? null,
                }
              : item
          )
        );
      }

      updateSharedUnreadCount(previousUnreadCount);
      toast.error(
        markAllError?.message || "Failed to mark all notifications as read."
      );
    } finally {
      if (mountedRef.current) {
        setMarkingAll(false);
      }
    }
  };

  const handleDelete = async (notification) => {
    if (!notification?.id || pendingDeleteIds[notification.id]) return;

    const notificationId = notification.id;
    const originalIndex = notifications.findIndex(
      (item) => item.id === notificationId
    );
    const wasUnread = !notification.isRead;

    setPendingDeleteIds((previous) => ({
      ...previous,
      [notificationId]: true,
    }));
    setNotifications((previous) =>
      previous.filter((item) => item.id !== notificationId)
    );

    if (wasUnread) {
      updateSharedUnreadCount((count) =>
        Math.max(0, Number(count || 0) - 1)
      );
    }

    try {
      await deleteNotification(notificationId);

      if (mountedRef.current) {
        toast.success("Notification deleted.");
      }
    } catch (deleteError) {
      if (mountedRef.current) {
        setNotifications((previous) => {
          if (previous.some((item) => item.id === notificationId)) {
            return previous;
          }

          const next = [...previous];
          const insertAt =
            originalIndex < 0
              ? next.length
              : Math.min(originalIndex, next.length);
          next.splice(insertAt, 0, notification);
          return next;
        });
      }

      if (wasUnread) {
        updateSharedUnreadCount((count) => Number(count || 0) + 1);
      }

      toast.error(deleteError?.message || "Failed to delete notification.");
    } finally {
      if (mountedRef.current) {
        setPendingDeleteIds((previous) => {
          const next = { ...previous };
          delete next[notificationId];
          return next;
        });
      }
    }
  };

  const handleLoadMore = async () => {
    if (loadingMore || !hasMore) return;

    setLoadingMore(true);

    try {
      const nextPage = Math.floor(notifications.length / PAGE_SIZE) + 1;
      const data = await fetchNotifications({
        page: nextPage,
        limit: PAGE_SIZE,
      });

      if (!mountedRef.current) return;

      setNotifications((previous) => {
        const existingIds = new Set(previous.map((item) => item.id));
        const fresh = data.notifications.filter(
          (item) => !existingIds.has(item.id)
        );
        return [...previous, ...fresh];
      });
      setHasMore(Boolean(data.pagination?.hasMore));
    } catch (loadMoreError) {
      toast.error(
        loadMoreError?.message || "Failed to load more notifications."
      );
    } finally {
      if (mountedRef.current) {
        setLoadingMore(false);
      }
    }
  };

  const handleLinkClick = (notification) => {
    if (notification && !notification.isRead) {
      handleMarkRead(notification, { fromLink: true });
    }

    if (typeof onClose === "function") {
      onClose();
    }
  };

  const hasPendingItemAction =
    Object.keys(pendingReadIds).length > 0 ||
    Object.keys(pendingDeleteIds).length > 0;

  return (
    <div
      id={id}
      role="dialog"
      aria-label="Notifications"
      className={`flex flex-col overflow-hidden rounded-2xl border border-indigo-100 bg-white shadow-2xl shadow-indigo-200/40 ${className}`}
    >
      <div className="flex shrink-0 items-center justify-between gap-2 border-b border-indigo-100 bg-gradient-to-r from-indigo-50/80 to-white px-4 py-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-bold text-[#1F2937]">Notifications</h2>

            {Number(unreadCount) > 0 && (
              <span className="rounded-full bg-[#3730A3] px-2 py-0.5 text-[10px] font-bold leading-none text-white">
                {Number(unreadCount) > 99 ? "99+" : unreadCount}
              </span>
            )}
          </div>

          <p className="mt-1 truncate text-[11px] text-gray-500">
            {Number(unreadCount) > 0
              ? `${unreadCount} unread notification${
                  Number(unreadCount) === 1 ? "" : "s"
                }`
              : "You're all caught up"}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={handleMarkAllRead}
            disabled={
              Number(unreadCount) <= 0 ||
              loading ||
              markingAll ||
              hasPendingItemAction
            }
            aria-label="Mark all notifications as read"
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-2 py-1.5 text-xs font-semibold text-[#3730A3] transition hover:bg-indigo-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {markingAll ? (
              <Loader2 size={14} className="animate-spin" aria-hidden="true" />
            ) : (
              <CheckCheck size={14} aria-hidden="true" />
            )}
            <span className="hidden sm:inline">Mark all read</span>
            <span className="sm:hidden">Mark all</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close notifications"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-gray-500 transition hover:bg-indigo-100 hover:text-[#3730A3] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        {loading ? (
          <NotificationsSkeleton />
        ) : error ? (
          <div className="flex flex-col items-center justify-center px-6 py-10 text-center">
            <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-rose-50 text-rose-500">
              <AlertCircle size={22} aria-hidden="true" />
            </div>

            <p className="text-sm font-semibold text-gray-800">
              Could not load notifications
            </p>
            <p className="mt-1 text-xs text-gray-500">{error}</p>

            <button
              type="button"
              onClick={handleRetry}
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#3730A3] px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-[#312E81] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300 focus-visible:ring-offset-2"
            >
              <RefreshCw size={14} aria-hidden="true" />
              Retry
            </button>
          </div>
        ) : notifications.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-indigo-50 text-[#3730A3]">
              <Inbox size={24} aria-hidden="true" />
            </div>

            <p className="text-sm font-semibold text-gray-800">
              No notifications yet
            </p>
            <p className="mt-1 max-w-[240px] text-xs leading-5 text-gray-500">
              Important updates about notices, homework, attendance, payments
              and results will appear here.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-indigo-50">
            {notifications.map((notification) => (
              <NotificationItem
                key={notification.id}
                notification={notification}
                onLinkClick={handleLinkClick}
                onMarkRead={(item) => handleMarkRead(item)}
                onDelete={handleDelete}
                isMarkingRead={Boolean(pendingReadIds[notification.id])}
                isDeleting={Boolean(pendingDeleteIds[notification.id])}
                actionsDisabled={markingAll}
              />
            ))}
          </ul>
        )}
      </div>

      {!loading && !error && notifications.length > 0 && (
        <div className="shrink-0 border-t border-indigo-100 bg-indigo-50/30 px-3 py-2">
          {hasMore ? (
            <button
              type="button"
              onClick={handleLoadMore}
              disabled={loadingMore || markingAll}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-[#3730A3] transition hover:bg-indigo-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loadingMore ? (
                <>
                  <Loader2
                    size={14}
                    className="animate-spin"
                    aria-hidden="true"
                  />
                  Loading...
                </>
              ) : (
                <>
                  <ChevronDown size={15} aria-hidden="true" />
                  Load more
                </>
              )}
            </button>
          ) : (
            <p className="text-center text-[11px] text-gray-400">
              You&apos;re all caught up
            </p>
          )}
        </div>
      )}
    </div>
  );
};

export default NotificationDropdown;
