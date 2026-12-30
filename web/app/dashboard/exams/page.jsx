"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
    AlertCircle,
    CalendarDays,
    ChevronLeft,
    ChevronRight,
    ClipboardList,
    Loader2,
    Pencil,
    Plus,
    Search,
    Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { Badge, SectionCard } from "@/components/dashboard/widgets";

const API_URL =
  typeof window === "undefined" ? process.env.NEXT_PUBLIC_API_URL : "";
  
const inputClassName =
    "w-full rounded-xl border border-indigo-100 bg-[#F8F7FF]/60 px-4 py-2.5 text-sm text-gray-800 outline-none transition placeholder:text-gray-400 focus:border-[#3730A3] focus:bg-white focus:ring-2 focus:ring-indigo-100 disabled:cursor-not-allowed disabled:opacity-60";

const primaryButtonClassName =
    "inline-flex items-center justify-center gap-2 rounded-xl bg-[#3730A3] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-800 disabled:cursor-not-allowed disabled:opacity-60";

const secondaryButtonClassName =
    "inline-flex items-center justify-center gap-2 rounded-xl border border-indigo-100 bg-white px-4 py-2.5 text-sm font-semibold text-[#3730A3] transition hover:bg-indigo-50 disabled:cursor-not-allowed disabled:opacity-60";

const statusStyles = {
    DRAFT: "bg-gray-100 text-gray-600",
    ACTIVE: "bg-emerald-100 text-emerald-700",
    COMPLETED: "bg-indigo-100 text-[#3730A3]",
    ARCHIVED: "bg-red-100 text-red-700",
};

export default function ExamsPage() {
    const [exams, setExams] = useState([]);
    const [searchInput, setSearchInput] = useState("");
    const [appliedSearch, setAppliedSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("");
    const [page, setPage] = useState(1);
    const [limit, setLimit] = useState(10);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [deleteTarget, setDeleteTarget] = useState(null);
    const [deleting, setDeleting] = useState(false);

    const [reloadKey, setReloadKey] = useState(0);
    const reloadExams = () => setReloadKey((key) => key + 1);

    useEffect(() => {
        let cancelled = false;

        const fetchExams = async () => {
            try {
                setLoading(true);
                setError(null);

                const params = new URLSearchParams({ page: String(page) });
                if (appliedSearch.trim()) params.set("search", appliedSearch.trim());
                if (statusFilter) params.set("status", statusFilter);

                const response = await fetch(`${API_URL}/api/exams?${params}`, {
                    credentials: "include",
                });
                const result = await response.json();

                if (!response.ok || !result.success) {
                    throw new Error(result.message || "Failed to fetch exams.");
                }

                if (cancelled) return;
                setExams(Array.isArray(result.data) ? result.data : []);
            } catch (err) {
                if (cancelled) return;
                setError(err.message);
                setExams([]);
                toast.error(err.message);
            } finally {
                if (!cancelled) setLoading(false);
            }
        };

        fetchExams();
        return () => {
            cancelled = true;
        };
    }, [appliedSearch, statusFilter, page, reloadKey]);

    const handleSearch = (event) => {
        event.preventDefault();
        setAppliedSearch(searchInput);
        setPage(1);
    };

    const handleDelete = async () => {
        if (!deleteTarget) return;

        try {
            setDeleting(true);
            const response = await fetch(
                `${API_URL}/api/exams/${deleteTarget.examId}`,
                { method: "DELETE", credentials: "include" }
            );
            const result = await response.json();

            if (!response.ok || !result.success) {
                throw new Error(result.message || "Failed to delete exam.");
            }

            toast.success("Exam deleted successfully.");
            setDeleteTarget(null);
            reloadExams();
        } catch (err) {
            toast.error(err.message);
        } finally {
            setDeleting(false);
        }
    };

    // Client-side pagination over the fetched list (exam lists are small).
    const totalPages = Math.max(1, Math.ceil(exams.length / limit));
    const currentPage = Math.min(page, totalPages);
    const visibleExams = exams.slice((currentPage - 1) * limit, currentPage * limit);

    return (
        <div className="space-y-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-start sm:justify-between">
                <div className="min-w-0">
                    <h2 className="text-2xl font-bold tracking-tight text-[#1F2937] sm:text-3xl">
                        Exams
                    </h2>
                    <p className="mt-1.5 text-sm leading-relaxed text-gray-500 sm:text-base">
                        Create and manage term-based exams across multiple classes and
                        sections.
                    </p>
                </div>
                <Link
                    href="/dashboard/exams/create"
                    className={`${primaryButtonClassName} w-full sm:w-auto`}
                >
                    <Plus size={17} />
                    Create Exam
                </Link>
            </div>

            <SectionCard
                title="All Exams"
                subtitle="Search and manage exams."
            >
                <form
                    onSubmit={handleSearch}
                    className="mb-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end"
                >
                    <div className="relative w-full sm:min-w-[220px] sm:flex-1">
                        <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                        <input
                            type="text"
                            value={searchInput}
                            onChange={(event) => setSearchInput(event.target.value)}
                            placeholder="Search exams by name..."
                            className={`${inputClassName} pl-11`}
                        />
                    </div>
                    <div className="w-full sm:w-44">
                        <select
                            value={statusFilter}
                            onChange={(event) => {
                                setStatusFilter(event.target.value);
                                setPage(1);
                            }}
                            aria-label="Filter by exam status"
                            className={inputClassName}
                        >
                            <option value="">All statuses</option>
                            <option value="DRAFT">Draft</option>
                            <option value="ACTIVE">Active</option>
                            <option value="COMPLETED">Completed</option>
                            <option value="ARCHIVED">Archived</option>
                        </select>
                    </div>
                    <button
                        type="submit"
                        className={`${primaryButtonClassName} w-full sm:w-auto`}
                    >
                        Search
                    </button>
                </form>

                {loading ? (
                    <div className="flex flex-col items-center justify-center gap-3 py-12 text-sm text-gray-500">
                        <Loader2 className="h-6 w-6 animate-spin text-[#3730A3]" />
                        <span>Loading exams...</span>
                    </div>
                ) : error ? (
                    <div className="flex flex-col items-start gap-4 rounded-2xl border border-red-200 bg-red-50 p-5 text-red-700 sm:flex-row sm:items-center sm:p-6">
                        <AlertCircle className="h-5 w-5 shrink-0" />
                        <div className="min-w-0 flex-1">
                            <h4 className="text-sm font-semibold text-red-800">
                                Failed to load exams
                            </h4>
                            <p className="mt-1 break-words text-sm">{error}</p>
                        </div>
                        <button
                            onClick={reloadExams}
                            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-red-200 bg-white px-4 py-2.5 text-sm font-semibold text-red-700 transition hover:bg-red-100"
                        >
                            Try again
                        </button>
                    </div>
                ) : visibleExams.length === 0 ? (
                    <div className="flex flex-col items-center rounded-2xl border border-dashed border-indigo-200 bg-white/70 px-5 py-10 text-center">
                        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-indigo-100 text-[#3730A3]">
                            <ClipboardList size={22} />
                        </div>
                        <h4 className="mt-4 text-sm font-semibold text-[#1F2937]">
                            No exams found
                        </h4>
                        <p className="mt-1 max-w-md text-sm leading-relaxed text-gray-500">
                            {appliedSearch || statusFilter
                                ? "Try adjusting your search or filters."
                                : "Create your first exam to get started."}
                        </p>
                    </div>
                ) : (
                    <div className="overflow-x-auto rounded-xl border border-indigo-100/70">
                        <table className="w-full min-w-[820px] text-left text-sm">
                            <thead className="bg-[#F8F7FF] text-xs uppercase tracking-wide text-gray-500">
                                <tr>
                                    <th className="px-4 py-3 font-semibold">Exam</th>
                                    <th className="px-4 py-3 font-semibold">Type</th>
                                    <th className="px-4 py-3 font-semibold">
                                        Academic Year
                                    </th>
                                    <th className="px-4 py-3 font-semibold">
                                        Classes / Sections
                                    </th>
                                    <th className="px-4 py-3 font-semibold">Dates</th>
                                    <th className="px-4 py-3 font-semibold">Status</th>
                                    <th className="px-4 py-3 font-semibold">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-indigo-50">
                                {visibleExams.map((exam) => (
                                    <tr
                                        key={exam.examId}
                                        className="transition hover:bg-indigo-50/30"
                                    >
                                        <td className="whitespace-nowrap px-4 py-3 align-middle font-semibold text-gray-800">
                                            <Link
                                                href={`/dashboard/exams/${exam.examId}`}
                                                className="text-[#3730A3] hover:underline"
                                            >
                                                {exam.name}
                                            </Link>
                                            <span className="block text-xs font-normal text-gray-400">
                                                {exam.examId}
                                            </span>
                                        </td>
                                        <td className="whitespace-nowrap px-4 py-3 align-middle text-gray-600">
                                            {exam.examTypeName}
                                        </td>
                                        <td className="whitespace-nowrap px-4 py-3 align-middle text-gray-600">
                                            {exam.academicYearName}
                                        </td>
                                        <td className="max-w-xs px-4 py-3 align-middle text-gray-600">
                                            {(exam.classSections || []).length}{" "}
                                            combination(s)
                                            <span className="block break-words text-xs text-gray-400">
                                                {(exam.classSections || [])
                                                    .map(
                                                        (item) =>
                                                            `${item.className} - ${item.sectionName}`
                                                    )
                                                    .join(", ")}
                                            </span>
                                        </td>
                                        <td className="whitespace-nowrap px-4 py-3 align-middle text-gray-600">
                                            <span className="flex items-center gap-1 text-xs text-gray-500">
                                                <CalendarDays size={13} />
                                                {exam.startDate} → {exam.endDate}
                                            </span>
                                        </td>
                                        <td className="whitespace-nowrap px-4 py-3 align-middle">
                                            <Badge className={statusStyles[exam.status]}>
                                                {exam.status}
                                            </Badge>
                                        </td>
                                        <td className="whitespace-nowrap px-4 py-3 align-middle">
                                            <div className="flex items-center gap-2">
                                                <Link
                                                    href={`/dashboard/exams/${exam.examId}`}
                                                    title="Manage exam"
                                                    className="rounded-lg border border-indigo-100 bg-white p-2 text-[#3730A3] transition hover:bg-indigo-50"
                                                >
                                                    <Pencil size={15} />
                                                </Link>
                                                <button
                                                    onClick={() => setDeleteTarget(exam)}
                                                    title="Delete exam"
                                                    className="rounded-lg border border-red-100 bg-white p-2 text-red-600 transition hover:bg-red-50"
                                                >
                                                    <Trash2 size={15} />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}

                {!loading && !error && exams.length > 0 && (
                    <div className="mt-6 flex flex-col gap-4 border-t border-indigo-50 pt-4 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
                        <p className="text-sm text-gray-500">
                            Showing{" "}
                            {(currentPage - 1) * limit + 1}–
                            {Math.min(currentPage * limit, exams.length)} of{" "}
                            {exams.length} exams
                        </p>
                        <div className="flex flex-wrap items-center gap-3">
                            <label className="flex items-center gap-2 text-sm text-gray-500">
                                Per page
                                <select
                                    value={limit}
                                    onChange={(event) => {
                                        setLimit(Number(event.target.value));
                                        setPage(1);
                                    }}
                                    className="rounded-lg border border-indigo-100 bg-[#F8F7FF]/60 px-2.5 py-1.5 text-sm text-gray-700 outline-none transition focus:border-[#3730A3] focus:bg-white focus:ring-2 focus:ring-indigo-100"
                                >
                                    <option value={10}>10</option>
                                    <option value={20}>20</option>
                                    <option value={50}>50</option>
                                </select>
                            </label>
                            <div className="flex items-center gap-2">
                                <button
                                    onClick={() =>
                                        setPage((value) => Math.max(1, value - 1))
                                    }
                                    disabled={currentPage <= 1}
                                    aria-label="Previous page"
                                    className="rounded-lg border border-indigo-100 bg-white p-2 text-[#3730A3] transition hover:bg-indigo-50 disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                    <ChevronLeft size={18} />
                                </button>
                                <span className="text-sm text-gray-600">
                                    Page {currentPage} of {totalPages}
                                </span>
                                <button
                                    onClick={() =>
                                        setPage((value) =>
                                            Math.min(totalPages, value + 1)
                                        )
                                    }
                                    disabled={currentPage >= totalPages}
                                    aria-label="Next page"
                                    className="rounded-lg border border-indigo-100 bg-white p-2 text-[#3730A3] transition hover:bg-indigo-50 disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                    <ChevronRight size={18} />
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </SectionCard>

            {deleteTarget && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
                    onClick={() => !deleting && setDeleteTarget(null)}
                >
                    <div
                        className="w-full max-w-md rounded-2xl border border-indigo-100 bg-white p-6 shadow-xl"
                        onClick={(event) => event.stopPropagation()}
                    >
                        <div className="flex items-start gap-3">
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-100 text-red-600">
                                <AlertCircle size={20} />
                            </div>
                            <div className="min-w-0">
                                <h3 className="text-lg font-bold text-[#1F2937]">
                                    Delete Exam?
                                </h3>
                                <p className="mt-2 text-sm leading-relaxed text-gray-500">
                                    &quot;{deleteTarget.name}&quot; will be permanently removed.
                                    Exams with submitted marks cannot be deleted.
                                </p>
                            </div>
                        </div>
                        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                            <button
                                onClick={() => setDeleteTarget(null)}
                                disabled={deleting}
                                className={`${secondaryButtonClassName} w-full sm:w-auto`}
                            >
                                Cancel
                            </button>
                            <button
                                onClick={handleDelete}
                                disabled={deleting}
                                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
                            >
                                {deleting && (
                                    <Loader2 size={15} className="animate-spin" />
                                )}
                                {deleting ? "Deleting..." : "Delete"}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
