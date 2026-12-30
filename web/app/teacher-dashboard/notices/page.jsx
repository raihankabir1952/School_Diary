"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  Bell,
  CalendarDays,
  Eye,
  Megaphone,
  RefreshCw,
  Search,
  X,
} from "lucide-react";

const API_URL =
  typeof window === "undefined" ? process.env.NEXT_PUBLIC_API_URL : "";

const CATEGORY_OPTIONS = [
  { value: "", label: "All Notices" },
  { value: "GENERAL", label: "General" },
  { value: "ACADEMIC", label: "Academic" },
  { value: "EXAM", label: "Exam" },
  { value: "EVENT", label: "Event" },
];

const CATEGORY_STYLES = {
  GENERAL: "bg-gray-100 text-gray-700",
  ACADEMIC: "bg-indigo-100 text-indigo-700",
  EXAM: "bg-amber-100 text-amber-700",
  EVENT: "bg-purple-100 text-purple-700",
};

const formatDate = (date) => {
  if (!date) return "No expiry date";

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) return String(date);

  return parsed.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
};

const formatPublishedDate = (date) => {
  if (!date) return "Not available";

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) return String(date);

  return parsed.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
};

function NoticeCard({ notice, onViewDetails }) {
  const isImportant = notice.priority === "IMPORTANT";

  return (
    <article
      className={`flex flex-col rounded-2xl border p-5 shadow-sm transition hover:shadow-md sm:p-6 ${
        isImportant
          ? "border-amber-300 border-l-4 border-l-amber-400 bg-amber-50/70"
          : "border-indigo-100 bg-white"
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span
          className={`rounded-full px-3 py-1 text-xs font-semibold ${
            CATEGORY_STYLES[notice.category] || "bg-gray-100 text-gray-700"
          }`}
        >
          {notice.category || "GENERAL"}
        </span>

        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
            isImportant
              ? "bg-amber-100 text-amber-800"
              : "bg-gray-100 text-gray-600"
          }`}
        >
          {isImportant && <Bell size={12} />}
          {isImportant ? "Important" : "Normal"}
        </span>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2 text-xs font-medium text-gray-500">
        <span className="rounded bg-white/70 px-2 py-0.5 font-mono text-[11px] text-gray-600 ring-1 ring-gray-200">
          {notice.noticeId || "No ID"}
        </span>
        {isImportant && (
          <span className="font-semibold text-amber-700">
            Priority announcement
          </span>
        )}
      </div>

      <h2 className="mt-3 text-lg font-bold text-gray-900">
        {notice.title || "Untitled Notice"}
      </h2>

      <p className="mt-3 line-clamp-3 flex-1 whitespace-pre-wrap text-sm leading-6 text-gray-600">
        {notice.description || "No description available."}
      </p>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-black/5 pt-4 text-xs text-gray-500">
        <span className="flex items-center gap-1.5">
          <CalendarDays size={14} className="text-[#3730A3]" />
          Expires: {formatDate(notice.expiryDate)}
        </span>

        {notice.createdAt && (
          <span>Published: {formatPublishedDate(notice.createdAt)}</span>
        )}
      </div>

      <button
        type="button"
        onClick={() => onViewDetails(notice)}
        className="mt-4 inline-flex items-center justify-center gap-2 rounded-xl border border-indigo-100 bg-white px-4 py-2.5 text-sm font-semibold text-[#3730A3] transition hover:bg-indigo-50"
      >
        <Eye size={16} />
        View Details
      </button>
    </article>
  );
}

function NoticeDetailsModal({ notice, onClose }) {
  const isImportant = notice.priority === "IMPORTANT";

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        onClose();
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/50 p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="notice-details-title"
        className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl"
      >
        <div
          className={`border-b px-5 py-5 sm:px-7 ${
            isImportant
              ? "border-amber-200 bg-amber-50"
              : "border-indigo-100 bg-[#F8F7FF]"
          }`}
        >
          <div className="flex items-start justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`rounded-full px-3 py-1 text-xs font-semibold ${
                  CATEGORY_STYLES[notice.category] ||
                  "bg-gray-100 text-gray-700"
                }`}
              >
                {notice.category || "GENERAL"}
              </span>

              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
                  isImportant
                    ? "bg-amber-100 text-amber-800"
                    : "bg-gray-100 text-gray-600"
                }`}
              >
                {isImportant && <Bell size={12} />}
                {isImportant ? "Important" : "Normal"}
              </span>
            </div>

            <button
              type="button"
              onClick={onClose}
              autoFocus
              className="rounded-lg p-2 text-gray-500 transition hover:bg-white hover:text-gray-800"
              aria-label="Close notice details"
            >
              <X size={20} />
            </button>
          </div>

          <h2
            id="notice-details-title"
            className="mt-4 text-xl font-bold text-gray-900 sm:text-2xl"
          >
            {notice.title || "Untitled Notice"}
          </h2>

          <p className="mt-2 font-mono text-xs text-gray-500">
            Notice ID: {notice.noticeId || "Not available"}
          </p>
        </div>

        <div className="space-y-6 px-5 py-6 sm:px-7">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-indigo-50 bg-[#F8F7FF] px-4 py-3">
              <p className="text-xs font-medium text-gray-500">Published</p>
              <p className="mt-1 text-sm font-semibold text-gray-800">
                {formatPublishedDate(notice.createdAt)}
              </p>
            </div>

            <div className="rounded-xl border border-indigo-50 bg-[#F8F7FF] px-4 py-3">
              <p className="text-xs font-medium text-gray-500">Expires</p>
              <p className="mt-1 text-sm font-semibold text-gray-800">
                {formatDate(notice.expiryDate)}
              </p>
            </div>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-gray-800">
              Description
            </h3>
            <p className="mt-2 whitespace-pre-wrap text-sm leading-7 text-gray-600">
              {notice.description || "No description available."}
            </p>
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl bg-[#3730A3] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-800"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function TeacherNoticesPage() {
  const [notices, setNotices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [selectedNotice, setSelectedNotice] = useState(null);

  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [category, setCategory] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput);
    }, 300);

    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    let cancelled = false;

    const loadNotices = async () => {
      setLoading(true);
      setError("");

      try {
        if (!API_URL) {
          throw new Error("API URL is not configured.");
        }

        const params = new URLSearchParams();

        if (category) params.set("category", category);
        if (debouncedSearch.trim()) {
          params.set("search", debouncedSearch.trim());
        }

        const query = params.toString();
        const response = await fetch(
          `${API_URL}/api/notices${query ? `?${query}` : ""}`,
          {
            credentials: "include",
            cache: "no-store",
          }
        );

        let result;

        try {
          result = await response.json();
        } catch {
          throw new Error(
            `Server returned an invalid response (${response.status}).`
          );
        }

        if (!response.ok || !result.success) {
          throw new Error(result.message || "Failed to load notices.");
        }

        if (cancelled) return;

        setNotices(Array.isArray(result.data) ? result.data : []);
      } catch (err) {
        if (cancelled) return;
        setNotices([]);
        setError(err.message || "Failed to load notices.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadNotices();

    return () => {
      cancelled = true;
    };
  }, [category, debouncedSearch, reloadKey]);

  const sortedNotices = useMemo(() => {
    return [...notices].sort((a, b) => {
      const importantCompare =
        Number(b.priority === "IMPORTANT") -
        Number(a.priority === "IMPORTANT");

      if (importantCompare !== 0) return importantCompare;

      return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
    });
  }, [notices]);

  const importantCount = useMemo(
    () => notices.filter((notice) => notice.priority === "IMPORTANT").length,
    [notices]
  );

  const hasFilters = Boolean(
    searchInput.trim() || debouncedSearch.trim() || category
  );

  const clearFilters = () => {
    setSearchInput("");
    setDebouncedSearch("");
    setCategory("");
  };

  const retry = () => setReloadKey((key) => key + 1);

  const openNoticeDetails = (notice) => setSelectedNotice(notice);
  const closeNoticeDetails = () => setSelectedNotice(null);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-start sm:justify-between">
        <div className="flex min-w-0 items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-100 text-[#3730A3]">
            <Bell size={24} />
          </div>
          <div className="min-w-0">
            <h1 className="text-2xl font-bold tracking-tight text-[#1F2937] sm:text-3xl">
              Notice Board
            </h1>
            <p className="mt-1.5 text-sm leading-relaxed text-gray-500 sm:text-base">
              Read published school notices and important announcements.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={retry}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-indigo-100 bg-white px-4 py-2.5 text-sm font-semibold text-[#3730A3] shadow-sm transition hover:bg-indigo-50 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
          Refresh
        </button>
      </div>

      <div className="rounded-2xl border border-indigo-100/70 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative min-w-0 flex-1">
            <Search
              size={18}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400"
            />
            <input
              type="text"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Search notices by title or description..."
              className="w-full rounded-xl border border-indigo-100 bg-[#F8F7FF]/60 py-2.5 pl-10 pr-10 text-sm text-gray-800 outline-none transition placeholder:text-gray-400 focus:border-[#3730A3] focus:bg-white focus:ring-2 focus:ring-indigo-100"
              aria-label="Search notices"
            />
            {searchInput && (
              <button
                type="button"
                onClick={() => setSearchInput("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-gray-400 transition hover:bg-indigo-50 hover:text-[#3730A3]"
                aria-label="Clear search"
              >
                <X size={16} />
              </button>
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            {CATEGORY_OPTIONS.map((option) => (
              <button
                key={option.value || "ALL"}
                type="button"
                onClick={() => setCategory(option.value)}
                className={`rounded-xl px-3.5 py-2 text-sm font-medium transition ${
                  category === option.value
                    ? "bg-[#3730A3] text-white shadow-sm"
                    : "bg-indigo-50/70 text-gray-600 hover:bg-indigo-50 hover:text-[#3730A3]"
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {!loading && !error && notices.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-gray-500">
          <p>
            Showing{" "}
            <span className="font-semibold text-gray-800">
              {notices.length}
            </span>{" "}
            {notices.length === 1 ? "notice" : "notices"}
          </p>
          {importantCount > 0 && (
            <p className="inline-flex items-center gap-1.5 font-medium text-amber-700">
              <Bell size={14} />
              {importantCount} important
            </p>
          )}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((item) => (
            <div
              key={item}
              className="min-h-64 animate-pulse rounded-2xl border border-indigo-100 bg-white p-5 shadow-sm"
            >
              <div className="flex justify-between">
                <div className="h-6 w-20 rounded-full bg-gray-100" />
                <div className="h-6 w-20 rounded-full bg-gray-100" />
              </div>
              <div className="mt-5 h-5 w-3/4 rounded bg-gray-200" />
              <div className="mt-3 h-4 w-full rounded bg-gray-100" />
              <div className="mt-2 h-4 w-5/6 rounded bg-gray-100" />
              <div className="mt-2 h-4 w-2/3 rounded bg-gray-100" />
              <div className="mt-6 h-10 w-full rounded-xl bg-gray-100" />
            </div>
          ))}
        </div>
      ) : error ? (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-5 text-center sm:p-6">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-100 text-red-600">
            <AlertCircle size={24} />
          </div>
          <h2 className="mt-3 font-semibold text-red-700">
            Failed to load notices
          </h2>
          <p className="mt-1 text-sm text-red-600">{error}</p>
          <button
            type="button"
            onClick={retry}
            className="mt-4 inline-flex items-center justify-center gap-2 rounded-xl bg-[#3730A3] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-800"
          >
            <RefreshCw size={15} />
            Try Again
          </button>
        </div>
      ) : sortedNotices.length === 0 ? (
        <div className="flex flex-col items-center rounded-2xl border border-dashed border-indigo-200 bg-white/70 px-5 py-10 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-indigo-100 text-[#3730A3]">
            <Megaphone size={22} />
          </div>
          <h2 className="mt-4 text-base font-semibold text-gray-800">
            {hasFilters ? "No Matching Notices" : "No Notices Yet"}
          </h2>
          <p className="mx-auto mt-1 max-w-md text-sm leading-relaxed text-gray-500">
            {hasFilters
              ? "Try changing your search text or category filter."
              : "Published school notices will appear here once they are shared."}
          </p>
          {hasFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="mt-4 rounded-xl bg-[#3730A3] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-800"
            >
              Clear Filters
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {sortedNotices.map((notice, index) => (
            <NoticeCard
              key={notice.noticeId || notice._id || index}
              notice={notice}
              onViewDetails={openNoticeDetails}
            />
          ))}
        </div>
      )}

      {selectedNotice && (
        <NoticeDetailsModal
          notice={selectedNotice}
          onClose={closeNoticeDetails}
        />
      )}
    </div>
  );
}
