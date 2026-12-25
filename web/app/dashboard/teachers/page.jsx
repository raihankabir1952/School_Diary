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
    School,
    Search,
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

// Teacher Initials (avatar fallback)
const getInitials = (name = "") =>
    name
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((part) => part.charAt(0).toUpperCase())
        .join("") || "?";

const joinList = (values) =>
    Array.isArray(values) && values.length > 0 ? values.join(", ") : "—";

export default function AllTeachersPage() {
    const [teachers, setTeachers] = useState([]);
    const [pagination, setPagination] = useState({
        page: 1,
        limit: 10,
        total: 0,
        totalPages: 1,
    });
    const [filterOptions, setFilterOptions] = useState({
        designations: [],
        classes: [],
        sections: [],
    });

    const [searchInput, setSearchInput] = useState("");
    const [appliedSearch, setAppliedSearch] = useState("");
    const [designationFilter, setDesignationFilter] = useState("");
    const [classFilter, setClassFilter] = useState("");
    const [sectionFilter, setSectionFilter] = useState("");
    const [statusFilter, setStatusFilter] = useState("");
    const [page, setPage] = useState(1);
    const [limit, setLimit] = useState(10);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const hasActiveFilters =
        appliedSearch || designationFilter || classFilter || sectionFilter || statusFilter;

    // Fetch teachers (server-side search, filters, and pagination)
    useEffect(() => {
        let cancelled = false;

        const fetchTeachers = async () => {
            try {
                setLoading(true);
                setError(null);

                const params = new URLSearchParams({
                    page: String(page),
                    limit: String(limit),
                });

                if (appliedSearch.trim()) params.set("search", appliedSearch.trim());
                if (designationFilter) params.set("designation", designationFilter);
                if (classFilter) params.set("className", classFilter);
                if (sectionFilter) params.set("sectionName", sectionFilter);
                if (statusFilter) params.set("accountStatus", statusFilter);

                const response = await fetch(`${API_URL}/api/teachers?${params}`, {
                    credentials: "include",
                });

                const result = await response.json();

                if (!response.ok) {
                    throw new Error(result.message || "Failed to fetch teachers.");
                }

                if (cancelled) return;

                setTeachers(result.data?.teachers || []);
                setPagination(
                    result.data?.pagination || { page: 1, limit, total: 0, totalPages: 1 }
                );
                setFilterOptions(
                    result.data?.filters || { designations: [], classes: [], sections: [] }
                );
            } catch (err) {
                if (cancelled) return;
                setError(err.message);
                setTeachers([]);
                toast.error(err.message);
            } finally {
                if (!cancelled) setLoading(false);
            }
        };

        fetchTeachers();

        return () => {
            cancelled = true;
        };
    }, [appliedSearch, designationFilter, classFilter, sectionFilter, statusFilter, page, limit]);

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
        setDesignationFilter("");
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
                        All Teachers
                    </h2>
                    <p className="mt-2 text-sm text-gray-500 sm:text-base">
                        View, search, and manage teacher records.
                    </p>
                </div>
                <Link
                    href="/dashboard/teachers/add"
                    className="flex items-center gap-2 rounded-lg bg-[#3730A3] px-4 py-2.5 text-sm font-medium text-white transition hover:bg-indigo-800"
                >
                    <Plus className="h-4 w-4" />
                    Add New Teacher
                </Link>
            </div>

            {/* Search & Filters */}
            <SectionCard title="Search & Filters" subtitle="Filter teachers by name, ID, designation, class, section, or status.">
                <form onSubmit={handleSearch} className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                    <div className="relative">
                        <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                        <input
                            type="text"
                            value={searchInput}
                            onChange={(e) => setSearchInput(e.target.value)}
                            placeholder="Search by name or teacher ID"
                            className={`${inputClassName} pl-11`}
                        />
                    </div>

                    <select
                        value={designationFilter}
                        onChange={(e) => {
                            setDesignationFilter(e.target.value);
                            setPage(1);
                        }}
                        aria-label="Filter by designation"
                        className={inputClassName}
                    >
                        <option value="">All Designations</option>
                        {filterOptions.designations.map((designation) => (
                            <option key={designation} value={designation}>
                                {designation}
                            </option>
                        ))}
                    </select>

                    <select
                        value={classFilter}
                        onChange={(e) => {
                            setClassFilter(e.target.value);
                            setPage(1);
                        }}
                        aria-label="Filter by assigned class"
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
                        aria-label="Filter by assigned section"
                        className={inputClassName}
                    >
                        <option value="">All Sections</option>
                        {filterOptions.sections.map((sectionName) => (
                            <option key={sectionName} value={sectionName}>
                                Section {sectionName}
                            </option>
                        ))}
                    </select>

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

                    <div className="flex gap-3">
                        <button
                            type="submit"
                            className="flex items-center gap-2 rounded-lg bg-[#3730A3] px-4 py-2.5 text-sm font-medium text-white transition hover:bg-indigo-800"
                        >
                            <Search className="h-4 w-4" />
                            Search
                        </button>
                        {hasActiveFilters && (
                            <button
                                type="button"
                                onClick={handleResetFilters}
                                className="flex items-center gap-2 rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50"
                            >
                                <RotateCcw className="h-4 w-4" />
                                Clear Filters
                            </button>
                        )}
                    </div>
                </form>
            </SectionCard>

            {/* Teachers Table */}
            <SectionCard
                title="Teachers"
                subtitle={
                    loading
                        ? "Loading teachers..."
                        : `${pagination.total} teacher${pagination.total === 1 ? "" : "s"} found`
                }
            >
                {loading ? (
                    <div className="flex items-center justify-center gap-2 py-12 text-sm text-gray-500">
                        <Loader2 className="h-6 w-6 animate-spin text-[#3730A3]" />
                        Loading teachers...
                    </div>
                ) : error ? (
                    <div className="flex flex-col items-center px-4 py-10 text-center">
                        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-red-100 text-red-600">
                            <School size={22} />
                        </div>
                        <h4 className="mt-4 text-sm font-semibold text-gray-800">
                            Failed to load teachers
                        </h4>
                        <p className="mt-1 max-w-md text-sm text-gray-500">{error}</p>
                    </div>
                ) : teachers.length === 0 ? (
                    <div className="flex flex-col items-center px-4 py-10 text-center">
                        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-indigo-100 text-[#3730A3]">
                            <School size={22} />
                        </div>
                        <h4 className="mt-4 text-sm font-semibold text-gray-800">
                            No teachers found
                        </h4>
                        <p className="mt-1 max-w-md text-sm text-gray-500">
                            {hasActiveFilters
                                ? "No teachers match the current search and filters."
                                : "No teacher records are available yet."}
                        </p>
                        {hasActiveFilters && (
                            <button
                                type="button"
                                onClick={handleResetFilters}
                                className="mt-4 flex items-center gap-2 rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50"
                            >
                                <RotateCcw className="h-4 w-4" />
                                Clear Filters
                            </button>
                        )}
                    </div>
                ) : (
                    <>
                        <div className="overflow-x-auto">
                            <table className="w-full min-w-[960px] text-left">
                                <thead>
                                    <tr className="border-b border-indigo-50 text-xs font-semibold uppercase tracking-wide text-gray-400">
                                        <th className="pb-3 pr-4 font-semibold">Teacher</th>
                                        <th className="pb-3 pr-4 font-semibold">Teacher ID</th>
                                        <th className="pb-3 pr-4 font-semibold">Designation</th>
                                        <th className="pb-3 pr-4 font-semibold">Phone</th>
                                        <th className="pb-3 pr-4 font-semibold">Assigned Classes</th>
                                        <th className="pb-3 pr-4 font-semibold">Assigned Subjects</th>
                                        <th className="pb-3 pr-4 font-semibold">Account Status</th>
                                        <th className="pb-3 font-semibold">Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {teachers.map((teacher) => (
                                        <tr
                                            key={teacher.teacherId}
                                            className="border-b border-indigo-50 last:border-b-0"
                                        >
                                            <td className="py-3 pr-4">
                                                <div className="flex items-center gap-3">
                                                    {teacher.image ? (
                                                        <img
                                                            src={teacher.image}
                                                            alt={teacher.name}
                                                            className="h-10 w-10 shrink-0 rounded-full object-cover"
                                                        />
                                                    ) : (
                                                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-amber-100 text-sm font-bold text-amber-700">
                                                            {getInitials(teacher.name)}
                                                        </div>
                                                    )}
                                                    <span className="font-medium text-gray-800">
                                                        {teacher.name || "Not provided"}
                                                    </span>
                                                </div>
                                            </td>
                                            <td className="whitespace-nowrap py-3 pr-4 text-sm text-gray-600">
                                                {teacher.teacherId || "—"}
                                            </td>
                                            <td className="whitespace-nowrap py-3 pr-4 text-sm text-gray-600">
                                                {teacher.designation || "—"}
                                            </td>
                                            <td className="whitespace-nowrap py-3 pr-4 text-sm text-gray-600">
                                                {teacher.phone || "—"}
                                            </td>
                                            <td className="max-w-[180px] py-3 pr-4 text-sm text-gray-600">
                                                {joinList(teacher.assignedClasses)}
                                            </td>
                                            <td className="max-w-[200px] py-3 pr-4 text-sm text-gray-600">
                                                {joinList(teacher.assignedSubjects)}
                                            </td>
                                            <td className="whitespace-nowrap py-3 pr-4">
                                                <Badge
                                                    className={
                                                        accountStatusStyles[teacher.accountStatus] ||
                                                        "bg-gray-100 text-gray-600"
                                                    }
                                                >
                                                    {teacher.accountStatus || "Not provided"}
                                                </Badge>
                                            </td>
                                            <td className="whitespace-nowrap py-3">
                                                <div className="flex items-center gap-1">
                                                    <Link
                                                        href={`/dashboard/teachers/${teacher.teacherId}`}
                                                        aria-label={`View ${teacher.name} details`}
                                                        title="View Details"
                                                        className="rounded-lg p-2 text-[#3730A3] transition hover:bg-indigo-50"
                                                    >
                                                        <Eye size={18} />
                                                    </Link>
                                                    <Link
                                                        href={`/dashboard/teachers/${teacher.teacherId}/edit`}
                                                        aria-label={`Edit ${teacher.name}`}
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
                                Showing {rangeStart}–{rangeEnd} of {pagination.total} teachers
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
