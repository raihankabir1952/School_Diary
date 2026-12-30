
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
    AlertCircle,
    ArrowRight,
    Bell,
    CalendarDays,
    Loader2,
    Megaphone,
    Search,
} from "lucide-react";
import { toast } from "sonner";

const API_URL =
  typeof window === "undefined" ? process.env.NEXT_PUBLIC_API_URL : "";
  
const categories = [
    { label: "All Notices", value: "" },
    { label: "General", value: "GENERAL" },
    { label: "Academic", value: "ACADEMIC" },
    { label: "Exam", value: "EXAM" },
    { label: "Event", value: "EVENT" },
];

const categoryStyles = {
    GENERAL: "bg-slate-100 text-slate-700",
    ACADEMIC: "bg-indigo-100 text-indigo-700",
    EXAM: "bg-amber-100 text-amber-700",
    EVENT: "bg-purple-100 text-purple-700",
};

const inputClassName =
    "w-full rounded-xl border border-indigo-100 bg-[#F8F7FF]/60 py-2.5 pr-4 text-sm text-gray-800 outline-none transition placeholder:text-gray-400 focus:border-[#3730A3] focus:bg-white focus:ring-2 focus:ring-indigo-100";

const formatDate = (date) => {
    if (!date) return "Date unavailable";

    return new Date(date).toLocaleDateString("en-GB", {
        day: "numeric",
        month: "long",
        year: "numeric",
    });
};

export default function NoticesPage() {
    const [notices, setNotices] = useState([]);
    const [searchInput, setSearchInput] = useState("");
    const [debouncedSearch, setDebouncedSearch] = useState("");
    const [category, setCategory] = useState("");

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    // Debounce search input
    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearch(searchInput);
        }, 300);

        return () => clearTimeout(timer);
    }, [searchInput]);

    // Fetch notices
    useEffect(() => {
        let cancelled = false;

        const fetchNotices = async () => {
            try {
                setLoading(true);
                setError(null);

                const params = new URLSearchParams();

                if (category) params.set("category", category);
                if (debouncedSearch.trim()) {
                    params.set("search", debouncedSearch.trim());
                }

                const response = await fetch(
                    `${API_URL}/api/notices?${params.toString()}`,
                    { credentials: "include" }
                );

                const result = await response.json();

                if (!response.ok) {
                    throw new Error(result.message || "Failed to load notices.");
                }

                if (cancelled) return;

                setNotices(result.data || []);
            } catch (err) {
                if (cancelled) return;

                setError(err.message);
                toast.error(err.message);
            } finally {
                if (!cancelled) setLoading(false);
            }
        };

        fetchNotices();

        return () => {
            cancelled = true;
        };
    }, [category, debouncedSearch]);

    const importantNotices = notices.filter(
        (notice) => notice.priority === "IMPORTANT"
    );

    return (
        <section className="min-h-screen bg-[#F8F7FF] px-4 pb-20 pt-28 sm:px-6 lg:px-8 lg:pt-36">
            <div className="mx-auto w-full max-w-6xl space-y-6">

                {/* Page Header */}
                <header className="space-y-3">
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-100 bg-white px-3.5 py-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-[#3730A3] shadow-sm">
                        <Megaphone className="h-3.5 w-3.5" />
                        School Announcements
                    </span>

                    <div className="max-w-2xl">
                        <h1 className="text-2xl font-bold tracking-tight text-[#1F2937] sm:text-3xl">
                            Notice Board
                        </h1>

                        <p className="mt-1.5 text-sm leading-relaxed text-gray-500 sm:text-base">
                            Stay updated with the latest announcements, important
                            notices, and official updates from our school.
                        </p>
                    </div>
                </header>

                {/* Important Notices */}
                {!loading && importantNotices.length > 0 && (
                    <div className="rounded-2xl border border-amber-200/80 bg-amber-50/70 p-5 sm:p-6">
                        <div className="mb-4 flex items-center gap-3">
                            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-amber-600">
                                <Bell className="h-4 w-4" />
                            </span>

                            <h2 className="text-base font-bold tracking-tight text-[#1F2937] sm:text-lg">
                                Important Announcements
                            </h2>
                        </div>

                        <div className="space-y-3">
                            {importantNotices.map((notice) => (
                                <Link
                                    key={notice.noticeId}
                                    href={`/notices/${notice.noticeId}`}
                                    className="flex flex-col gap-3 rounded-xl border border-amber-100 bg-white p-4 transition hover:border-amber-200 hover:shadow-sm sm:flex-row sm:items-center sm:justify-between sm:gap-4"
                                >
                                    <div className="min-w-0">
                                        <h3 className="break-words font-semibold text-[#1F2937]">
                                            {notice.title}
                                        </h3>

                                        <p className="mt-1 text-sm text-gray-500">
                                            {formatDate(notice.createdAt)}
                                        </p>
                                    </div>

                                    <span className="shrink-0 self-start rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-700 sm:self-center">
                                        Important
                                    </span>
                                </Link>
                            ))}
                        </div>
                    </div>
                )}

                {/* Search and Filters */}
                <div className="rounded-2xl border border-indigo-100/70 bg-white p-4 shadow-sm sm:p-6">
                    <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
                        <div className="relative w-full sm:min-w-[240px] sm:flex-1">
                            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />

                            <input
                                type="text"
                                value={searchInput}
                                onChange={(e) => setSearchInput(e.target.value)}
                                placeholder="Search notices by title or description..."
                                className={`${inputClassName} pl-11`}
                            />
                        </div>

                        <div className="flex flex-wrap gap-2">
                            {categories.map((item) => (
                                <button
                                    key={item.value}
                                    type="button"
                                    onClick={() => setCategory(item.value)}
                                    className={`flex-1 rounded-xl px-4 py-2.5 text-sm font-semibold transition sm:flex-none ${
                                        category === item.value
                                            ? "bg-[#3730A3] text-white shadow-sm"
                                            : "border border-indigo-100 bg-white text-gray-600 hover:bg-indigo-50 hover:text-[#3730A3]"
                                    }`}
                                >
                                    {item.label}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>

                {/* Notice List */}
                <div>
                    <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                        <h2 className="text-lg font-bold tracking-tight text-[#1F2937] sm:text-xl">
                            Latest Notices
                        </h2>

                        {!loading && (
                            <span className="rounded-full border border-indigo-100 bg-white px-3 py-1 text-xs font-medium text-gray-500">
                                {notices.length} notices found
                            </span>
                        )}
                    </div>

                    {loading ? (
                        <div className="flex min-h-64 flex-col items-center justify-center gap-3 rounded-2xl border border-indigo-100/70 bg-white p-6 shadow-sm">
                            <Loader2 className="h-8 w-8 animate-spin text-[#3730A3]" />
                            <p className="text-sm text-gray-500">
                                Loading notices...
                            </p>
                        </div>
                    ) : error ? (
                        <div className="flex flex-col items-center rounded-2xl border border-red-200 bg-red-50 p-5 text-center sm:p-6">
                            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-red-100 text-red-600">
                                <AlertCircle className="h-5 w-5" />
                            </span>

                            <h3 className="mt-3 font-semibold text-red-700">
                                Failed to load notices
                            </h3>

                            <p className="mt-1 break-words text-sm text-red-600">
                                {error}
                            </p>

                            <button
                                type="button"
                                onClick={() => setCategory((value) => value)}
                                className="mt-4 inline-flex items-center justify-center gap-2 rounded-xl border border-red-200 bg-white px-4 py-2.5 text-sm font-semibold text-red-700 transition hover:bg-red-100"
                            >
                                Please try again
                            </button>
                        </div>
                    ) : notices.length === 0 ? (
                        <div className="rounded-2xl border border-dashed border-indigo-200 bg-white/70 px-5 py-10 text-center">
                            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-[#3730A3]">
                                <Megaphone className="h-7 w-7" />
                            </div>

                            <h3 className="mt-4 text-lg font-semibold text-[#1F2937]">
                                No Notices Found
                            </h3>

                            <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-gray-500">
                                There are no notices matching your search.
                            </p>
                        </div>
                    ) : (
                        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                            {notices.map((notice) => (
                                <Link
                                    key={notice.noticeId}
                                    href={`/notices/${notice.noticeId}`}
                                    className="group flex flex-col rounded-2xl border border-indigo-100/70 bg-white p-5 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-md sm:p-6"
                                >
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        <span
                                            className={`rounded-full px-3 py-1 text-xs font-semibold ${
                                                categoryStyles[notice.category] ||
                                                "bg-gray-100 text-gray-700"
                                            }`}
                                        >
                                            {notice.category}
                                        </span>

                                        {notice.priority === "IMPORTANT" && (
                                            <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700">
                                                Important
                                            </span>
                                        )}
                                    </div>

                                    <h3 className="mt-4 break-words text-base font-bold leading-snug text-[#1F2937] transition group-hover:text-[#3730A3] sm:text-lg">
                                        {notice.title}
                                    </h3>

                                    <p className="mt-2.5 line-clamp-3 flex-1 break-words text-sm leading-6 text-gray-500">
                                        {notice.description}
                                    </p>

                                    <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-indigo-50 pt-4">
                                        <span className="flex min-w-0 items-center gap-2 text-xs text-gray-500">
                                            <CalendarDays className="h-4 w-4 shrink-0 text-[#3730A3]" />
                                            {formatDate(notice.createdAt)}
                                        </span>

                                        <span className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-[#3730A3]">
                                            Read More
                                            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                                        </span>
                                    </div>
                                </Link>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </section>
    );
}
