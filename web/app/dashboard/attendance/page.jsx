"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  History,
  Loader2,
  Pencil,
  RefreshCw,
  RotateCcw,
  Search,
  User,
  X,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { Badge, SectionCard } from "@/components/dashboard/widgets";

const API_URL =
  typeof window === "undefined"
    ? process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000"
    : "";

const LIMIT_OPTIONS = [10, 20, 50];

const inputClassName =
  "w-full rounded-xl border border-indigo-100 bg-[#F8F7FF]/60 px-4 py-2.5 text-sm text-gray-800 outline-none transition placeholder:text-gray-400 focus:border-[#3730A3] focus:bg-white focus:ring-2 focus:ring-indigo-100 disabled:cursor-not-allowed disabled:opacity-60";

const statusStyles = {
  PRESENT: "bg-emerald-100 text-emerald-700",
  ABSENT: "bg-red-100 text-red-700",
};

const readResponse = async (response) => {
  const text = await response.text();

  let result;

  try {
    result = text ? JSON.parse(text) : {};
  } catch {
    throw new Error(
      `Server returned an invalid response (${response.status}). Check the API server and route configuration.`
    );
  }

  if (!response.ok || !result.success) {
    const error = new Error(
      result.message || `Request failed (${response.status}).`
    );
    error.status = response.status;
    throw error;
  }

  return result;
};

const formatDateValue = (value) => {
  if (!value) return "—";

  const text = String(value);

  if (/^\d{4}-\d{2}-\d{2}$/.test(text)) {
    const [year, month, day] = text.split("-").map(Number);
    const date = new Date(Date.UTC(year, month - 1, day));

    if (Number.isNaN(date.getTime())) return text || "—";

    return date.toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      timeZone: "UTC",
    });
  }

  const parsed = new Date(value);

  if (Number.isNaN(parsed.getTime())) return "—";

  return parsed.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const formatDateTime = (value) => {
  if (!value) return "—";

  const parsed = new Date(value);

  if (Number.isNaN(parsed.getTime())) return "—";

  return parsed.toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const formatActor = (name, id) => {
  const displayName = String(name || "").trim();
  const displayId = String(id || "").trim();

  if (displayName && displayId) return `${displayName} (${displayId})`;
  return displayName || displayId || "—";
};

const formatPercentage = (value) => `${Number(value || 0).toFixed(2)}%`;

const getInitials = (name = "") =>
  String(name)
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("") || "?";

export default function AdminAttendancePage() {
  const [records, setRecords] = useState([]);
  const [filterOptions, setFilterOptions] = useState({
    classes: [],
    sections: [],
  });
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 1,
  });
  const [summary, setSummary] = useState(null);
  const [breakdown, setBreakdown] = useState([]);

  const [loading, setLoading] = useState(true);
  const [summaryLoading, setSummaryLoading] = useState(true);
  const [listError, setListError] = useState("");
  const [summaryError, setSummaryError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  const [searchInput, setSearchInput] = useState("");
  const [appliedSearch, setAppliedSearch] = useState("");
  const [dateFilter, setDateFilter] = useState("");
  const [classFilter, setClassFilter] = useState("");
  const [sectionFilter, setSectionFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);

  const [correctionTarget, setCorrectionTarget] = useState(null);
  const [newStatus, setNewStatus] = useState("");
  const [correcting, setCorrecting] = useState(false);

  const [historyTarget, setHistoryTarget] = useState(null);
  const [historyData, setHistoryData] = useState(null);
  const [historyPagination, setHistoryPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
  });
  const [historyPage, setHistoryPage] = useState(1);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState("");
  const [historyReloadKey, setHistoryReloadKey] = useState(0);

  const refreshAll = useCallback(() => {
    setRefreshKey((key) => key + 1);
  }, []);

  // Load paginated attendance records with search and filters.
  useEffect(() => {
    let cancelled = false;

    const loadRecords = async () => {
      try {
        setLoading(true);
        setListError("");

        const params = new URLSearchParams({
          page: String(page),
          limit: String(limit),
        });

        if (appliedSearch.trim()) params.set("search", appliedSearch.trim());
        if (dateFilter) params.set("date", dateFilter);
        if (classFilter) params.set("classId", classFilter);
        if (sectionFilter) params.set("sectionId", sectionFilter);
        if (statusFilter) params.set("status", statusFilter);

        const response = await fetch(
          `${API_URL}/api/attendance/admin?${params.toString()}`,
          { credentials: "include", cache: "no-store" }
        );
        const result = await readResponse(response);

        if (cancelled) return;

        const listData = result.data || {};
        const nextRecords = Array.isArray(listData.records)
          ? listData.records
          : [];
        const nextFilters = listData.filters || {};
        const nextPagination = result.pagination || {
          page,
          limit,
          total: nextRecords.length,
          totalPages: 1,
        };

        setRecords(nextRecords);
        setFilterOptions({
          classes: Array.isArray(nextFilters.classes)
            ? nextFilters.classes
            : [],
          sections: Array.isArray(nextFilters.sections)
            ? nextFilters.sections
            : [],
        });
        setPagination(nextPagination);

        if (
          Number.isFinite(nextPagination.totalPages) &&
          nextPagination.totalPages >= 1 &&
          page > nextPagination.totalPages
        ) {
          setPage(nextPagination.totalPages);
        }
      } catch (error) {
        if (cancelled) return;
        setListError(error.message || "Failed to load attendance records.");
        setRecords([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadRecords();

    return () => {
      cancelled = true;
    };
  }, [
    appliedSearch,
    dateFilter,
    classFilter,
    sectionFilter,
    statusFilter,
    page,
    limit,
    refreshKey,
  ]);

  // Load totals and class/section breakdown for date, class and section filters.
  useEffect(() => {
    let cancelled = false;

    const loadSummary = async () => {
      try {
        setSummaryLoading(true);
        setSummaryError("");

        const params = new URLSearchParams();

        if (dateFilter) params.set("date", dateFilter);
        if (classFilter) params.set("classId", classFilter);
        if (sectionFilter) params.set("sectionId", sectionFilter);

        const query = params.toString();

        const response = await fetch(
          `${API_URL}/api/attendance/admin/summary${query ? `?${query}` : ""}`,
          { credentials: "include", cache: "no-store" }
        );
        const result = await readResponse(response);

        if (cancelled) return;

        setSummary(result.data?.summary || null);
        setBreakdown(
          Array.isArray(result.data?.breakdown) ? result.data.breakdown : []
        );
      } catch (error) {
        if (cancelled) return;
        setSummaryError(error.message || "Failed to load attendance summary.");
        setSummary(null);
        setBreakdown([]);
      } finally {
        if (!cancelled) setSummaryLoading(false);
      }
    };

    loadSummary();

    return () => {
      cancelled = true;
    };
  }, [dateFilter, classFilter, sectionFilter, refreshKey]);

  // Load one student's attendance history for the history modal.
  useEffect(() => {
    if (!historyTarget?.studentId) return undefined;

    let cancelled = false;

    const loadHistory = async () => {
      try {
        setHistoryLoading(true);
        setHistoryError("");

        const params = new URLSearchParams({
          page: String(historyPage),
          limit: "10",
        });

        const response = await fetch(
          `${API_URL}/api/attendance/admin/student/${encodeURIComponent(
            historyTarget.studentId
          )}?${params.toString()}`,
          { credentials: "include", cache: "no-store" }
        );
        const result = await readResponse(response);

        if (cancelled) return;

        setHistoryData(result.data || null);
        setHistoryPagination(
          result.pagination || {
            page: historyPage,
            limit: 10,
            total: result.data?.records?.length || 0,
            totalPages: 1,
          }
        );
      } catch (error) {
        if (cancelled) return;
        setHistoryError(error.message || "Failed to load student history.");
        setHistoryData(null);
      } finally {
        if (!cancelled) setHistoryLoading(false);
      }
    };

    loadHistory();

    return () => {
      cancelled = true;
    };
  }, [historyTarget, historyPage, historyReloadKey]);

  const visibleSections = useMemo(
    () =>
      filterOptions.sections.filter(
        (section) => !classFilter || section.classId === classFilter
      ),
    [filterOptions.sections, classFilter]
  );

  const hasActiveFilters = Boolean(
    appliedSearch.trim() ||
      searchInput.trim() ||
      dateFilter ||
      classFilter ||
      sectionFilter ||
      statusFilter
  );

  const handleSearch = (event) => {
    event.preventDefault();
    setAppliedSearch(searchInput);
    setPage(1);
  };

  const handleResetFilters = () => {
    setSearchInput("");
    setAppliedSearch("");
    setDateFilter("");
    setClassFilter("");
    setSectionFilter("");
    setStatusFilter("");
    setPage(1);
  };

  const openHistory = (record) => {
    setHistoryTarget({
      studentId: record.studentId,
      studentName: record.studentName || record.studentId,
    });
    setHistoryPage(1);
    setHistoryData(null);
    setHistoryError("");
    setHistoryReloadKey(0);
  };

  const closeHistory = () => {
    setHistoryTarget(null);
    setHistoryData(null);
    setHistoryError("");
    setHistoryPage(1);
    setHistoryPagination({ page: 1, limit: 10, total: 0, totalPages: 1 });
  };

  const openCorrection = (record) => {
    setCorrectionTarget(record);
    setNewStatus(record.status === "PRESENT" ? "ABSENT" : "PRESENT");
  };

  const closeCorrection = () => {
    if (correcting) return;
    setCorrectionTarget(null);
    setNewStatus("");
  };

  const handleCorrect = async (event) => {
    event.preventDefault();

    if (!correctionTarget || correcting) return;

    if (newStatus !== "PRESENT" && newStatus !== "ABSENT") {
      toast.error("Please select PRESENT or ABSENT.");
      return;
    }

    if (newStatus === correctionTarget.status) {
      toast.error("Please select a different attendance status.");
      return;
    }

    try {
      setCorrecting(true);

      const response = await fetch(
        `${API_URL}/api/attendance/admin/${encodeURIComponent(
          correctionTarget.attendanceId
        )}`,
        {
          method: "PATCH",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ status: newStatus }),
        }
      );
      const result = await readResponse(response);

      toast.success(result.message || "Attendance corrected successfully.");
      setCorrectionTarget(null);
      setNewStatus("");
      refreshAll();
    } catch (error) {
      toast.error(error.message || "Failed to correct attendance.");
    } finally {
      setCorrecting(false);
    }
  };

  const stats = [
    {
      label: "Recorded Attendance",
      value: summary?.totalRecordedDays ?? 0,
      icon: ClipboardCheck,
      bg: "bg-indigo-50",
      color: "text-[#3730A3]",
    },
    {
      label: "Present",
      value: summary?.presentDays ?? 0,
      icon: CheckCircle2,
      bg: "bg-emerald-50",
      color: "text-emerald-700",
    },
    {
      label: "Absent",
      value: summary?.absentDays ?? 0,
      icon: XCircle,
      bg: "bg-red-50",
      color: "text-red-700",
    },
    {
      label: "Attendance Rate",
      value: formatPercentage(summary?.attendancePercentage),
      icon: CalendarDays,
      bg: "bg-sky-50",
      color: "text-sky-700",
    },
  ];

  const rangeStart =
    pagination.total === 0 ? 0 : (pagination.page - 1) * pagination.limit + 1;
  const rangeEnd = Math.min(
    pagination.page * pagination.limit,
    pagination.total
  );

  const historyLimit = historyPagination.limit || 10;
  const historyTotal = historyPagination.total || 0;
  const historyTotalPages = Math.max(1, historyPagination.totalPages || 1);
  const historyStart =
    historyTotal === 0 ? 0 : (historyPage - 1) * historyLimit + 1;
  const historyEnd = Math.min(historyPage * historyLimit, historyTotal);

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-start sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="shrink-0 rounded-xl bg-indigo-100 p-3 text-[#3730A3]">
            <ClipboardCheck size={24} />
          </div>
          <div className="min-w-0">
            <h1 className="text-2xl font-bold tracking-tight text-[#1F2937] sm:text-3xl">
              Attendance
            </h1>
            <p className="mt-1.5 text-sm leading-relaxed text-gray-500 sm:text-base">
              View attendance records, student history, and correct marked
              attendance.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={refreshAll}
          disabled={loading || summaryLoading}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-indigo-100 bg-white px-4 py-2.5 text-sm font-semibold text-[#3730A3] shadow-sm transition hover:bg-indigo-50 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
        >
          <RefreshCw
            size={16}
            className={loading || summaryLoading ? "animate-spin" : ""}
          />
          Refresh
        </button>
      </div>

      {/* Summary Statistics */}
      <section className="space-y-4">
        <p className="text-sm text-gray-500">
          Summary for the selected date, class and section filters.
        </p>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {stats.map((stat) => {
            const Icon = stat.icon;

            return (
              <div
                key={stat.label}
                className="rounded-2xl border border-indigo-100/70 bg-white p-5 shadow-sm sm:p-6"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-gray-500">
                      {stat.label}
                    </p>
                    <p className="mt-2 text-2xl font-bold tracking-tight text-[#1F2937]">
                      {summaryLoading
                        ? "..."
                        : summaryError
                          ? "—"
                          : stat.value}
                    </p>
                  </div>
                  <div
                    className={`shrink-0 rounded-xl p-3 ${stat.bg} ${stat.color}`}
                  >
                    <Icon size={22} />
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {summaryError && (
          <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-700 sm:p-6">
            <AlertCircle size={18} className="shrink-0" />
            <span className="min-w-0 flex-1 break-words">
              Unable to load summary: {summaryError}
            </span>
            <button
              type="button"
              onClick={refreshAll}
              className="ml-auto shrink-0 font-semibold underline underline-offset-2"
            >
              Retry
            </button>
          </div>
        )}
      </section>

      {/* Class & Section Breakdown */}
      {!summaryLoading && !summaryError && breakdown.length > 0 && (
        <SectionCard
          title="Breakdown by Class & Section"
          subtitle="Attendance totals grouped by class and section for the current summary filters."
        >
          <div className="overflow-x-auto rounded-xl border border-indigo-100/70">
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead className="bg-[#F8F7FF] text-xs uppercase tracking-wide text-gray-500">
                <tr>
                  <th className="px-4 py-3 font-semibold">Class</th>
                  <th className="px-4 py-3 font-semibold">Section</th>
                  <th className="px-4 py-3 font-semibold">Recorded</th>
                  <th className="px-4 py-3 font-semibold">Present</th>
                  <th className="px-4 py-3 font-semibold">Absent</th>
                  <th className="px-4 py-3 font-semibold">Attendance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-indigo-50">
                {breakdown.map((item) => (
                  <tr
                    key={`${item.classId}-${item.sectionId}`}
                    className="transition hover:bg-indigo-50/30"
                  >
                    <td className="px-4 py-3 align-middle font-medium text-gray-800">
                      {item.className || item.classId}
                    </td>
                    <td className="px-4 py-3 align-middle text-gray-600">
                      {item.sectionName || item.sectionId}
                    </td>
                    <td className="px-4 py-3 align-middle text-gray-600">
                      {item.totalRecordedDays ?? 0}
                    </td>
                    <td className="px-4 py-3 align-middle font-medium text-emerald-700">
                      {item.presentDays ?? 0}
                    </td>
                    <td className="px-4 py-3 align-middle font-medium text-red-700">
                      {item.absentDays ?? 0}
                    </td>
                    <td className="px-4 py-3 align-middle font-semibold text-[#3730A3]">
                      {formatPercentage(item.attendancePercentage)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </SectionCard>
      )}

      {/* Search & Filters */}
      <SectionCard
        title="Search & Filters"
        subtitle="Filter by date, class, section or status, and search by student name or ID."
      >
        <form onSubmit={handleSearch} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-6">
            <div className="relative sm:col-span-2">
              <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder="Search by student name or ID..."
                aria-label="Search attendance by student name or ID"
                className={`${inputClassName} pl-11`}
              />
            </div>

            <input
              type="date"
              value={dateFilter}
              onChange={(event) => {
                setDateFilter(event.target.value);
                setPage(1);
              }}
              aria-label="Filter by date"
              className={inputClassName}
            />

            <select
              value={classFilter}
              onChange={(event) => {
                setClassFilter(event.target.value);
                setSectionFilter("");
                setPage(1);
              }}
              aria-label="Filter by class"
              className={inputClassName}
            >
              <option value="">All Classes</option>
              {filterOptions.classes.map((item) => (
                <option key={item.classId} value={item.classId}>
                  {item.className || item.classId}
                </option>
              ))}
            </select>

            <select
              value={sectionFilter}
              onChange={(event) => {
                setSectionFilter(event.target.value);
                setPage(1);
              }}
              aria-label="Filter by section"
              className={inputClassName}
            >
              <option value="">All Sections</option>
              {visibleSections.map((item) => (
                <option
                  key={`${item.classId}-${item.sectionId}`}
                  value={item.sectionId}
                >
                  {item.sectionName || item.sectionId}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(event) => {
                setStatusFilter(event.target.value);
                setPage(1);
              }}
              aria-label="Filter by attendance status"
              className={inputClassName}
            >
              <option value="">All Statuses</option>
              <option value="PRESENT">PRESENT</option>
              <option value="ABSENT">ABSENT</option>
            </select>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-gray-500">
              {loading
                ? "Loading attendance records..."
                : `Showing ${rangeStart}–${rangeEnd} of ${pagination.total} record${
                    pagination.total === 1 ? "" : "s"
                  }`}
            </p>

            <div className="flex w-full flex-wrap gap-2 sm:w-auto">
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-indigo-100 bg-white px-4 py-2.5 text-sm font-semibold text-[#3730A3] transition hover:bg-indigo-50 sm:flex-none"
                >
                  <RotateCcw size={15} />
                  Reset Filters
                </button>
              )}

              <button
                type="submit"
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#3730A3] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-800 disabled:cursor-not-allowed disabled:opacity-60 sm:flex-none"
              >
                <Search size={15} />
                Search
              </button>
            </div>
          </div>
        </form>
      </SectionCard>

      {/* Attendance Records */}
      <SectionCard
        title="Attendance Records"
        subtitle={
          loading
            ? "Loading attendance records..."
            : `${pagination.total} record${
                pagination.total === 1 ? "" : "s"
              } found`
        }
      >
        {loading ? (
          <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-indigo-50 bg-[#F8F7FF] px-4 py-16 text-center text-sm text-gray-500">
            <Loader2 className="h-7 w-7 animate-spin text-[#3730A3]" />
            Loading attendance records...
          </div>
        ) : listError ? (
          <div className="flex flex-col items-center rounded-2xl border border-red-200 bg-red-50 p-5 text-center sm:p-6">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-red-100 text-red-600">
              <AlertCircle size={22} />
            </div>
            <h4 className="mt-4 text-sm font-semibold text-gray-800">
              Failed to load attendance records
            </h4>
            <p className="mt-1 max-w-md break-words text-sm text-gray-500">
              {listError}
            </p>
            <button
              type="button"
              onClick={refreshAll}
              className="mt-4 inline-flex items-center justify-center gap-2 rounded-xl border border-indigo-100 bg-white px-4 py-2.5 text-sm font-semibold text-[#3730A3] transition hover:bg-indigo-50"
            >
              <RefreshCw size={15} />
              Try again
            </button>
          </div>
        ) : records.length === 0 ? (
          <div className="flex flex-col items-center rounded-2xl border border-dashed border-indigo-200 bg-white/70 px-5 py-10 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-indigo-100 text-[#3730A3]">
              <ClipboardCheck size={22} />
            </div>
            <h4 className="mt-4 text-sm font-semibold text-[#1F2937]">
              No attendance records found
            </h4>
            <p className="mt-1 max-w-md text-sm leading-relaxed text-gray-500">
              {hasActiveFilters
                ? "No attendance records match the current search and filters."
                : "No attendance has been recorded yet."}
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="mt-4 inline-flex items-center justify-center gap-2 rounded-xl border border-indigo-100 bg-white px-4 py-2.5 text-sm font-semibold text-[#3730A3] transition hover:bg-indigo-50"
              >
                <RotateCcw size={15} />
                Reset Filters
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="overflow-x-auto rounded-xl border border-indigo-100/70">
              <table className="w-full min-w-[1020px] text-left text-sm">
                <thead className="bg-[#F8F7FF] text-xs uppercase tracking-wide text-gray-500">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Student</th>
                    <th className="px-4 py-3 font-semibold">Class</th>
                    <th className="px-4 py-3 font-semibold">Date</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-4 py-3 font-semibold">Marked By</th>
                    <th className="px-4 py-3 text-right font-semibold">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-indigo-50">
                  {records.map((record) => (
                    <tr
                      key={record.attendanceId}
                      className="transition hover:bg-indigo-50/30"
                    >
                      <td className="px-4 py-3 align-middle">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-sm font-bold text-[#3730A3]">
                            {getInitials(record.studentName)}
                          </div>
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-gray-800">
                              {record.studentName || "Unknown student"}
                            </p>
                            <p className="mt-0.5 text-xs text-gray-400">
                              {record.studentId || "—"}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-3 align-middle">
                        <p className="whitespace-nowrap text-sm font-medium text-gray-700">
                          {record.className || record.classId || "—"}
                        </p>
                        <p className="mt-0.5 whitespace-nowrap text-xs text-gray-400">
                          Section {record.sectionName || record.sectionId || "—"}
                        </p>
                      </td>

                      <td className="whitespace-nowrap px-4 py-3 align-middle text-sm text-gray-600">
                        <span className="flex items-center gap-2">
                          <CalendarDays size={15} className="text-gray-400" />
                          {formatDateValue(record.date)}
                        </span>
                      </td>

                      <td className="px-4 py-3 align-middle">
                        <Badge
                          className={
                            statusStyles[record.status] ||
                            "bg-gray-100 text-gray-600"
                          }
                        >
                          {record.status || "—"}
                        </Badge>
                        {record.correctedAt && record.previousStatus && (
                          <p className="mt-1 whitespace-nowrap text-[11px] font-medium text-gray-400">
                            Previously {record.previousStatus}
                          </p>
                        )}
                      </td>

                      <td className="px-4 py-3 align-middle">
                        <p className="whitespace-nowrap text-sm font-medium text-gray-800">
                          {record.markedByName || record.markedBy || "—"}
                        </p>
                        {record.markedByName && record.markedBy && (
                          <p className="mt-0.5 whitespace-nowrap text-xs text-gray-400">
                            {record.markedBy}
                          </p>
                        )}
                        {record.correctedAt && (
                          <p className="mt-1 whitespace-nowrap text-[11px] font-medium text-amber-700">
                            Corrected by{" "}
                            {record.correctedByName ||
                              record.correctedBy ||
                              "Admin"}
                          </p>
                        )}
                        {!record.correctedAt &&
                          (record.updatedBy || record.updatedByName) && (
                            <p className="mt-1 whitespace-nowrap text-[11px] font-medium text-indigo-700">
                              Updated by{" "}
                              {record.updatedByName || record.updatedBy}
                            </p>
                          )}
                      </td>

                      <td className="px-4 py-3 align-middle">
                        <div className="flex flex-wrap items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => openHistory(record)}
                            title={`View attendance history for ${
                              record.studentName || "student"
                            }`}
                            className="flex items-center gap-1.5 rounded-lg bg-indigo-50 px-3 py-2 text-xs font-semibold text-[#3730A3] transition hover:bg-indigo-100"
                          >
                            <History size={14} />
                            History
                          </button>

                          <button
                            type="button"
                            onClick={() => openCorrection(record)}
                            title={`Correct attendance for ${
                              record.studentName || "student"
                            }`}
                            className="flex items-center gap-1.5 rounded-lg bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-700 transition hover:bg-amber-100"
                          >
                            <Pencil size={14} />
                            Correct
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
              <p className="text-sm text-gray-500">
                Showing {rangeStart}–{rangeEnd} of {pagination.total} record
                {pagination.total === 1 ? "" : "s"}
              </p>

              <div className="flex flex-wrap items-center gap-3">
                <label className="flex items-center gap-2 text-sm text-gray-500">
                  Rows per page
                  <select
                    value={limit}
                    onChange={(event) => {
                      setLimit(Number(event.target.value));
                      setPage(1);
                    }}
                    className="rounded-xl border border-indigo-100 bg-[#F8F7FF]/60 px-3 py-2 text-sm text-gray-800 outline-none transition focus:border-[#3730A3] focus:bg-white focus:ring-2 focus:ring-indigo-100"
                  >
                    {LIMIT_OPTIONS.map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </select>
                </label>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setPage((current) => Math.max(1, current - 1))}
                    disabled={page <= 1 || loading}
                    className="inline-flex items-center gap-1 rounded-xl border border-indigo-100 bg-white px-3 py-2 text-sm font-semibold text-[#3730A3] transition hover:bg-indigo-50 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <ChevronLeft size={15} />
                    Previous
                  </button>

                  <span className="text-sm font-medium text-gray-600">
                    Page {pagination.page || page} of{" "}
                    {pagination.totalPages || 1}
                  </span>

                  <button
                    type="button"
                    onClick={() => setPage((current) => current + 1)}
                    disabled={
                      page >= (pagination.totalPages || 1) || loading
                    }
                    className="inline-flex items-center gap-1 rounded-xl border border-indigo-100 bg-white px-3 py-2 text-sm font-semibold text-[#3730A3] transition hover:bg-indigo-50 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Next
                    <ChevronRight size={15} />
                  </button>
                </div>
              </div>
            </div>
          </>
        )}
      </SectionCard>

      {/* Correction Modal */}
      {correctionTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
          onClick={closeCorrection}
        >
          <form
            onSubmit={handleCorrect}
            onClick={(event) => event.stopPropagation()}
            className="max-h-[90vh] w-full max-w-xl space-y-5 overflow-y-auto rounded-2xl bg-white p-5 shadow-xl sm:p-6"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-xl font-bold text-gray-900">
                  Correct Attendance
                </h2>
                <p className="mt-1 text-xs text-gray-500">
                  {correctionTarget.attendanceId}
                </p>
              </div>

              <button
                type="button"
                onClick={closeCorrection}
                disabled={correcting}
                aria-label="Close correction modal"
                className="rounded-xl p-2 text-gray-500 transition hover:bg-indigo-50 hover:text-[#3730A3] disabled:opacity-50"
              >
                <X size={20} />
              </button>
            </div>

            {/* Student Summary */}
            <div className="rounded-xl border border-indigo-50 bg-[#F8F7FF] p-4">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white text-sm font-bold text-[#3730A3]">
                  {getInitials(correctionTarget.studentName)}
                </div>
                <div className="min-w-0">
                  <p className="truncate font-semibold text-gray-900">
                    {correctionTarget.studentName || "Unknown student"}
                  </p>
                  <p className="mt-0.5 text-xs text-gray-500">
                    {correctionTarget.studentId || "—"}
                  </p>
                </div>
              </div>

              <div className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
                <div>
                  <p className="text-xs text-gray-500">Class & Section</p>
                  <p className="mt-1 font-semibold text-gray-800">
                    {correctionTarget.className ||
                      correctionTarget.classId ||
                      "—"}{" "}
                    / Section{" "}
                    {correctionTarget.sectionName ||
                      correctionTarget.sectionId ||
                      "—"}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-gray-500">Attendance Date</p>
                  <p className="mt-1 font-semibold text-gray-800">
                    {formatDateValue(correctionTarget.date)}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-gray-500">Current Status</p>
                  <div className="mt-1">
                    <Badge
                      className={
                        statusStyles[correctionTarget.status] ||
                        "bg-gray-100 text-gray-600"
                      }
                    >
                      {correctionTarget.status || "—"}
                    </Badge>
                  </div>
                </div>
              </div>
            </div>

            {/* Original Marking Information */}
            <div className="rounded-xl border border-indigo-50 bg-[#F8F7FF] p-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-gray-800">
                <User size={16} className="text-[#3730A3]" />
                Original Marking Information
              </div>

              <div className="mt-3 grid gap-3 text-sm sm:grid-cols-2">
                <div>
                  <p className="text-xs text-gray-500">Marked By</p>
                  <p className="mt-1 font-medium text-gray-800">
                    {formatActor(
                      correctionTarget.markedByName,
                      correctionTarget.markedBy
                    )}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-gray-500">Marked On</p>
                  <p className="mt-1 font-medium text-gray-800">
                    {formatDateTime(correctionTarget.createdAt)}
                  </p>
                </div>
              </div>
            </div>

            {/* Correction History */}
            <div className="rounded-xl border border-indigo-50 bg-[#F8F7FF] p-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-gray-800">
                <History size={16} className="text-[#3730A3]" />
                Correction History
              </div>

              {correctionTarget.correctedAt ? (
                <div className="mt-3 space-y-3 text-sm">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-gray-500">
                    <span>Previous status</span>
                    <Badge
                      className={
                        statusStyles[correctionTarget.previousStatus] ||
                        "bg-gray-100 text-gray-600"
                      }
                    >
                      {correctionTarget.previousStatus || "—"}
                    </Badge>
                    <span>changed to</span>
                    <Badge
                      className={
                        statusStyles[correctionTarget.status] ||
                        "bg-gray-100 text-gray-600"
                      }
                    >
                      {correctionTarget.status || "—"}
                    </Badge>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <p className="text-xs text-gray-500">Corrected By</p>
                      <p className="mt-1 font-medium text-gray-800">
                        {formatActor(
                          correctionTarget.correctedByName,
                          correctionTarget.correctedBy
                        )}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-gray-500">Corrected On</p>
                      <p className="mt-1 font-medium text-gray-800">
                        {formatDateTime(correctionTarget.correctedAt)}
                      </p>
                    </div>
                  </div>

                  <p className="text-xs text-gray-400">
                    Latest recorded correction. Original marking details are
                    preserved.
                  </p>
                </div>
              ) : correctionTarget.updatedBy ||
                correctionTarget.updatedByName ? (
                <div className="mt-3 space-y-1 text-sm">
                  <p className="text-gray-600">
                    No admin corrections have been recorded for this
                    attendance.
                  </p>
                  <p className="text-xs text-gray-500">
                    Last teacher update:{" "}
                    <span className="font-medium text-gray-700">
                      {formatActor(
                        correctionTarget.updatedByName,
                        correctionTarget.updatedBy
                      )}
                    </span>{" "}
                    on {formatDateTime(correctionTarget.updatedAt)}
                  </p>
                </div>
              ) : (
                <p className="mt-3 text-sm text-gray-500">
                  No corrections have been made to this record.
                </p>
              )}
            </div>

            {/* New Status Selection */}
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">
                New Status
              </label>

              <div className="grid grid-cols-2 gap-3">
                {["PRESENT", "ABSENT"].map((status) => {
                  const isPresent = status === "PRESENT";
                  const selected = newStatus === status;
                  const isCurrent = correctionTarget.status === status;

                  return (
                    <button
                      key={status}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => setNewStatus(status)}
                      className={`flex items-center justify-between gap-2 rounded-xl border-2 px-4 py-3 text-sm font-semibold transition ${
                        selected
                          ? isPresent
                            ? "border-emerald-500 bg-emerald-50 text-emerald-800"
                            : "border-red-500 bg-red-50 text-red-800"
                          : "border-indigo-100 bg-white text-gray-600 hover:bg-indigo-50/50"
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        {isPresent ? (
                          <CheckCircle2 size={17} />
                        ) : (
                          <XCircle size={17} />
                        )}
                        {isPresent ? "Present" : "Absent"}
                      </span>

                      {selected ? (
                        <span className="text-[11px] font-semibold uppercase tracking-wide">
                          Selected
                        </span>
                      ) : isCurrent ? (
                        <span className="text-[11px] font-medium text-gray-400">
                          Current
                        </span>
                      ) : null}
                    </button>
                  );
                })}
              </div>

              {newStatus === correctionTarget.status && (
                <p className="mt-2 text-xs text-gray-500">
                  Select a different status to save a correction.
                </p>
              )}
            </div>

            <div className="flex flex-col-reverse gap-3 pt-1 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={closeCorrection}
                disabled={correcting}
                className="inline-flex items-center justify-center rounded-xl border border-indigo-100 bg-white px-4 py-2.5 text-sm font-semibold text-[#3730A3] transition hover:bg-indigo-50 disabled:cursor-not-allowed disabled:opacity-60"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={
                  correcting ||
                  newStatus === correctionTarget.status ||
                  (newStatus !== "PRESENT" && newStatus !== "ABSENT")
                }
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#3730A3] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {correcting && (
                  <Loader2 size={16} className="animate-spin" />
                )}
                Save Correction
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Student Attendance History Modal */}
      {historyTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
          onClick={closeHistory}
        >
          <div
            onClick={(event) => event.stopPropagation()}
            className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white p-5 shadow-xl sm:p-6"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="rounded-xl bg-indigo-100 p-2.5 text-[#3730A3]">
                  <History size={20} />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-gray-900">
                    Student Attendance History
                  </h2>
                  <p className="mt-0.5 text-xs text-gray-500">
                    {historyTarget.studentName || historyTarget.studentId}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={closeHistory}
                aria-label="Close attendance history"
                className="rounded-xl p-2 text-gray-500 transition hover:bg-indigo-50 hover:text-[#3730A3]"
              >
                <X size={20} />
              </button>
            </div>

            {historyLoading ? (
              <div className="flex flex-col items-center justify-center gap-3 py-14 text-center text-sm text-gray-500">
                <Loader2 className="h-6 w-6 animate-spin text-[#3730A3]" />
                Loading attendance history...
              </div>
            ) : historyError ? (
              <div className="mt-5 flex flex-col items-center rounded-2xl border border-red-200 bg-red-50 p-5 text-center sm:p-6">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-red-100 text-red-600">
                  <AlertCircle size={22} />
                </div>
                <h4 className="mt-4 text-sm font-semibold text-gray-800">
                  Failed to load student history
                </h4>
                <p className="mt-1 max-w-md break-words text-sm text-gray-500">
                  {historyError}
                </p>
                <button
                  type="button"
                  onClick={() => setHistoryReloadKey((key) => key + 1)}
                  className="mt-4 inline-flex items-center justify-center gap-2 rounded-xl border border-indigo-100 bg-white px-4 py-2.5 text-sm font-semibold text-[#3730A3] transition hover:bg-indigo-50"
                >
                  <RefreshCw size={15} />
                  Try again
                </button>
              </div>
            ) : historyData ? (
              <div className="mt-5 space-y-5">
                {/* Student Profile */}
                {(() => {
                  const student = historyData.student || {};

                  return (
                    <div className="rounded-xl border border-indigo-50 bg-[#F8F7FF] p-4">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white text-sm font-bold text-[#3730A3]">
                            {getInitials(
                              student.name || historyTarget.studentName
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-gray-900">
                              {student.name ||
                                historyTarget.studentName ||
                                "Student"}
                            </p>
                            <p className="mt-0.5 text-xs text-gray-500">
                              {student.studentId ||
                                historyTarget.studentId ||
                                "—"}
                            </p>
                          </div>
                        </div>

                        <Badge className="bg-white text-[#3730A3]">
                          {student.className || student.classId || "—"} /
                          Section{" "}
                          {student.sectionName || student.sectionId || "—"}
                        </Badge>
                      </div>

                      <div className="mt-4 grid gap-3 text-sm sm:grid-cols-3">
                        <div>
                          <p className="text-xs text-gray-500">Roll Number</p>
                          <p className="mt-1 font-semibold text-gray-800">
                            {student.rollNumber || "—"}
                          </p>
                        </div>

                        <div>
                          <p className="text-xs text-gray-500">Academic Year</p>
                          <p className="mt-1 font-semibold text-gray-800">
                            {student.academicYear || "—"}
                          </p>
                        </div>

                        <div>
                          <p className="text-xs text-gray-500">
                            Account Status
                          </p>
                          <p className="mt-1 font-semibold text-gray-800">
                            {student.accountStatus || "—"}
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })()}

                {/* Summary */}
                {(() => {
                  const historySummary = historyData.summary || {};
                  const summaryStats = [
                    {
                      label: "Recorded Days",
                      value: historySummary.totalRecordedDays ?? 0,
                      className: "text-[#3730A3]",
                    },
                    {
                      label: "Present",
                      value: historySummary.presentDays ?? 0,
                      className: "text-emerald-700",
                    },
                    {
                      label: "Absent",
                      value: historySummary.absentDays ?? 0,
                      className: "text-red-700",
                    },
                    {
                      label: "Attendance",
                      value: formatPercentage(
                        historySummary.attendancePercentage
                      ),
                      className: "text-sky-700",
                    },
                  ];

                  return (
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                      {summaryStats.map((item) => (
                        <div
                          key={item.label}
                          className="rounded-xl border border-indigo-50 bg-[#F8F7FF] p-4"
                        >
                          <p className="text-xs font-medium text-gray-500">
                            {item.label}
                          </p>
                          <p
                            className={`mt-1 text-xl font-bold ${item.className}`}
                          >
                            {item.value}
                          </p>
                        </div>
                      ))}
                    </div>
                  );
                })()}

                {/* Records */}
                <div>
                  <h3 className="mb-3 text-sm font-semibold text-gray-800">
                    Attendance Records
                  </h3>

                  {(() => {
                    const historyRecords = Array.isArray(historyData.records)
                      ? historyData.records
                      : [];

                    if (historyRecords.length === 0) {
                      return (
                        <div className="flex flex-col items-center rounded-2xl border border-dashed border-indigo-200 bg-white/70 px-5 py-10 text-center">
                          <ClipboardCheck
                            size={32}
                            className="text-indigo-200"
                          />
                          <p className="mt-3 text-sm font-semibold text-gray-700">
                            No Attendance Records
                          </p>
                          <p className="mt-1 text-xs text-gray-500">
                            This student has no attendance records yet.
                          </p>
                        </div>
                      );
                    }

                    return (
                      <div className="overflow-x-auto rounded-xl border border-indigo-100/70">
                        <table className="w-full min-w-[780px] text-left text-sm">
                          <thead className="bg-[#F8F7FF] text-xs uppercase tracking-wide text-gray-500">
                            <tr>
                              <th className="px-4 py-3 font-semibold">
                                Date
                              </th>
                              <th className="px-4 py-3 font-semibold">
                                Status
                              </th>
                              <th className="px-4 py-3 font-semibold">
                                Class & Section
                              </th>
                              <th className="px-4 py-3 font-semibold">
                                Marked By
                              </th>
                              <th className="px-4 py-3 font-semibold">
                                Correction / Update
                              </th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-indigo-50">
                            {historyRecords.map((record) => (
                              <tr
                                key={record.attendanceId}
                                className="transition hover:bg-indigo-50/30"
                              >
                                <td className="whitespace-nowrap px-4 py-3 align-middle text-gray-700">
                                  {formatDateValue(record.date)}
                                </td>

                                <td className="px-4 py-3 align-middle">
                                  <Badge
                                    className={
                                      statusStyles[record.status] ||
                                      "bg-gray-100 text-gray-600"
                                    }
                                  >
                                    {record.status || "—"}
                                  </Badge>
                                </td>

                                <td className="px-4 py-3 align-middle text-gray-700">
                                  <p className="font-medium">
                                    {record.className ||
                                      record.classId ||
                                      "—"}
                                  </p>
                                  <p className="mt-0.5 text-xs text-gray-400">
                                    Section{" "}
                                    {record.sectionName ||
                                      record.sectionId ||
                                      "—"}
                                  </p>
                                </td>

                                <td className="px-4 py-3 align-middle text-gray-700">
                                  <p className="font-medium">
                                    {record.markedByName ||
                                      record.markedBy ||
                                      "—"}
                                  </p>
                                  <p className="mt-0.5 text-xs text-gray-400">
                                    {formatDateTime(record.createdAt)}
                                  </p>
                                </td>

                                <td className="px-4 py-3 align-middle">
                                  {record.correctedAt ? (
                                    <>
                                      <p className="font-medium text-amber-700">
                                        Corrected by{" "}
                                        {record.correctedByName ||
                                          record.correctedBy ||
                                          "Admin"}
                                      </p>
                                      <p className="mt-0.5 text-xs text-gray-400">
                                        {record.previousStatus
                                          ? `${record.previousStatus} → `
                                          : ""}
                                        {record.status} ·{" "}
                                        {formatDateTime(record.correctedAt)}
                                      </p>
                                    </>
                                  ) : record.updatedBy ||
                                    record.updatedByName ? (
                                    <>
                                      <p className="font-medium text-indigo-700">
                                        Updated by{" "}
                                        {record.updatedByName ||
                                          record.updatedBy}
                                      </p>
                                      <p className="mt-0.5 text-xs text-gray-400">
                                        {formatDateTime(record.updatedAt)}
                                      </p>
                                    </>
                                  ) : (
                                    <span className="text-xs text-gray-400">
                                      No corrections
                                    </span>
                                  )}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    );
                  })()}
                </div>

                {/* History Pagination */}
                {historyTotal > 0 && (
                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-indigo-50 pt-4">
                    <p className="text-xs text-gray-500">
                      Showing {historyStart}–{historyEnd} of {historyTotal}{" "}
                      record{historyTotal === 1 ? "" : "s"}
                    </p>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setHistoryPage((current) =>
                            Math.max(1, current - 1)
                          )
                        }
                        disabled={historyPage <= 1 || historyLoading}
                        className="inline-flex items-center gap-1 rounded-xl border border-indigo-100 bg-white px-3 py-2 text-xs font-semibold text-[#3730A3] transition hover:bg-indigo-50 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <ChevronLeft size={14} />
                        Previous
                      </button>

                      <span className="text-xs font-medium text-gray-600">
                        Page {historyPage} of {historyTotalPages}
                      </span>

                      <button
                        type="button"
                        onClick={() =>
                          setHistoryPage((current) => current + 1)
                        }
                        disabled={
                          historyPage >= historyTotalPages || historyLoading
                        }
                        className="inline-flex items-center gap-1 rounded-xl border border-indigo-100 bg-white px-3 py-2 text-xs font-semibold text-[#3730A3] transition hover:bg-indigo-50 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        Next
                        <ChevronRight size={14} />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}
