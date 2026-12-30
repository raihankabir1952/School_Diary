"use client";

import Link from "next/link";
import {
  Award,
  BookOpen,
  CalendarClock,
  CalendarDays,
  Check,
  ClipboardCheck,
  CreditCard,
  Info,
  Loader2,
  Megaphone,
  Trash2,
} from "lucide-react";

const TYPE_CONFIG = {
  NOTICE: {
    label: "Notice",
    Icon: Megaphone,
    iconClassName: "bg-indigo-100 text-[#3730A3]",
  },
  ACTIVITY: {
    label: "Activity",
    Icon: CalendarDays,
    iconClassName: "bg-violet-100 text-violet-700",
  },
  HOMEWORK: {
    label: "Homework",
    Icon: BookOpen,
    iconClassName: "bg-sky-100 text-sky-700",
  },
  ATTENDANCE: {
    label: "Attendance",
    Icon: ClipboardCheck,
    iconClassName: "bg-emerald-100 text-emerald-700",
  },
  LEAVE: {
    label: "Leave",
    Icon: CalendarClock,
    iconClassName: "bg-amber-100 text-amber-700",
  },
  PAYMENT: {
    label: "Payment",
    Icon: CreditCard,
    iconClassName: "bg-teal-100 text-teal-700",
  },
  EXAM: {
    label: "Exam",
    Icon: Award,
    iconClassName: "bg-rose-100 text-rose-700",
  },
  SYSTEM: {
    label: "System",
    Icon: Info,
    iconClassName: "bg-slate-100 text-slate-600",
  },
};

const DEFAULT_TYPE_CONFIG = TYPE_CONFIG.SYSTEM;

const getSafeInternalLink = (link) => {
  if (typeof link !== "string") return "/";

  const trimmed = link.trim();

  if (
    !trimmed.startsWith("/") ||
    trimmed.startsWith("//") ||
    trimmed.includes("\\") ||
    /[\u0000-\u001F\u007F]/.test(trimmed)
  ) {
    return "/";
  }

  return trimmed;
};

const formatDateTime = (value) => {
  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "";

  return date.toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
};

const NotificationItem = ({
  notification,
  onLinkClick,
  onMarkRead,
  onDelete,
  isMarkingRead = false,
  isDeleting = false,
  actionsDisabled = false,
}) => {
  const typeKey = String(notification?.type || "SYSTEM").toUpperCase();
  const config = TYPE_CONFIG[typeKey] || DEFAULT_TYPE_CONFIG;
  const { Icon } = config;

  const title = notification?.title || "Notification";
  const message = notification?.message || "";
  const isUnread = !notification?.isRead;
  const href = getSafeInternalLink(notification?.link);
  const formattedDate = formatDateTime(notification?.createdAt);
  const actionsBusy = isMarkingRead || isDeleting;

  return (
    <li
      className={`group relative flex gap-2 px-3 py-3 transition-colors sm:gap-3 sm:px-4 ${
        isUnread
          ? "bg-indigo-50/60 hover:bg-indigo-50"
          : "bg-white hover:bg-[#FBFAFF]"
      }`}
    >
      <Link
        href={href}
        onClick={() => onLinkClick(notification)}
        aria-label={`Open notification: ${title}${
          isUnread ? " (unread)" : ""
        }`}
        className="flex min-w-0 flex-1 gap-3 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300"
      >
        <span
          className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${config.iconClassName}`}
          aria-hidden="true"
        >
          <Icon size={18} />
        </span>

        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span
              className={`break-words text-sm leading-5 ${
                isUnread
                  ? "font-bold text-[#1F2937]"
                  : "font-semibold text-gray-700"
              }`}
            >
              {title}
            </span>

            {isUnread && (
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-indigo-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#3730A3]">
                <span
                  className="h-1.5 w-1.5 rounded-full bg-[#3730A3]"
                  aria-hidden="true"
                />
                Unread
              </span>
            )}
          </span>

          {message && (
            <span
              className="mt-1 line-clamp-3 block whitespace-pre-line break-words text-xs leading-5 text-gray-600"
              title={message}
            >
              {message}
            </span>
          )}

          <span className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-gray-400">
            <span>{config.label}</span>
            {formattedDate && (
              <>
                <span aria-hidden="true">•</span>
                <time dateTime={notification?.createdAt || undefined}>
                  {formattedDate}
                </time>
              </>
            )}
          </span>
        </span>
      </Link>

      <div className="flex shrink-0 flex-col items-center gap-1 self-start">
        {isUnread && (
          <button
            type="button"
            onClick={(event) => {
              event.preventDefault();
              event.stopPropagation();
              onMarkRead(notification);
            }}
            disabled={actionsBusy || actionsDisabled}
            aria-label={`Mark "${title}" as read`}
            title="Mark as read"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-gray-400 transition hover:bg-indigo-100 hover:text-[#3730A3] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isMarkingRead ? (
              <Loader2 size={15} className="animate-spin" aria-hidden="true" />
            ) : (
              <Check size={16} aria-hidden="true" />
            )}
          </button>
        )}

        <button
          type="button"
          onClick={(event) => {
            event.preventDefault();
            event.stopPropagation();
            onDelete(notification);
          }}
          disabled={actionsBusy || actionsDisabled}
          aria-label={`Delete "${title}"`}
          title="Delete notification"
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-gray-400 transition hover:bg-rose-50 hover:text-rose-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-200 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isDeleting ? (
            <Loader2 size={15} className="animate-spin" aria-hidden="true" />
          ) : (
            <Trash2 size={15} aria-hidden="true" />
          )}
        </button>
      </div>
    </li>
  );
};

export default NotificationItem;
