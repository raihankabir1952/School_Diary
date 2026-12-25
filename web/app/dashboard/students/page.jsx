"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
    ChevronLeft,
    ChevronRight,
    Eye,
    Loader2,
    Pencil,
    Plus,
    RotateCcw,
    Search,
    Users,
} from "lucide-react";
import { toast } from "sonner";
import { Badge, SectionCard } from "@/components/dashboard/widgets";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

const inputClassName =
    "w-full rounded-lg border border-gray-300 px-4 py-3 text-sm text-gray-700 outline-none transition focus:border-[#3730A3] focus:ring-2 focus:ring-indigo-100";

// Account Status Badge Colors
const accountStatusStyles = {
    ACTIVE: "bg-emerald-100 text-emerald-700",
    INACTIVE: "bg-red-100 text-red-700",
};

// Student Initials (avatar fallback)
const getInitials = (name = "") =>
    name
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((part) => part.charAt(0).toUpperCase())
        .join("") || "?";

export default function AllStudentsPage() {
    const [students, setStudents] = useState([]);
    const [pagination, setPagination] = useState({
        page: 1,
        limit: 10,
        total: 0,
        totalPages: 1,
    });
    const [filterOptions, setFilterOptions] = useState({ classes: [], sections: [] });

    const [searchInput, setSearchInput] = useState("");
    const [appliedSearch, setAppliedSearch] = useState("");
    const [classFilter, setClassFilter] = useState("");
    const [sectionFilter, setSectionFilter] = useState("");
    const [statusFilter, setStatusFilter] = useState("");
    const [page, setPage] = useState(1);
    const [limit, setLimit] = useState(10);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const hasActiveFilters =
        appliedSearch || classFilter || sectionFilter || statusFilter;

    // Fetch students (server-side search, filters, and pagination)
    useEffect(() => {
        let cancelled = false;

        const fetchStudents = async () => {
            try {
                setLoading(true);
                setError(null);

                const params = new URLSearchParams({
                    page: String(page),
                    limit: String(limit),
                });

                if (appliedSearch.trim()) params.set("search", appliedSearch.trim());
                if (classFilter) params.set("className", classFilter);
                if (sectionFilter) params.set("sectionName", sectionFilter);
                if (statusFilter) params.set("accountStatus", statusFilter);

                const response = await fetch(`${API_URL}/api/students?${params}`, {
                    credentials: "include",
                });

                const result = await response.json();

                if (!response.ok) {
                    throw new Error(result.message || "Failed to fetch students.");
                }

                if (cancelled) return;

                setStudents(result.data?.students || []);
                setPagination(
                    result.data?.pagination || { page: 1, limit, total: 0, totalPages: 1 }
                );
                setFilterOptions(
                    result.data?.filters || { classes: [], sections: [] }
                );
            } catch (err) {
                if (cancelled) return;
                setError(err.message);
                setStudents([]);
                toast.error(err.message);
            } finally {
                if (!cancelled) setLoading(false);
            }
        };

        fetchStudents();

        return () => {
            cancelled = true;
        };
    }, [appliedSearch, classFilter, sectionFilter, statusFilter, page, limit]);

    // Search Submit (button or Enter key)
    const handleSearch = (e) => {
        e.preventDefault();
        setAppliedSearch(searchInput);
        setPage(1);
    };

    // Reset Filters
    const handleResetFilters = () => {
        setSearchInput("");
        setAppliedSearch("");
        setClassFilter("");
        setSectionFilter("");
        setStatusFilter("");
        setPage(1);
    };

    const rangeStart = pagination.total === 0 ? 0 : (page - 1) * limit + 1;
    const rangeEnd = Math.min(page * limit, pagination.total);

    return (
        <div className="space-y-6">
            {/* Page Header */}
            <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                    <h2 className="text-2xl font-bold text-gray-900 sm:text-3xl">
                        All Students
                    </h2>
                    <p className="mt-2 text-sm text-gray-500 sm:text-base">
                        View, search, and manage student records.
                    </p>
                </div>
                <Link
                    href="/dashboard/students/add"
                    className="flex items-center gap-2 rounded-lg bg-[#3730A3] px-4 py-2.5 text-sm font-medium text-white transition hover:bg-indigo-800"
                >
                    <Plus className="h-4 w-4" />
                    Add New Student
                </Link>
            </div>

            {/* Search & Filters */}
            <SectionCard title="Search & Filters" subtitle="Filter students by name, ID, class, section, or status.">
                <form onSubmit={handleSearch} className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
                    <div className="relative xl:col-span-2">
                        <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                        <input
                            type="text"
                            value={searchInput}
                            onChange={(e) => setSearchInput(e.target.value)}
                            placeholder="Search by name or student ID"
                            className={`${inputClassName} pl-11`}
                        />
                    </div>

                    <select
                        value={classFilter}
                        onChange={(e) => {
                            setClassFilter(e.target.value);
                            setPage(1);
                        }}
                        aria-label="Filter by class"
                        className={inputClassName}
                    >
                        <option value="">All Classes</option>
                        {filterOptions.classes.map((className) => (
                            <option key={className} value={className}>
                                Class {className}
                            </option>
                        ))}
                    </select>

                    <select
                        value={sectionFilter}
                        onChange={(e) => {
                            setSectionFilter(e.target.value);
                            setPage(1);
                        }}
                        aria-label="Filter by section"
                        className={inputClassName}
                    >
                        <option value="">All Sections</option>
                        {filterOptions.sections.map((sectionName) => (
                            <option key={sectionName} value={sectionName}>
                                Section {sectionName}
                            </option>
                        ))}
                    </select>

                    <div className="flex gap-3">
                        <select
                            value={statusFilter}
                            onChange={(e) => {
                                setStatusFilter(e.target.value);
                                setPage(1);
                            }}
                            aria-label="Filter by account status"
                            className={inputClassName}
                        >
                            <option value="">All Statuses</option>
                            <option value="ACTIVE">ACTIVE</option>
                            <option value="INACTIVE">INACTIVE</option>
                        </select>

                        <button
                            type="submit"
                            className="flex shrink-0 items-center gap-2 rounded-lg bg-[#3730A3] px-4 py-2.5 text-sm font-medium text-white transition hover:bg-indigo-800"
                        >
                            <Search className="h-4 w-4" />
                            Search
                        </button>
                    </div>
                </form>

                {hasActiveFilters && (
                    <div className="mt-4 flex justify-end">
                        <button
                            type="button"
                            onClick={handleResetFilters}
                            className="flex items-center gap-2 rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50"
                        >
                            <RotateCcw className="h-4 w-4" />
                            Reset Filters
                        </button>
                    </div>
                )}
            </SectionCard>

            {/* Students Table */}
            <SectionCard
                title="Students"
                subtitle={
                    loading
                        ? "Loading students..."
                        : `${pagination.total} student${pagination.total === 1 ? "" : "s"} found`
                }
            >
                {loading ? (
                    <div className="flex items-center justify-center gap-2 py-12 text-sm text-gray-500">
                        <Loader2 className="h-6 w-6 animate-spin text-[#3730A3]" />
                        Loading students...
                    </div>
                ) : error ? (
                    <div className="flex flex-col items-center px-4 py-10 text-center">
                        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-red-100 text-red-600">
                            <Users size={22} />
                        </div>
                        <h4 className="mt-4 text-sm font-semibold text-gray-800">
                            Failed to load students
                        </h4>
                        <p className="mt-1 max-w-md text-sm text-gray-500">{error}</p>
                    </div>
                ) : students.length === 0 ? (
                    <div className="flex flex-col items-center px-4 py-10 text-center">
                        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-indigo-100 text-[#3730A3]">
                            <Users size={22} />
                        </div>
                        <h4 className="mt-4 text-sm font-semibold text-gray-800">
                            No students found
                        </h4>
                        <p className="mt-1 max-w-md text-sm text-gray-500">
                            {hasActiveFilters
                                ? "No students match the current search and filters."
                                : "No student records are available yet."}
                        </p>
                        {hasActiveFilters && (
                            <button
                                type="button"
                                onClick={handleResetFilters}
                                className="mt-4 flex items-center gap-2 rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50"
                            >
                                <RotateCcw className="h-4 w-4" />
                                Reset Filters
                            </button>
                        )}
                    </div>
                ) : (
                    <>
                        <div className="overflow-x-auto">
                            <table className="w-full min-w-[880px] text-left">
                                <thead>
                                    <tr className="border-b border-indigo-50 text-xs font-semibold uppercase tracking-wide text-gray-400">
                                        <th className="pb-3 pr-4 font-semibold">Student</th>
                                        <th className="pb-3 pr-4 font-semibold">Student ID</th>
                                        <th className="pb-3 pr-4 font-semibold">Class</th>
                                        <th className="pb-3 pr-4 font-semibold">Section</th>
                                        <th className="pb-3 pr-4 font-semibold">Roll</th>
                                        <th className="pb-3 pr-4 font-semibold">Academic Year</th>
                                        <th className="pb-3 pr-4 font-semibold">Account Status</th>
                                        <th className="pb-3 font-semibold">Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {students.map((student) => (
                                        <tr
                                            key={student.studentId}
                                            className="border-b border-indigo-50 last:border-b-0"
                                        >
                                            <td className="py-3 pr-4">
                                                <div className="flex items-center gap-3">
                                                    {student.image ? (
                                                        <img
                                                            src={student.image}
                                                            alt={student.name}
                                                            className="h-10 w-10 shrink-0 rounded-full object-cover"
                                                        />
                                                    ) : (
                                                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-sm font-bold text-[#3730A3]">
                                                            {getInitials(student.name)}
                                                        </div>
                                                    )}
                                                    <span className="font-medium text-gray-800">
                                                        {student.name || "Not provided"}
                                                    </span>
                                                </div>
                                            </td>
                                            <td className="whitespace-nowrap py-3 pr-4 text-sm text-gray-600">
                                                {student.studentId || "—"}
                                            </td>
                                            <td className="whitespace-nowrap py-3 pr-4 text-sm text-gray-600">
                                                {student.className || "—"}
                                            </td>
                                            <td className="whitespace-nowrap py-3 pr-4 text-sm text-gray-600">
                                                {student.sectionName || "—"}
                                            </td>
                                            <td className="whitespace-nowrap py-3 pr-4 text-sm text-gray-600">
                                                {student.rollNumber || "—"}
                                            </td>
                                            <td className="whitespace-nowrap py-3 pr-4 text-sm text-gray-600">
                                                {student.academicYear || "—"}
                                            </td>
                                            <td className="whitespace-nowrap py-3 pr-4">
                                                <Badge
                                                    className={
                                                        accountStatusStyles[student.accountStatus] ||
                                                        "bg-gray-100 text-gray-600"
                                                    }
                                                >
                                                    {student.accountStatus || "Not provided"}
                                                </Badge>
                                            </td>
                                            <td className="whitespace-nowrap py-3">
                                                <div className="flex items-center gap-1">
                                                    <Link
                                                        href={`/dashboard/students/${student.studentId}`}
                                                        aria-label={`View ${student.name} details`}
                                                        title="View Details"
                                                        className="rounded-lg p-2 text-[#3730A3] transition hover:bg-indigo-50"
                                                    >
                                                        <Eye size={18} />
                                                    </Link>
                                                    <Link
                                                        href={`/dashboard/students/${student.studentId}/edit`}
                                                        aria-label={`Edit ${student.name}`}
                                                        title="Edit"
                                                        className="rounded-lg p-2 text-[#3730A3] transition hover:bg-indigo-50"
                                                    >
                                                        <Pencil size={18} />
                                                    </Link>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        {/* Pagination */}
                        <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
                            <p className="text-sm text-gray-500">
                                Showing {rangeStart}–{rangeEnd} of {pagination.total} students
                            </p>

                            <div className="flex items-center gap-3">
                                <label className="flex items-center gap-2 text-sm text-gray-500">
                                    Per page
                                    <select
                                        value={limit}
                                        onChange={(e) => {
                                            setLimit(Number(e.target.value));
                                            setPage(1);
                                        }}
                                        className="rounded-lg border border-gray-300 px-2 py-1.5 text-sm text-gray-700 outline-none focus:border-[#3730A3]"
                                    >
                                        <option value={10}>10</option>
                                        <option value={20}>20</option>
                                        <option value={50}>50</option>
                                    </select>
                                </label>

                                <button
                                    type="button"
                                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                                    disabled={page <= 1}
                                    aria-label="Previous page"
                                    className="rounded-lg border border-gray-300 p-2 text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                    <ChevronLeft size={18} />
                                </button>
                                <span className="text-sm text-gray-600">
                                    Page {pagination.page} of {pagination.totalPages}
                                </span>
                                <button
                                    type="button"
                                    onClick={() =>
                                        setPage((p) => Math.min(pagination.totalPages, p + 1))
                                    }
                                    disabled={page >= pagination.totalPages}
                                    aria-label="Next page"
                                    className="rounded-lg border border-gray-300 p-2 text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                    <ChevronRight size={18} />
                                </button>
                            </div>
                        </div>
                    </>
                )}
            </SectionCard>
        </div>
    );
}
