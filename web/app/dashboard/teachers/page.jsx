"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
    AlertCircle,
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
import { Badge, PageHeader, SectionCard } from "@/components/dashboard/widgets";
import AdminAvatar from "@/components/dashboard/AdminAvatar";
import {
    fetchAdminUserImageLookup,
    findAdminUserImage,
} from "@/components/dashboard/admin-user-images";

const API_URL =
  typeof window === "undefined" ? process.env.NEXT_PUBLIC_API_URL : "";
  
const inputClassName =
    "w-full rounded-xl border border-indigo-100 bg-[#F8F7FF]/60 px-4 py-2.5 text-sm text-gray-800 outline-none transition placeholder:text-gray-400 focus:border-[#3730A3] focus:bg-white focus:ring-2 focus:ring-indigo-100 disabled:cursor-not-allowed disabled:opacity-60";

const primaryButtonClassName =
    "inline-flex items-center justify-center gap-2 rounded-xl bg-[#3730A3] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-800 disabled:cursor-not-allowed disabled:opacity-60";

const secondaryButtonClassName =
    "inline-flex items-center justify-center gap-2 rounded-xl border border-indigo-100 bg-white px-4 py-2.5 text-sm font-semibold text-[#3730A3] transition hover:bg-indigo-50 disabled:cursor-not-allowed disabled:opacity-60";

// Account Status Badge Colors
const accountStatusStyles = {
    ACTIVE: "bg-emerald-100 text-emerald-700",
    INACTIVE: "bg-red-100 text-red-700",
};

const joinList = (values) =>
    Array.isArray(values) && values.length > 0 ? values.join(", ") : "—";

export default function AllTeachersPage() {
    const [teachers, setTeachers] = useState([]);
    const [userImageLookup, setUserImageLookup] = useState(null);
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

    // Resolve profile photos uploaded from the Teacher profile page (stored on
    // the Better Auth user record) as a fallback for this Admin list.
    useEffect(() => {
        let cancelled = false;

        const loadUserImages = async () => {
            const lookup = await fetchAdminUserImageLookup();
            if (!cancelled) setUserImageLookup(lookup);
        };

        loadUserImages();

        return () => {
            cancelled = true;
        };
    }, []);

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
            <PageHeader
                eyebrow="People"
                title="All Teachers"
                subtitle="View, search, and manage teacher records."
                icon={School}
                actions={
                    <Link
                        href="/dashboard/teachers/add"
                        className={`${primaryButtonClassName} w-full sm:w-auto`}
                    >
                        <Plus className="h-4 w-4" />
                        Add New Teacher
                    </Link>
                }
            />

            {/* Search & Filters */}
            <SectionCard title="Search & Filters" subtitle="Filter teachers by name, ID, designation, class, section, or status.">
                <form
                    onSubmit={handleSearch}
                    className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end"
                >
                    <div className="relative w-full sm:min-w-[220px] sm:flex-1">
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
                        className={`${inputClassName} sm:w-auto sm:min-w-[140px] sm:flex-1`}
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
                        className={`${inputClassName} sm:w-auto sm:min-w-[140px] sm:flex-1`}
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
                        className={`${inputClassName} sm:w-auto sm:min-w-[140px] sm:flex-1`}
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
                        className={`${inputClassName} sm:w-auto sm:min-w-[140px] sm:flex-1`}
                    >
                        <option value="">All Statuses</option>
                        <option value="ACTIVE">ACTIVE</option>
                        <option value="INACTIVE">INACTIVE</option>
                    </select>

                    <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:flex-wrap sm:items-center">
                        <button
                            type="submit"
                            className={`${primaryButtonClassName} w-full sm:w-auto`}
                        >
                            <Search className="h-4 w-4" />
                            Search
                        </button>
                        {hasActiveFilters && (
                            <button
                                type="button"
                                onClick={handleResetFilters}
                                className={`${secondaryButtonClassName} w-full sm:w-auto`}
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
                    <div className="flex flex-col items-center justify-center gap-2.5 rounded-xl border border-indigo-50 bg-[#F8F7FF] py-12 text-sm text-gray-500">
                        <Loader2 className="h-6 w-6 animate-spin text-[#3730A3]" />
                        Loading teachers...
                    </div>
                ) : error ? (
                    <div className="flex flex-col items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-5 sm:flex-row sm:items-center sm:p-6">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-100 text-red-600">
                            <AlertCircle size={20} />
                        </div>
                        <div className="min-w-0">
                            <h4 className="text-sm font-semibold text-red-800">
                                Failed to load teachers
                            </h4>
                            <p className="mt-1 break-words text-sm text-red-700">{error}</p>
                        </div>
                    </div>
                ) : teachers.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-indigo-200 bg-white/70 px-5 py-10 text-center">
                        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-indigo-50 text-[#3730A3]">
                            <School size={22} />
                        </div>
                        <h4 className="mt-4 text-sm font-semibold text-[#1F2937]">
                            No teachers found
                        </h4>
                        <p className="mx-auto mt-1 max-w-md text-sm text-gray-500">
                            {hasActiveFilters
                                ? "No teachers match the current search and filters."
                                : "No teacher records are available yet."}
                        </p>
                        {hasActiveFilters && (
                            <button
                                type="button"
                                onClick={handleResetFilters}
                                className={`${secondaryButtonClassName} mt-4`}
                            >
                                <RotateCcw className="h-4 w-4" />
                                Clear Filters
                            </button>
                        )}
                    </div>
                ) : (
                    <>
                        <div className="overflow-x-auto rounded-xl border border-indigo-100/70">
                            <table className="w-full min-w-[960px] text-left text-sm">
                                <thead className="bg-[#F8F7FF] text-xs uppercase tracking-wide text-gray-500">
                                    <tr>
                                        <th className="px-4 py-3 font-semibold">Teacher</th>
                                        <th className="px-4 py-3 font-semibold">Teacher ID</th>
                                        <th className="px-4 py-3 font-semibold">Designation</th>
                                        <th className="px-4 py-3 font-semibold">Phone</th>
                                        <th className="px-4 py-3 font-semibold">Assigned Classes</th>
                                        <th className="px-4 py-3 font-semibold">Assigned Subjects</th>
                                        <th className="px-4 py-3 font-semibold">Account Status</th>
                                        <th className="px-4 py-3 font-semibold">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-indigo-50">
                                    {teachers.map((teacher) => (
                                        <tr
                                            key={teacher.teacherId}
                                            className="transition hover:bg-indigo-50/30"
                                        >
                                            <td className="px-4 py-3 align-middle">
                                                <div className="flex items-center gap-3">
                                                    <AdminAvatar
                                                        src={
                                                            teacher.image ||
                                                            findAdminUserImage(userImageLookup, {
                                                                name: teacher.name,
                                                                roles: ["TEACHER"],
                                                            })
                                                        }
                                                        name={teacher.name}
                                                        alt={teacher.name || "Teacher"}
                                                        size="sm"
                                                        tone="amber"
                                                    />
                                                    <span className="break-words font-medium text-gray-800">
                                                        {teacher.name || "Not provided"}
                                                    </span>
                                                </div>
                                            </td>
                                            <td className="whitespace-nowrap px-4 py-3 align-middle text-gray-600">
                                                {teacher.teacherId || "—"}
                                            </td>
                                            <td className="whitespace-nowrap px-4 py-3 align-middle text-gray-600">
                                                {teacher.designation || "—"}
                                            </td>
                                            <td className="whitespace-nowrap px-4 py-3 align-middle text-gray-600">
                                                {teacher.phone || "—"}
                                            </td>
                                            <td className="max-w-[180px] break-words px-4 py-3 align-middle text-gray-600">
                                                {joinList(teacher.assignedClasses)}
                                            </td>
                                            <td className="max-w-[200px] break-words px-4 py-3 align-middle text-gray-600">
                                                {joinList(teacher.assignedSubjects)}
                                            </td>
                                            <td className="whitespace-nowrap px-4 py-3 align-middle">
                                                <Badge
                                                    className={
                                                        accountStatusStyles[teacher.accountStatus] ||
                                                        "bg-gray-100 text-gray-600"
                                                    }
                                                >
                                                    {teacher.accountStatus || "Not provided"}
                                                </Badge>
                                            </td>
                                            <td className="whitespace-nowrap px-4 py-3 align-middle">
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
                        <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
                            <p className="text-sm text-gray-500">
                                Showing {rangeStart}–{rangeEnd} of {pagination.total} teachers
                            </p>

                            <div className="flex flex-wrap items-center gap-3">
                                <label className="flex items-center gap-2 text-sm text-gray-500">
                                    Per page
                                    <select
                                        value={limit}
                                        onChange={(e) => {
                                            setLimit(Number(e.target.value));
                                            setPage(1);
                                        }}
                                        className="rounded-xl border border-indigo-100 bg-[#F8F7FF]/60 px-2.5 py-1.5 text-sm text-gray-800 outline-none transition focus:border-[#3730A3] focus:bg-white focus:ring-2 focus:ring-indigo-100"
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
                                    className="rounded-xl border border-indigo-100 bg-white p-2 text-[#3730A3] transition hover:bg-indigo-50 disabled:cursor-not-allowed disabled:opacity-50"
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
                                    className="rounded-xl border border-indigo-100 bg-white p-2 text-[#3730A3] transition hover:bg-indigo-50 disabled:cursor-not-allowed disabled:opacity-50"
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
