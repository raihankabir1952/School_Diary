"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useParams } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";
import {
    AlertCircle,
    ArrowLeft,
    CalendarDays,
    FileText,
    Hash,
    Megaphone,
    Paperclip,
    RefreshCw,
    SearchX,
    Tag,
} from "lucide-react";

const API_URL =
  typeof window === "undefined" ? process.env.NEXT_PUBLIC_API_URL : "";

const NOTICE_ID_PATTERN = /^NOT-\d+$/i;

const categoryStyles = {
    GENERAL: "bg-slate-100 text-slate-700",
    ACADEMIC: "bg-indigo-100 text-[#3730A3]",
    EXAM: "bg-amber-100 text-amber-700",
    EVENT: "bg-purple-100 text-purple-700",
};

const categoryLabels = {
    GENERAL: "General",
    ACADEMIC: "Academic",
    EXAM: "Exam",
    EVENT: "Event",
};

const formatDate = (date) => {
    if (!date) return "Date unavailable";

    const parsed = new Date(date);

    if (Number.isNaN(parsed.getTime())) return "Date unavailable";

    return parsed.toLocaleDateString("en-GB", {
        day: "numeric",
        month: "long",
        year: "numeric",
    });
};

const getSafeAssetUrl = (value) => {
    if (typeof value !== "string") return "";

    const url = value.trim();

    if (
        !url ||
        url.startsWith("//") ||
        url.includes("\\") ||
        /[\u0000-\u001F\u007F]/.test(url)
    ) {
        return "";
    }

    if (url.startsWith("/")) return url;

    try {
        const parsed = new URL(url);

        if (parsed.protocol === "http:" || parsed.protocol === "https:") {
            return url;
        }
    } catch {
        return "";
    }

    return "";
};

const getNoticeImageUrl = (notice) =>
    getSafeAssetUrl(notice?.imageUrl || notice?.image);

const getNoticeAttachment = (notice) => {
    if (!notice) return null;

    const rawAttachment = notice.attachment;
    let url = "";
    let name = "";

    if (typeof rawAttachment === "string") {
        url = getSafeAssetUrl(rawAttachment);
    } else if (rawAttachment && typeof rawAttachment === "object") {
        url = getSafeAssetUrl(
            rawAttachment.url || rawAttachment.href || rawAttachment.src
        );
        name =
            typeof rawAttachment.name === "string"
                ? rawAttachment.name.trim()
                : "";
    }

    if (!url) {
        url = getSafeAssetUrl(notice.attachmentUrl || notice.fileUrl);
    }

    if (!name && typeof notice.attachmentName === "string") {
        name = notice.attachmentName.trim();
    }

    if (!url) return null;

    return {
        url,
        name: name || "View attachment",
    };
};

const primaryButtonClassName =
    "inline-flex items-center justify-center gap-2 rounded-xl bg-[#3730A3] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#312E81] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300 focus-visible:ring-offset-2";

const secondaryButtonClassName =
    "inline-flex items-center justify-center gap-2 rounded-xl border border-indigo-100 bg-white px-4 py-2.5 text-sm font-semibold text-[#3730A3] shadow-sm transition hover:border-indigo-200 hover:bg-indigo-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300";

export default function NoticeDetailsClient() {
    const params = useParams();
    const reduceMotion = useReducedMotion();

    const rawNoticeId = params?.noticeId;
    const noticeId = typeof rawNoticeId === "string" ? rawNoticeId.trim() : "";
    const isValidNoticeId = NOTICE_ID_PATTERN.test(noticeId);

    const [result, setResult] = useState({
        noticeId: null,
        notice: null,
        error: null,
    });
    const [reloadKey, setReloadKey] = useState(0);
    const [retrying, setRetrying] = useState(false);

    useEffect(() => {
        if (!isValidNoticeId) return undefined;

        let cancelled = false;
        const controller = new AbortController();

        const loadNotice = async () => {
            let nextResult;

            try {
                const response = await fetch(
                    `${API_URL}/api/notices/${encodeURIComponent(noticeId)}`,
                    {
                        method: "GET",
                        credentials: "include",
                        signal: controller.signal,
                    }
                );

                let payload = null;

                try {
                    payload = await response.json();
                } catch {
                    payload = null;
                }

                if (response.status === 404) {
                    nextResult = {
                        noticeId,
                        notice: null,
                        error: {
                            kind: "not-found",
                            message:
                                payload?.message ||
                                "This notice could not be found.",
                        },
                    };
                } else if (!response.ok || !payload?.success) {
                    nextResult = {
                        noticeId,
                        notice: null,
                        error: {
                            kind: "api",
                            message:
                                payload?.message ||
                                "Failed to load the notice. Please try again.",
                        },
                    };
                } else {
                    const noticeData = payload.data;
                    const expiryDate = noticeData?.expiryDate
                        ? new Date(noticeData.expiryDate)
                        : null;
                    const isExpired = Boolean(
                        expiryDate &&
                            !Number.isNaN(expiryDate.getTime()) &&
                            expiryDate <= new Date()
                    );

                    if (
                        !noticeData ||
                        noticeData.status !== "PUBLISHED" ||
                        isExpired
                    ) {
                        nextResult = {
                            noticeId,
                            notice: null,
                            error: {
                                kind: "not-found",
                                message:
                                    "This notice is not available or is no longer published.",
                            },
                        };
                    } else {
                        nextResult = {
                            noticeId,
                            notice: noticeData,
                            error: null,
                        };
                    }
                }
            } catch (loadError) {
                if (loadError?.name === "AbortError") return;

                nextResult = {
                    noticeId,
                    notice: null,
                    error: {
                        kind: "api",
                        message:
                            loadError?.message ||
                            "Failed to load the notice. Please check your connection and try again.",
                    },
                };
            }

            if (!cancelled) {
                setResult(nextResult);
                setRetrying(false);
            }
        };

        loadNotice();

        return () => {
            cancelled = true;
            controller.abort();
        };
    }, [isValidNoticeId, noticeId, reloadKey]);

    const handleRetry = () => {
        setRetrying(true);
        setReloadKey((value) => value + 1);
    };

    const isCurrentRequest = result.noticeId === noticeId;
    const loading =
        isValidNoticeId && (retrying || !isCurrentRequest);
    const currentError = isCurrentRequest ? result.error : null;
    const notice = isCurrentRequest ? result.notice : null;

    const noticeImageUrl = getNoticeImageUrl(notice);
    const noticeAttachment = getNoticeAttachment(notice);

    const fadeProps = reduceMotion
        ? {}
        : {
              initial: { opacity: 0, y: 16 },
              animate: { opacity: 1, y: 0 },
              transition: { duration: 0.35, ease: "easeOut" },
          };

    return (
        <section className="min-h-screen bg-[#F8F7FF] px-4 pb-20 pt-28 sm:px-6 lg:px-8 lg:pt-36">
            <div className="mx-auto w-full max-w-5xl">
                <Link href="/notices" className={secondaryButtonClassName}>
                    <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                    Back to Notices
                </Link>

                {!isValidNoticeId ? (
                    <motion.div
                        {...fadeProps}
                        className="mt-6 rounded-3xl border border-amber-200/80 bg-white p-6 text-center shadow-xl shadow-indigo-100/30 sm:p-10"
                    >
                        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-50 text-amber-600">
                            <AlertCircle
                                className="h-7 w-7"
                                aria-hidden="true"
                            />
                        </span>

                        <h1 className="mt-4 text-xl font-bold tracking-tight text-[#1F2937] sm:text-2xl">
                            Invalid notice ID
                        </h1>

                        <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-gray-500">
                            The notice link appears to be malformed. Please
                            choose a notice from the Notice Board.
                        </p>

                        <Link
                            href="/notices"
                            className={`${primaryButtonClassName} mt-6`}
                        >
                            <ArrowLeft
                                className="h-4 w-4"
                                aria-hidden="true"
                            />
                            Back to Notices
                        </Link>
                    </motion.div>
                ) : loading ? (
                    <div
                        role="status"
                        aria-live="polite"
                        className="mt-6 overflow-hidden rounded-3xl border border-indigo-100/80 bg-white shadow-xl shadow-indigo-100/40"
                    >
                        <span className="sr-only">Loading notice...</span>

                        <div className="bg-gradient-to-br from-indigo-100 via-indigo-50 to-white px-6 py-8 sm:px-10 sm:py-10">
                            <div className="flex flex-wrap items-center justify-between gap-3">
                                <div className="h-6 w-24 animate-pulse rounded-full bg-indigo-200/70" />
                                <div className="h-5 w-20 animate-pulse rounded-full bg-indigo-100" />
                            </div>

                            <div className="mt-6 h-8 w-4/5 animate-pulse rounded-lg bg-indigo-200/70 sm:h-10" />
                            <div className="mt-3 h-8 w-3/5 animate-pulse rounded-lg bg-indigo-100 sm:h-10" />

                            <div className="mt-6 flex flex-wrap gap-3">
                                <div className="h-9 w-32 animate-pulse rounded-xl bg-white/80" />
                                <div className="h-9 w-32 animate-pulse rounded-xl bg-white/80" />
                                <div className="h-9 w-36 animate-pulse rounded-xl bg-white/80" />
                            </div>
                        </div>

                        <div className="space-y-4 p-6 sm:p-10">
                            <div className="h-5 w-40 animate-pulse rounded bg-indigo-100" />
                            <div className="h-4 w-full animate-pulse rounded bg-gray-100" />
                            <div className="h-4 w-full animate-pulse rounded bg-gray-100" />
                            <div className="h-4 w-5/6 animate-pulse rounded bg-gray-100" />
                            <div className="h-4 w-2/3 animate-pulse rounded bg-gray-100" />
                        </div>
                    </div>
                ) : currentError?.kind === "not-found" ? (
                    <motion.div
                        {...fadeProps}
                        className="mt-6 rounded-3xl border border-indigo-100/80 bg-white p-6 text-center shadow-xl shadow-indigo-100/30 sm:p-10"
                    >
                        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-[#3730A3]">
                            <SearchX className="h-7 w-7" aria-hidden="true" />
                        </span>

                        <h1 className="mt-4 text-xl font-bold tracking-tight text-[#1F2937] sm:text-2xl">
                            Notice not found
                        </h1>

                        <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-gray-500">
                            {currentError?.message ||
                                "This notice is not available or is no longer published."}
                        </p>

                        <p className="mx-auto mt-1 max-w-md text-sm leading-6 text-gray-400">
                            It may have been unpublished, expired, or removed.
                        </p>

                        <Link
                            href="/notices"
                            className={`${primaryButtonClassName} mt-6`}
                        >
                            <ArrowLeft
                                className="h-4 w-4"
                                aria-hidden="true"
                            />
                            Back to Notices
                        </Link>
                    </motion.div>
                ) : currentError ? (
                    <motion.div
                        {...fadeProps}
                        className="mt-6 rounded-3xl border border-red-200 bg-white p-6 text-center shadow-xl shadow-indigo-100/30 sm:p-10"
                    >
                        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 text-red-600">
                            <AlertCircle
                                className="h-7 w-7"
                                aria-hidden="true"
                            />
                        </span>

                        <h1 className="mt-4 text-xl font-bold tracking-tight text-[#1F2937] sm:text-2xl">
                            Unable to load notice
                        </h1>

                        <p className="mx-auto mt-2 max-w-md break-words text-sm leading-6 text-gray-500">
                            {currentError?.message ||
                                "Failed to load the notice. Please try again."}
                        </p>

                        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                            <button
                                type="button"
                                onClick={handleRetry}
                                className={primaryButtonClassName}
                            >
                                <RefreshCw
                                    className="h-4 w-4"
                                    aria-hidden="true"
                                />
                                Try Again
                            </button>

                            <Link
                                href="/notices"
                                className={secondaryButtonClassName}
                            >
                                <ArrowLeft
                                    className="h-4 w-4"
                                    aria-hidden="true"
                                />
                                Back to Notices
                            </Link>
                        </div>
                    </motion.div>
                ) : notice ? (
                    <motion.article
                        {...fadeProps}
                        className="mt-6 overflow-hidden rounded-3xl border border-indigo-100/80 bg-white shadow-xl shadow-indigo-100/40"
                    >
                        <header className="relative overflow-hidden bg-gradient-to-br from-[#3730A3] via-indigo-700 to-indigo-500 px-6 py-8 text-white sm:px-10 sm:py-10">
                            <div
                                aria-hidden="true"
                                className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-white/10 blur-2xl"
                            />
                            <div
                                aria-hidden="true"
                                className="pointer-events-none absolute -bottom-24 left-1/4 h-52 w-52 rounded-full bg-fuchsia-300/10 blur-2xl"
                            />

                            <div className="relative">
                                <div className="flex flex-wrap items-center gap-2">
                                    <span
                                        className={`rounded-full px-3 py-1 text-xs font-semibold ${
                                            categoryStyles[notice.category] ||
                                            "bg-white/15 text-white"
                                        }`}
                                    >
                                        {categoryLabels[notice.category] ||
                                            notice.category ||
                                            "General"}
                                    </span>

                                    {notice.priority === "IMPORTANT" && (
                                        <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/40 bg-amber-300/20 px-3 py-1 text-xs font-semibold text-amber-100">
                                            <Megaphone
                                                className="h-3.5 w-3.5"
                                                aria-hidden="true"
                                            />
                                            Important
                                        </span>
                                    )}
                                </div>

                                <h1 className="mt-5 break-words text-2xl font-bold leading-tight tracking-tight sm:text-3xl lg:text-4xl">
                                    {notice.title}
                                </h1>

                                <p className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold tracking-wide text-indigo-100">
                                    <Hash
                                        className="h-3.5 w-3.5"
                                        aria-hidden="true"
                                    />
                                    {notice.noticeId}
                                </p>
                            </div>
                        </header>

                        <div className="space-y-8 p-6 sm:p-10">
                            <dl className="grid gap-4 sm:grid-cols-3">
                                <div className="rounded-2xl border border-indigo-100/80 bg-[#F8F7FF] p-4">
                                    <dt className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-gray-500">
                                        <Hash
                                            className="h-3.5 w-3.5 text-[#3730A3]"
                                            aria-hidden="true"
                                        />
                                        Notice ID
                                    </dt>
                                    <dd className="mt-2 break-all text-sm font-bold text-[#1F2937]">
                                        {notice.noticeId}
                                    </dd>
                                </div>

                                <div className="rounded-2xl border border-indigo-100/80 bg-[#F8F7FF] p-4">
                                    <dt className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-gray-500">
                                        <Tag
                                            className="h-3.5 w-3.5 text-[#3730A3]"
                                            aria-hidden="true"
                                        />
                                        Category
                                    </dt>
                                    <dd className="mt-2 break-words text-sm font-bold text-[#1F2937]">
                                        {categoryLabels[notice.category] ||
                                            notice.category ||
                                            "Uncategorized"}
                                    </dd>
                                </div>

                                <div className="rounded-2xl border border-indigo-100/80 bg-[#F8F7FF] p-4">
                                    <dt className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-gray-500">
                                        <CalendarDays
                                            className="h-3.5 w-3.5 text-[#3730A3]"
                                            aria-hidden="true"
                                        />
                                        Published Date
                                    </dt>
                                    <dd className="mt-2 text-sm font-bold text-[#1F2937]">
                                        <time
                                            dateTime={
                                                notice.createdAt || undefined
                                            }
                                        >
                                            {formatDate(notice.createdAt)}
                                        </time>
                                    </dd>
                                </div>
                            </dl>

                            <section aria-labelledby="notice-description-heading">
                                <div className="flex items-center gap-3">
                                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-[#3730A3]">
                                        <FileText
                                            className="h-5 w-5"
                                            aria-hidden="true"
                                        />
                                    </span>

                                    <div>
                                        <h2
                                            id="notice-description-heading"
                                            className="text-lg font-bold tracking-tight text-[#1F2937]"
                                        >
                                            Full Notice
                                        </h2>

                                        <p className="text-sm text-gray-500">
                                            Official announcement details
                                        </p>
                                    </div>
                                </div>

                                <div className="mt-4 rounded-2xl border border-indigo-100/70 bg-[#F8F7FF]/60 p-5 sm:p-6">
                                    <p className="whitespace-pre-wrap break-words text-[15px] leading-7 text-gray-700">
                                        {notice.description ||
                                            "No description provided."}
                                    </p>
                                </div>
                            </section>

                            {noticeImageUrl && (
                                <section aria-label="Notice image">
                                    <div className="relative aspect-video w-full overflow-hidden rounded-2xl border border-indigo-100 bg-[#F8F7FF]">
                                        <Image
                                            src={noticeImageUrl}
                                            alt={
                                                notice.title
                                                    ? `${notice.title} notice image`
                                                    : "Notice image"
                                            }
                                            fill
                                            unoptimized
                                            className="object-contain"
                                        />
                                    </div>
                                </section>
                            )}

                            {noticeAttachment && (
                                <section aria-label="Notice attachment">
                                    <div className="flex flex-col gap-4 rounded-2xl border border-indigo-100 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
                                        <div className="flex min-w-0 items-center gap-3">
                                            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-[#3730A3]">
                                                <Paperclip
                                                    className="h-5 w-5"
                                                    aria-hidden="true"
                                                />
                                            </span>

                                            <div className="min-w-0">
                                                <p className="text-sm font-bold text-[#1F2937]">
                                                    Attachment
                                                </p>

                                                <p className="truncate text-sm text-gray-500">
                                                    {noticeAttachment.name}
                                                </p>
                                            </div>
                                        </div>

                                        <a
                                            href={noticeAttachment.url}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className={`${secondaryButtonClassName} shrink-0`}
                                        >
                                            <Paperclip
                                                className="h-4 w-4"
                                                aria-hidden="true"
                                            />
                                            Open attachment
                                        </a>
                                    </div>
                                </section>
                            )}

                            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-indigo-50 pt-6">
                                <p className="text-xs text-gray-400">
                                    Published by School Diary
                                </p>

                                <Link
                                    href="/notices"
                                    className={primaryButtonClassName}
                                >
                                    <ArrowLeft
                                        className="h-4 w-4"
                                        aria-hidden="true"
                                    />
                                    Back to Notices
                                </Link>
                            </div>
                        </div>
                    </motion.article>
                ) : (
                    <div className="mt-6 rounded-3xl border border-indigo-100/80 bg-white p-6 text-center shadow-xl shadow-indigo-100/30 sm:p-10">
                        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-[#3730A3]">
                            <SearchX className="h-7 w-7" aria-hidden="true" />
                        </span>

                        <h1 className="mt-4 text-xl font-bold tracking-tight text-[#1F2937] sm:text-2xl">
                            Notice not found
                        </h1>

                        <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-gray-500">
                            This notice is not available or is no longer
                            published.
                        </p>

                        <Link
                            href="/notices"
                            className={`${primaryButtonClassName} mt-6`}
                        >
                            <ArrowLeft
                                className="h-4 w-4"
                                aria-hidden="true"
                            />
                            Back to Notices
                        </Link>
                    </div>
                )}
            </div>
        </section>
    );
}
