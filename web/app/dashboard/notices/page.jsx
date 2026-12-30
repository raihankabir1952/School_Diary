
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
    Bell,
    CalendarDays,
    Edit,
    FileText,
    Loader2,
    Plus,
    Search,
    Trash2,
} from "lucide-react";
import { toast } from "sonner";

const API_URL =
  typeof window === "undefined" ? process.env.NEXT_PUBLIC_API_URL : "";
  
const categories = [
    { label: "All Categories", value: "" },
    { label: "General", value: "GENERAL" },
    { label: "Academic", value: "ACADEMIC" },
    { label: "Exam", value: "EXAM" },
    { label: "Event", value: "EVENT" },
];

const statusStyles = {
    PUBLISHED: "bg-emerald-100 text-emerald-700",
    DRAFT: "bg-amber-100 text-amber-700",
};

const categoryStyles = {
    GENERAL: "bg-gray-100 text-gray-700",
    ACADEMIC: "bg-indigo-100 text-indigo-700",
    EXAM: "bg-orange-100 text-orange-700",
    EVENT: "bg-purple-100 text-purple-700",
};

const formatDate = (date) => {
    if (!date) return "N/A";

    return new Date(date).toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
    });
};

export default function AdminNoticesPage() {
    const [notices, setNotices] = useState([]);
    const [searchInput, setSearchInput] = useState("");
    const [category, setCategory] = useState("");
    const [status, setStatus] = useState("");

    const [loading, setLoading] = useState(true);
    const [deletingId, setDeletingId] = useState(null);

    const fetchNotices = async () => {
        try {
            setLoading(true);

            const params = new URLSearchParams();

            if (category) params.set("category", category);
            if (status) params.set("status", status);
            if (searchInput.trim()) {
                params.set("search", searchInput.trim());
            }

            const response = await fetch(
                `${API_URL}/api/notices/admin/all?${params.toString()}`,
                { credentials: "include" }
            );

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.message || "Failed to load notices.");
            }

            setNotices(result.data || []);
        } catch (error) {
            toast.error(error.message);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        const timer = setTimeout(() => {
            fetchNotices();
        }, 300);

        return () => clearTimeout(timer);
    }, [searchInput, category, status]);

    const handleDelete = async (noticeId) => {
        const confirmed = window.confirm(
            "Are you sure you want to delete this notice?"
        );

        if (!confirmed) return;

        try {
            setDeletingId(noticeId);

            const response = await fetch(
                `${API_URL}/api/notices/${noticeId}`,
                {
                    method: "DELETE",
                    credentials: "include",
                }
            );

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.message || "Failed to delete notice.");
            }

            toast.success("Notice deleted successfully.");

            setNotices((previous) =>
                previous.filter((notice) => notice.noticeId !== noticeId)
            );
        } catch (error) {
            toast.error(error.message);
        } finally {
            setDeletingId(null);
        }
    };

    const publishedCount = notices.filter(
        (notice) => notice.status === "PUBLISHED"
    ).length;

    const draftCount = notices.filter(
        (notice) => notice.status === "DRAFT"
    ).length;

    return (
        <div className="space-y-7">

            {/* Header */}
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                    <div className="flex items-center gap-2 text-[#3730A3]">
                        <Bell size={20} />
                        <span className="text-sm font-semibold">
                            CONTENT MANAGEMENT
                        </span>
                    </div>

                    <h1 className="mt-2 text-2xl font-bold text-gray-900 sm:text-3xl">
                        Notice Management
                    </h1>

                    <p className="mt-2 text-sm text-gray-500">
                        Create, manage and publish school announcements.
                    </p>
                </div>

                <Link
                    href="/dashboard/notices/create"
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#3730A3] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-800"
                >
                    <Plus size={18} />
                    Create Notice
                </Link>
            </div>

            {/* Statistics */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <div className="rounded-2xl border border-indigo-100 bg-white p-5 shadow-sm">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-sm text-gray-500">
                                Total Notices
                            </p>
                            <h2 className="mt-2 text-3xl font-bold text-gray-900">
                                {notices.length}
                            </h2>
                        </div>

                        <div className="rounded-xl bg-indigo-50 p-3 text-[#3730A3]">
                            <FileText size={23} />
                        </div>
                    </div>
                </div>

                <div className="rounded-2xl border border-emerald-100 bg-white p-5 shadow-sm">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-sm text-gray-500">
                                Published
                            </p>
                            <h2 className="mt-2 text-3xl font-bold text-emerald-700">
                                {publishedCount}
                            </h2>
                        </div>

                        <div className="rounded-xl bg-emerald-50 p-3 text-emerald-600">
                            <Bell size={23} />
                        </div>
                    </div>
                </div>

                <div className="rounded-2xl border border-amber-100 bg-white p-5 shadow-sm">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-sm text-gray-500">
                                Drafts
                            </p>
                            <h2 className="mt-2 text-3xl font-bold text-amber-600">
                                {draftCount}
                            </h2>
                        </div>

                        <div className="rounded-xl bg-amber-50 p-3 text-amber-600">
                            <Edit size={23} />
                        </div>
                    </div>
                </div>
            </div>

            {/* Search and Filters */}
            <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
                <div className="mb-4">
                    <h2 className="font-bold text-gray-900">
                        Search & Filters
                    </h2>
                    <p className="mt-1 text-sm text-gray-500">
                        Find notices by title, category or publication status.
                    </p>
                </div>

                <div className="grid gap-4 md:grid-cols-3">
                    <div className="relative">
                        <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />

                        <input
                            type="text"
                            value={searchInput}
                            onChange={(e) => setSearchInput(e.target.value)}
                            placeholder="Search notices..."
                            className="w-full rounded-xl border border-gray-300 py-3 pl-11 pr-4 text-sm outline-none transition focus:border-[#3730A3] focus:ring-2 focus:ring-indigo-100"
                        />
                    </div>

                    <select
                        value={category}
                        onChange={(e) => setCategory(e.target.value)}
                        className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm text-gray-700 outline-none focus:border-[#3730A3] focus:ring-2 focus:ring-indigo-100"
                    >
                        {categories.map((item) => (
                            <option key={item.value} value={item.value}>
                                {item.label}
                            </option>
                        ))}
                    </select>

                    <select
                        value={status}
                        onChange={(e) => setStatus(e.target.value)}
                        className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm text-gray-700 outline-none focus:border-[#3730A3] focus:ring-2 focus:ring-indigo-100"
                    >
                        <option value="">All Statuses</option>
                        <option value="PUBLISHED">Published</option>
                        <option value="DRAFT">Draft</option>
                    </select>
                </div>
            </div>

            {/* Notice List */}
            <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
                <div className="border-b border-gray-100 px-5 py-5">
                    <h2 className="font-bold text-gray-900">
                        All Notices
                    </h2>
                    <p className="mt-1 text-sm text-gray-500">
                        Manage your school's announcements.
                    </p>
                </div>

                {loading ? (
                    <div className="flex min-h-64 items-center justify-center">
                        <Loader2 className="h-8 w-8 animate-spin text-[#3730A3]" />
                    </div>
                ) : notices.length === 0 ? (
                    <div className="px-5 py-16 text-center">
                        <FileText className="mx-auto h-10 w-10 text-gray-300" />

                        <h3 className="mt-4 font-semibold text-gray-800">
                            No Notices Found
                        </h3>

                        <p className="mt-2 text-sm text-gray-500">
                            Create a new notice or change your filters.
                        </p>

                        <Link
                            href="/dashboard/notices/create"
                            className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[#3730A3] px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-800"
                        >
                            <Plus size={16} />
                            Create Notice
                        </Link>
                    </div>
                ) : (
                    <div className="divide-y divide-gray-100">
                        {notices.map((notice) => (
                            <div
                                key={notice.noticeId}
                                className="flex flex-col gap-4 px-5 py-5 transition hover:bg-[#F8F7FF] sm:flex-row sm:items-center sm:justify-between"
                            >
                                <div className="min-w-0 flex-1">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <span className="text-xs font-semibold text-gray-400">
                                            {notice.noticeId}
                                        </span>

                                        <span
                                            className={`rounded-full px-3 py-1 text-xs font-semibold ${
                                                categoryStyles[notice.category] ||
                                                "bg-gray-100 text-gray-700"
                                            }`}
                                        >
                                            {notice.category}
                                        </span>

                                        <span
                                            className={`rounded-full px-3 py-1 text-xs font-semibold ${
                                                statusStyles[notice.status] ||
                                                "bg-gray-100 text-gray-700"
                                            }`}
                                        >
                                            {notice.status}
                                        </span>

                                        {notice.priority === "IMPORTANT" && (
                                            <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-700">
                                                Important
                                            </span>
                                        )}
                                    </div>

                                    <h3 className="mt-3 truncate text-base font-bold text-gray-900">
                                        {notice.title}
                                    </h3>

                                    <p className="mt-1 line-clamp-2 text-sm text-gray-500">
                                        {notice.description}
                                    </p>

                                    <div className="mt-3 flex items-center gap-2 text-xs text-gray-400">
                                        <CalendarDays size={14} />
                                        Created {formatDate(notice.createdAt)}
                                    </div>
                                </div>

                                <div className="flex shrink-0 items-center gap-2">
                                    <Link
                                        href={`/dashboard/notices/${notice.noticeId}/edit`}
                                        title="Edit Notice"
                                        className="rounded-lg border border-gray-200 p-2.5 text-gray-600 transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-[#3730A3]"
                                    >
                                        <Edit size={17} />
                                    </Link>

                                    <button
                                        onClick={() => handleDelete(notice.noticeId)}
                                        disabled={deletingId === notice.noticeId}
                                        title="Delete Notice"
                                        className="rounded-lg border border-gray-200 p-2.5 text-gray-500 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
                                    >
                                        {deletingId === notice.noticeId ? (
                                            <Loader2 size={17} className="animate-spin" />
                                        ) : (
                                            <Trash2 size={17} />
                                        )}
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
