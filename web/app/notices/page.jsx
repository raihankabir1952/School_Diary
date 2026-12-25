
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
    Bell,
    CalendarDays,
    Loader2,
    Megaphone,
    Search,
} from "lucide-react";
import { toast } from "sonner";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

const categories = [
    { label: "All Notices", value: "" },
    { label: "General", value: "GENERAL" },
    { label: "Academic", value: "ACADEMIC" },
    { label: "Exam", value: "EXAM" },
    { label: "Event", value: "EVENT" },
];

const categoryStyles = {
    GENERAL: "bg-gray-100 text-gray-700",
    ACADEMIC: "bg-indigo-100 text-indigo-700",
    EXAM: "bg-amber-100 text-amber-700",
    EVENT: "bg-purple-100 text-purple-700",
};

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
        <section className="min-h-screen px-5 pb-20 pt-36 sm:px-8 lg:px-12 lg:pt-44">
            <div className="mx-auto max-w-7xl space-y-10">

                {/* Page Header */}
                <div className="text-center">
                    <p className="font-semibold tracking-wider text-[#3730A3]">
                        SCHOOL ANNOUNCEMENTS
                    </p>

                    <h1 className="mt-3 text-4xl font-extrabold text-gray-900 sm:text-5xl">
                        Notice Board
                    </h1>

                    <p className="mx-auto mt-4 max-w-2xl text-gray-500">
                        Stay updated with the latest announcements, important
                        notices, and official updates from our school.
                    </p>
                </div>

                {/* Important Notices */}
                {!loading && importantNotices.length > 0 && (
                    <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 sm:p-6">
                        <div className="mb-4 flex items-center gap-2">
                            <Bell className="h-5 w-5 text-amber-600" />

                            <h2 className="text-lg font-bold text-gray-900">
                                Important Announcements
                            </h2>
                        </div>

                        <div className="space-y-3">
                            {importantNotices.map((notice) => (
                                <Link
                                    key={notice.noticeId}
                                    href={`/notices/${notice.noticeId}`}
                                    className="flex items-center justify-between gap-4 rounded-xl bg-white p-4 transition hover:shadow-md"
                                >
                                    <div>
                                        <h3 className="font-semibold text-gray-900">
                                            {notice.title}
                                        </h3>

                                        <p className="mt-1 text-sm text-gray-500">
                                            {formatDate(notice.createdAt)}
                                        </p>
                                    </div>

                                    <span className="shrink-0 rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-700">
                                        Important
                                    </span>
                                </Link>
                            ))}
                        </div>
                    </div>
                )}

                {/* Search and Filters */}
                <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6">
                    <div className="grid gap-5 md:grid-cols-[1fr_auto] md:items-center">
                        <div className="relative">
                            <Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />

                            <input
                                type="text"
                                value={searchInput}
                                onChange={(e) => setSearchInput(e.target.value)}
                                placeholder="Search notices by title or description..."
                                className="w-full rounded-xl border border-gray-300 py-3 pl-12 pr-4 text-sm outline-none transition focus:border-[#3730A3] focus:ring-2 focus:ring-indigo-100"
                            />
                        </div>

                        <div className="flex flex-wrap gap-2">
                            {categories.map((item) => (
                                <button
                                    key={item.value}
                                    onClick={() => setCategory(item.value)}
                                    className={`rounded-lg px-4 py-2.5 text-sm font-medium transition ${
                                        category === item.value
                                            ? "bg-[#3730A3] text-white"
                                            : "bg-gray-100 text-gray-600 hover:bg-indigo-50 hover:text-[#3730A3]"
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
                    <div className="mb-6 flex items-center justify-between">
                        <h2 className="text-2xl font-bold text-gray-900">
                            Latest Notices
                        </h2>

                        {!loading && (
                            <p className="text-sm text-gray-500">
                                {notices.length} notices found
                            </p>
                        )}
                    </div>

                    {loading ? (
                        <div className="flex min-h-64 items-center justify-center">
                            <Loader2 className="h-8 w-8 animate-spin text-[#3730A3]" />
                        </div>
                    ) : error ? (
                        <div className="rounded-2xl border border-red-200 bg-red-50 p-8 text-center">
                            <p className="font-medium text-red-600">{error}</p>
                            <button
                                onClick={() => setCategory((value) => value)}
                                className="mt-3 text-sm font-semibold text-[#3730A3]"
                            >
                                Please try again
                            </button>
                        </div>
                    ) : notices.length === 0 ? (
                        <div className="rounded-2xl border border-dashed border-gray-300 bg-gray-50 px-5 py-16 text-center">
                            <Megaphone className="mx-auto h-10 w-10 text-gray-400" />

                            <h3 className="mt-4 text-lg font-semibold text-gray-800">
                                No Notices Found
                            </h3>

                            <p className="mt-2 text-sm text-gray-500">
                                There are no notices matching your search.
                            </p>
                        </div>
                    ) : (
                        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                            {notices.map((notice) => (
                                <Link
                                    key={notice.noticeId}
                                    href={`/notices/${notice.noticeId}`}
                                    className="group flex flex-col rounded-2xl border border-gray-200 bg-white p-6 shadow-sm transition duration-300 hover:-translate-y-1 hover:border-indigo-200 hover:shadow-lg"
                                >
                                    <div className="flex items-center justify-between gap-3">
                                        <span
                                            className={`rounded-full px-3 py-1 text-xs font-semibold ${
                                                categoryStyles[notice.category] ||
                                                "bg-gray-100 text-gray-700"
                                            }`}
                                        >
                                            {notice.category}
                                        </span>

                                        {notice.priority === "IMPORTANT" && (
                                            <span className="text-xs font-bold text-amber-600">
                                                Important
                                            </span>
                                        )}
                                    </div>

                                    <h3 className="mt-5 text-lg font-bold text-gray-900 transition group-hover:text-[#3730A3]">
                                        {notice.title}
                                    </h3>

                                    <p className="mt-3 line-clamp-3 flex-1 text-sm leading-6 text-gray-500">
                                        {notice.description}
                                    </p>

                                    <div className="mt-6 flex items-center justify-between border-t border-gray-100 pt-4">
                                        <span className="flex items-center gap-2 text-xs text-gray-500">
                                            <CalendarDays className="h-4 w-4" />
                                            {formatDate(notice.createdAt)}
                                        </span>

                                        <span className="text-sm font-semibold text-[#3730A3]">
                                            Read More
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
