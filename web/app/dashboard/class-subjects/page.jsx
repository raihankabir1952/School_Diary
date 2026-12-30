"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
    AlertCircle,
    BookOpen,
    ChevronLeft,
    ChevronRight,
    Link2,
    Loader2,
    RotateCcw,
    Search,
} from "lucide-react";
import { toast } from "sonner";
import { Badge, SectionCard } from "@/components/dashboard/widgets";

const API_URL =
  typeof window === "undefined" ? process.env.NEXT_PUBLIC_API_URL : "";

const inputClassName =
    "w-full rounded-xl border border-indigo-100 bg-[#F8F7FF]/60 px-4 py-2.5 text-sm text-gray-800 outline-none transition placeholder:text-gray-400 focus:border-[#3730A3] focus:bg-white focus:ring-2 focus:ring-indigo-100 disabled:cursor-not-allowed disabled:opacity-60";

const secondaryButtonClassName =
    "inline-flex items-center justify-center gap-2 rounded-xl border border-indigo-100 bg-white px-4 py-2.5 text-sm font-semibold text-[#3730A3] transition hover:bg-indigo-50 disabled:cursor-not-allowed disabled:opacity-60";

// Class Status Badge Colors
const statusStyles = {
    ACTIVE: "bg-emerald-100 text-emerald-700",
    INACTIVE: "bg-red-100 text-red-700",
};

export default function ClassSubjectsOverviewPage() {
    const [classes, setClasses] = useState([]);
    const [subjects, setSubjects] = useState([]);
    const [assignmentsByClassId, setAssignmentsByClassId] = useState({});

    const [searchInput, setSearchInput] = useState("");
    const [debouncedSearch, setDebouncedSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("");
    const [assignmentFilter, setAssignmentFilter] = useState("");
    const [subjectFilter, setSubjectFilter] = useState("");

    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    // Debounce the search input (300ms)
    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearch(searchInput);
        }, 300);

        return () => clearTimeout(timer);
    }, [searchInput]);

    // Load classes (including inactive), active subjects for the
    // filter dropdown, and each class's assignments in parallel.
    // Note: there is no bulk class-subjects endpoint yet, so the
    // per-class requests are issued together with Promise.all.
    useEffect(() => {
        let cancelled = false;

        const fetchOverviewData = async () => {
            try {
                setLoading(true);
                setError(null);

                const [classesResponse, subjectsResponse] = await Promise.all([
                    fetch(`${API_URL}/api/academics/classes?includeInactive=true`, {
                        credentials: "include",
                    }),
                    fetch(`${API_URL}/api/academics/subjects`, {
                        credentials: "include",
                    }),
                ]);

                const classesResult = await classesResponse.json();
                const subjectsResult = await subjectsResponse.json();

                if (!classesResponse.ok) {
                    throw new Error(classesResult.message || "Failed to fetch classes.");
                }

                if (!subjectsResponse.ok) {
                    throw new Error(subjectsResult.message || "Failed to fetch subjects.");
                }

                const classList = classesResult.data || [];

                const assignmentEntries = await Promise.all(
                    classList.map(async (cls) => {
                        const response = await fetch(
                            `${API_URL}/api/academics/classes/${cls.classId}/subjects`,
                            { credentials: "include" }
                        );
                        const result = await response.json();

                        if (!response.ok) {
                            throw new Error(
                                result.message ||
                                    `Failed to fetch subjects for ${cls.name}.`
                            );
                        }

                        return [cls.classId, result.data?.assignments || []];
                    })
                );

                if (cancelled) return;

                setClasses(classList);
                setSubjects(subjectsResult.data || []);
                setAssignmentsByClassId(Object.fromEntries(assignmentEntries));
            } catch (err) {
                if (cancelled) return;
                setError(err.message);
                toast.error(err.message);
            } finally {
                if (!cancelled) setLoading(false);
            }
        };

        fetchOverviewData();

        return () => {
            cancelled = true;
        };
    }, []);

    // Build one overview row per class with its ACTIVE assigned subjects
    const rows = classes.map((cls) => {
        const activeSubjects = (assignmentsByClassId[cls.classId] || []).filter(
            (assignment) =>
                assignment.status === "ACTIVE" && assignment.subjectStatus === "ACTIVE"
        );

        return { ...cls, activeSubjects };
    });

    // Apply all filters together
    const filteredRows = rows.filter((row) => {
        if (
            debouncedSearch.trim() &&
            !row.name.toLowerCase().includes(debouncedSearch.trim().toLowerCase())
        ) {
            return false;
        }

        if (statusFilter && row.status !== statusFilter) {
            return false;
        }

        if (assignmentFilter === "HAS" && row.activeSubjects.length === 0) {
            return false;
        }

        if (assignmentFilter === "NO" && row.activeSubjects.length > 0) {
            return false;
        }

        if (
            subjectFilter &&
            !row.activeSubjects.some((a) => a.subjectId === subjectFilter)
        ) {
            return false;
        }

        return true;
    });

    // Client-side pagination (clamped so an invalid page never renders empty)
    const totalPages = Math.max(1, Math.ceil(filteredRows.length / pageSize));
    const effectivePage = Math.min(page, totalPages);
    const paginatedRows = filteredRows.slice(
        (effectivePage - 1) * pageSize,
        effectivePage * pageSize
    );
    const rangeStart = filteredRows.length === 0 ? 0 : (effectivePage - 1) * pageSize + 1;
    const rangeEnd = Math.min(effectivePage * pageSize, filteredRows.length);

    const hasActiveFilters =
        debouncedSearch.trim() || statusFilter || assignmentFilter || subjectFilter;

    const handleResetFilters = () => {
        setSearchInput("");
        setDebouncedSearch("");
        setStatusFilter("");
        setAssignmentFilter("");
        setSubjectFilter("");
        setPage(1);
    };

    return (
        <div className="space-y-6">
            {/* Page Header */}
            <div>
                <h2 className="text-2xl font-bold tracking-tight text-[#1F2937] sm:text-3xl">
                    Class-wise Subject Overview
                </h2>
                <p className="mt-1.5 text-sm leading-relaxed text-gray-500 sm:text-base">
                    See which subjects are assigned to each class at a glance.
                </p>
            </div>

            {/* Search & Filters */}
            <SectionCard
                title="Search & Filters"
                subtitle="Filter classes by name, status, subject assignment, or subject."
            >
                <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
                    <div className="relative w-full sm:min-w-[220px] sm:flex-1">
                        <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                        <input
                            type="text"
                            value={searchInput}
                            onChange={(e) => {
                                setSearchInput(e.target.value);
                                setPage(1);
                            }}
                            placeholder="Search by class name"
                            className={`${inputClassName} pl-11`}
                        />
                    </div>

                    <div className="w-full sm:w-auto sm:min-w-[160px] sm:flex-1">
                        <select
                            value={statusFilter}
                            onChange={(e) => {
                                setStatusFilter(e.target.value);
                                setPage(1);
                            }}
                            aria-label="Filter by class status"
                            className={inputClassName}
                        >
                            <option value="">All Statuses</option>
                            <option value="ACTIVE">Active</option>
                            <option value="INACTIVE">Inactive</option>
                        </select>
                    </div>

                    <div className="w-full sm:w-auto sm:min-w-[160px] sm:flex-1">
                        <select
                            value={assignmentFilter}
                            onChange={(e) => {
                                setAssignmentFilter(e.target.value);
                                setPage(1);
                            }}
                            aria-label="Filter by subject assignment"
                            className={inputClassName}
                        >
                            <option value="">All Classes</option>
                            <option value="HAS">Has Subjects</option>
                            <option value="NO">No Subjects</option>
                        </select>
                    </div>

                    <div className="w-full sm:w-auto sm:min-w-[160px] sm:flex-1">
                        <select
                            value={subjectFilter}
                            onChange={(e) => {
                                setSubjectFilter(e.target.value);
                                setPage(1);
                            }}
                            aria-label="Filter by subject"
                            className={inputClassName}
                        >
                            <option value="">All Subjects</option>
                            {subjects.map((subject) => (
                                <option key={subject.subjectId} value={subject.subjectId}>
                                    {subject.name}
                                </option>
                            ))}
                        </select>
                    </div>
                </div>

                {hasActiveFilters && (
                    <div className="mt-4 flex justify-end">
                        <button
                            type="button"
                            onClick={handleResetFilters}
                            className={`${secondaryButtonClassName} w-full sm:w-auto`}
                        >
                            <RotateCcw className="h-4 w-4" />
                            Clear Filters
                        </button>
                    </div>
                )}
            </SectionCard>

            {/* Overview Table */}
            <SectionCard
                title="Class-wise Subjects"
                subtitle={
                    loading
                        ? "Loading classes..."
                        : `${filteredRows.length} class${filteredRows.length === 1 ? "" : "es"} found`
                }
            >
                {loading ? (
                    <div className="flex flex-col items-center justify-center gap-3 py-12 text-sm text-gray-500">
                        <Loader2 className="h-6 w-6 animate-spin text-[#3730A3]" />
                        <span>Loading class subjects...</span>
                    </div>
                ) : error ? (
                    <div className="flex flex-col items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-700 sm:flex-row sm:items-center sm:p-6">
                        <AlertCircle className="h-5 w-5 shrink-0" />
                        <div className="min-w-0">
                            <h4 className="font-semibold text-red-800">
                                Failed to load class subjects
                            </h4>
                            <p className="mt-1 break-words text-red-700">{error}</p>
                        </div>
                    </div>
                ) : filteredRows.length === 0 ? (
                    <div className="flex flex-col items-center rounded-2xl border border-dashed border-indigo-200 bg-white/70 px-5 py-10 text-center">
                        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-indigo-100 text-[#3730A3]">
                            <BookOpen size={22} />
                        </div>
                        <h4 className="mt-4 text-sm font-semibold text-[#1F2937]">
                            No classes found
                        </h4>
                        <p className="mt-1 max-w-md text-sm leading-relaxed text-gray-500">
                            {hasActiveFilters
                                ? "No classes match the current search and filters."
                                : "No classes are available yet."}
                        </p>
                        {hasActiveFilters && (
                            <button
                                type="button"
                                onClick={handleResetFilters}
                                className={`${secondaryButtonClassName} mt-4 w-full sm:w-auto`}
                            >
                                <RotateCcw className="h-4 w-4" />
                                Clear Filters
                            </button>
                        )}
                    </div>
                ) : (
                    <>
                        <div className="overflow-x-auto rounded-xl border border-indigo-100/70">
                            <table className="w-full min-w-[860px] text-left text-sm">
                                <thead className="bg-[#F8F7FF] text-xs uppercase tracking-wide text-gray-500">
                                    <tr>
                                        <th className="px-4 py-3 font-semibold">Class</th>
                                        <th className="px-4 py-3 font-semibold">Grade Level</th>
                                        <th className="px-4 py-3 font-semibold">Assigned Subjects</th>
                                        <th className="px-4 py-3 font-semibold">Total Subjects</th>
                                        <th className="px-4 py-3 font-semibold">Status</th>
                                        <th className="px-4 py-3 font-semibold">Action</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-indigo-50">
                                    {paginatedRows.map((row) => (
                                        <tr key={row.classId} className="transition hover:bg-indigo-50/30">
                                            <td className="whitespace-nowrap px-4 py-3 align-middle font-semibold text-gray-800">
                                                {row.name}
                                            </td>
                                            <td className="whitespace-nowrap px-4 py-3 align-middle text-gray-600">
                                                {row.gradeLevel ?? "—"}
                                            </td>
                                            <td className="px-4 py-3 align-middle">
                                                {row.activeSubjects.length === 0 ? (
                                                    <span className="text-sm text-gray-400">
                                                        No subjects assigned
                                                    </span>
                                                ) : (
                                                    <div className="flex max-w-[420px] flex-wrap gap-1.5">
                                                        {row.activeSubjects.map((assignment) => (
                                                            <Badge
                                                                key={assignment.classSubjectId}
                                                                className="bg-indigo-50 text-[#3730A3]"
                                                            >
                                                                {assignment.subjectName || assignment.subjectId}
                                                            </Badge>
                                                        ))}
                                                    </div>
                                                )}
                                            </td>
                                            <td className="whitespace-nowrap px-4 py-3 align-middle font-semibold text-gray-800">
                                                {row.activeSubjects.length}
                                            </td>
                                            <td className="whitespace-nowrap px-4 py-3 align-middle">
                                                <Badge className={statusStyles[row.status] || "bg-gray-100 text-gray-600"}>
                                                    {row.status || "Not provided"}
                                                </Badge>
                                            </td>
                                            <td className="whitespace-nowrap px-4 py-3 align-middle">
                                                <Link
                                                    href="/dashboard/subjects"
                                                    title="Manage subject assignments on the Subjects page"
                                                    className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold text-[#3730A3] transition hover:bg-indigo-50"
                                                >
                                                    <Link2 size={14} />
                                                    Manage
                                                </Link>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        {/* Pagination */}
                        <div className="mt-6 flex flex-col gap-4 border-t border-indigo-50 pt-4 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
                            <p className="text-sm text-gray-500">
                                Showing {rangeStart}–{rangeEnd} of {filteredRows.length} classes
                            </p>

                            <div className="flex flex-wrap items-center gap-3">
                                <label className="flex items-center gap-2 text-sm text-gray-500">
                                    Per page
                                    <select
                                        value={pageSize}
                                        onChange={(e) => {
                                            setPageSize(Number(e.target.value));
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
                                        type="button"
                                        onClick={() => setPage((p) => Math.max(1, p - 1))}
                                        disabled={effectivePage <= 1}
                                        aria-label="Previous page"
                                        className="rounded-lg border border-indigo-100 bg-white p-2 text-[#3730A3] transition hover:bg-indigo-50 disabled:cursor-not-allowed disabled:opacity-50"
                                    >
                                        <ChevronLeft size={18} />
                                    </button>
                                    <span className="text-sm text-gray-600">
                                        Page {effectivePage} of {totalPages}
                                    </span>
                                    <button
                                        type="button"
                                        onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                                        disabled={effectivePage >= totalPages}
                                        aria-label="Next page"
                                        className="rounded-lg border border-indigo-100 bg-white p-2 text-[#3730A3] transition hover:bg-indigo-50 disabled:cursor-not-allowed disabled:opacity-50"
                                    >
                                        <ChevronRight size={18} />
                                    </button>
                                </div>
                            </div>
                        </div>
                    </>
                )}
            </SectionCard>
        </div>
    );
}
