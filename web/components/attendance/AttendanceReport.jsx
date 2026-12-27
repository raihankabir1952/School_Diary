"use client";

import { useMemo, useState } from "react";
import {
  AlertCircle,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Loader2,
  RotateCcw,
  XCircle,
} from "lucide-react";
import { Badge, SectionCard } from "@/components/dashboard/widgets";
import {
  ATTENDANCE_STATUS_STYLES,
  LIMIT_OPTIONS,
  formatDateValue,
  formatDateTime,
  formatPercentage,
} from "./attendance-utils";

const filterInputClassName =
  "w-full rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm text-gray-700 outline-none transition focus:border-[#3730A3] focus:ring-2 focus:ring-indigo-100";

export default function AttendanceReport({
  summary,
  records,
  pagination,
  loading = false,
  error = "",
  onRetry,
  page = 1,
  limit = 20,
  onPageChange,
  onLimitChange,
  emptyTitle = "No Attendance Records",
  emptyDescription = "No attendance has been recorded yet.",
}) {
  const [dateFilter, setDateFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  const safeRecords = useMemo(
    () => (Array.isArray(records) ? records : []),
    [records]
  );

  const safePagination = pagination || {
    page,
    limit,
    total: safeRecords.length,
    totalPages: 1,
  };

  const currentPage = safePagination.page || page || 1;
  const currentLimit = safePagination.limit || limit || 20;
  const totalRecords = Number.isFinite(safePagination.total)
    ? safePagination.total
    : safeRecords.length;
  const totalPages = Math.max(1, safePagination.totalPages || 1);

  const rangeStart =
    totalRecords === 0 ? 0 : (currentPage - 1) * currentLimit + 1;
  const rangeEnd = Math.min(currentPage * currentLimit, totalRecords);

  const filteredRecords = useMemo(() => {
    return safeRecords.filter((record) => {
      const recordDate = String(record?.date || "").slice(0, 10);
      const matchesDate = !dateFilter || recordDate === dateFilter;
      const matchesStatus = !statusFilter || record?.status === statusFilter;

      return matchesDate && matchesStatus;
    });
  }, [safeRecords, dateFilter, statusFilter]);

  const hasPageFilters = Boolean(dateFilter || statusFilter);

  const resetPageFilters = () => {
    setDateFilter("");
    setStatusFilter("");
  };

  const goToPage = (nextPage) => {
    if (nextPage === currentPage || loading) return;
    resetPageFilters();
    onPageChange?.(nextPage);
  };

  const handleLimitChange = (event) => {
    const nextLimit = Number(event.target.value);

    if (nextLimit === currentLimit || loading) return;
    resetPageFilters();
    onLimitChange?.(nextLimit);
  };

  const stats = [
    {
      label: "Attendance Rate",
      value: formatPercentage(summary?.attendancePercentage),
      icon: CalendarDays,
      bg: "bg-sky-50",
      color: "text-sky-700",
    },
    {
      label: "Total Recorded Days",
      value: summary?.totalRecordedDays ?? 0,
      icon: ClipboardCheck,
      bg: "bg-indigo-50",
      color: "text-[#3730A3]",
    },
    {
      label: "Present Days",
      value: summary?.presentDays ?? 0,
      icon: CheckCircle2,
      bg: "bg-emerald-50",
      color: "text-emerald-700",
    },
    {
      label: "Absent Days",
      value: summary?.absentDays ?? 0,
      icon: XCircle,
      bg: "bg-red-50",
      color: "text-red-700",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Summary */}
      <section className="space-y-3">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {stats.map((stat) => {
            const Icon = stat.icon;

            return (
              <div
                key={stat.label}
                className="rounded-2xl border border-indigo-100 bg-white p-5 shadow-sm"
              >
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium text-gray-500">
                      {stat.label}
                    </p>
                    <p className="mt-2 text-2xl font-bold text-gray-900">
                      {loading && !summary
                        ? "..."
                        : error
                          ? "—"
                          : stat.value}
                    </p>
                  </div>
                  <div
                    className={`rounded-xl p-3 ${stat.bg} ${stat.color}`}
                  >
                    <Icon size={22} />
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {!error && summary && (
          <p className="text-xs text-gray-500">
            Summary is calculated from all recorded attendance days.
          </p>
        )}
      </section>

      {/* History */}
      <SectionCard
        title="Attendance History"
        subtitle={
          loading
            ? "Loading attendance history..."
            : error
              ? "Unable to load attendance history."
              : `${totalRecords} record${totalRecords === 1 ? "" : "s"} found`
        }
      >
        {loading ? (
          <div className="flex items-center justify-center gap-2 py-12 text-sm text-gray-500">
            <Loader2 className="h-6 w-6 animate-spin text-[#3730A3]" />
            Loading attendance history...
          </div>
        ) : error ? (
          <div className="flex flex-col items-center px-4 py-10 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-red-100 text-red-600">
              <AlertCircle size={22} />
            </div>
            <h4 className="mt-4 text-sm font-semibold text-gray-800">
              Failed to load attendance history
            </h4>
            <p className="mt-1 max-w-md text-sm text-gray-500">{error}</p>
            <button
              type="button"
              onClick={onRetry}
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#3730A3] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-800"
            >
              Try Again
            </button>
          </div>
        ) : safeRecords.length === 0 ? (
          <div className="flex flex-col items-center px-4 py-10 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-indigo-100 text-[#3730A3]">
              <ClipboardCheck size={22} />
            </div>
            <h4 className="mt-4 text-sm font-semibold text-gray-800">
              {emptyTitle}
            </h4>
            <p className="mt-1 max-w-md text-sm text-gray-500">
              {emptyDescription}
            </p>
          </div>
        ) : (
          <>
            {/* Page Filters */}
            <div className="mb-5 space-y-3">
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_auto]">
                <div>
                  <label
                    htmlFor="attendance-history-date"
                    className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-gray-500"
                  >
                    Date
                  </label>
                  <input
                    id="attendance-history-date"
                    type="date"
                    value={dateFilter}
                    onChange={(event) => setDateFilter(event.target.value)}
                    aria-label="Filter this page by date"
                    className={filterInputClassName}
                  />
                </div>

                <div>
                  <label
                    htmlFor="attendance-history-status"
                    className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-gray-500"
                  >
                    Status
                  </label>
                  <select
                    id="attendance-history-status"
                    value={statusFilter}
                    onChange={(event) => setStatusFilter(event.target.value)}
                    aria-label="Filter this page by status"
                    className={filterInputClassName}
                  >
                    <option value="">All Statuses</option>
                    <option value="PRESENT">PRESENT</option>
                    <option value="ABSENT">ABSENT</option>
                  </select>
                </div>

                <div className="flex items-end">
                  <button
                    type="button"
                    onClick={resetPageFilters}
                    disabled={!hasPageFilters}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-gray-300 px-4 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
                  >
                    <RotateCcw size={15} />
                    Reset Filters
                  </button>
                </div>
              </div>

              <p className="text-xs text-gray-500">
                Date and status filters apply to the{" "}
                {safeRecords.length === 1
                  ? "1 record"
                  : `${safeRecords.length} records`}{" "}
                on this page. Use pagination to browse older records.
              </p>
            </div>

            {filteredRecords.length === 0 ? (
              <div className="flex flex-col items-center rounded-xl border border-dashed border-indigo-100 px-4 py-10 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-indigo-100 text-[#3730A3]">
                  <CalendarDays size={22} />
                </div>
                <h4 className="mt-4 text-sm font-semibold text-gray-800">
                  No records match your filters
                </h4>
                <p className="mt-1 max-w-md text-sm text-gray-500">
                  Try a different date or status, or reset the filters to see
                  all records on this page.
                </p>
                <button
                  type="button"
                  onClick={resetPageFilters}
                  className="mt-4 inline-flex items-center gap-2 rounded-xl border border-gray-300 px-4 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50"
                >
                  <RotateCcw size={15} />
                  Reset Filters
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[760px] text-left">
                  <thead>
                    <tr className="border-b border-indigo-50 text-xs font-semibold uppercase tracking-wide text-gray-400">
                      <th className="px-4 py-3 pl-0 font-semibold">Date</th>
                      <th className="px-4 py-3 font-semibold">Status</th>
                      <th className="px-4 py-3 font-semibold">
                        Class &amp; Section
                      </th>
                      <th className="px-4 py-3 pr-0 font-semibold">
                        Recorded By
                      </th>
                    </tr>
                  </thead>

                  <tbody>
                    {filteredRecords.map((record) => (
                      <tr
                        key={
                          record.attendanceId ||
                          `${record.studentId}-${record.date}`
                        }
                        className="border-b border-indigo-50 last:border-b-0"
                      >
                        <td className="whitespace-nowrap px-4 py-3 pl-0 text-sm text-gray-700">
                          <span className="flex items-center gap-2">
                            <CalendarDays
                              size={15}
                              className="text-gray-400"
                            />
                            {formatDateValue(record.date)}
                          </span>
                        </td>

                        <td className="px-4 py-3">
                          <Badge
                            className={
                              ATTENDANCE_STATUS_STYLES[record.status] ||
                              "bg-gray-100 text-gray-600"
                            }
                          >
                            {record.status === "PRESENT" && (
                              <CheckCircle2 size={13} className="mr-1" />
                            )}
                            {record.status === "ABSENT" && (
                              <XCircle size={13} className="mr-1" />
                            )}
                            {record.status || "—"}
                          </Badge>
                          {record.previousStatus && record.correctedAt && (
                            <p className="mt-1 whitespace-nowrap text-[11px] font-medium text-gray-400">
                              Corrected from {record.previousStatus}
                            </p>
                          )}
                        </td>

                        <td className="px-4 py-3">
                          <p className="whitespace-nowrap text-sm font-medium text-gray-800">
                            {record.className || record.classId || "—"}
                          </p>
                          <p className="mt-0.5 whitespace-nowrap text-xs text-gray-400">
                            Section{" "}
                            {record.sectionName || record.sectionId || "—"}
                          </p>
                        </td>

                        <td className="px-4 py-3 pr-0">
                          <p className="whitespace-nowrap text-sm font-medium text-gray-800">
                            {record.markedByName || record.markedBy || "—"}
                          </p>
                          <p className="mt-0.5 whitespace-nowrap text-xs text-gray-400">
                            {formatDateTime(
                              record.correctedAt ||
                                record.updatedAt ||
                                record.createdAt
                            )}
                          </p>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* Pagination */}
            <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-indigo-50 pt-5">
              <p className="text-sm text-gray-500">
                Showing {rangeStart}–{rangeEnd} of {totalRecords} record
                {totalRecords === 1 ? "" : "s"}
              </p>

              <div className="flex flex-wrap items-center gap-3">
                <label className="flex items-center gap-2 text-sm text-gray-500">
                  Rows per page
                  <select
                    value={currentLimit}
                    onChange={handleLimitChange}
                    disabled={loading}
                    className="rounded-lg border border-gray-300 px-2 py-1.5 text-sm text-gray-700 outline-none focus:border-[#3730A3] disabled:cursor-not-allowed disabled:opacity-50"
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
                    onClick={() => goToPage(Math.max(1, currentPage - 1))}
                    disabled={currentPage <= 1 || loading}
                    className="flex items-center gap-1 rounded-lg border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <ChevronLeft size={15} />
                    Previous
                  </button>

                  <span className="text-sm font-medium text-gray-600">
                    Page {currentPage} of {totalPages}
                  </span>

                  <button
                    type="button"
                    onClick={() => goToPage(currentPage + 1)}
                    disabled={currentPage >= totalPages || loading}
                    className="flex items-center gap-1 rounded-lg border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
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
    </div>
  );
}
