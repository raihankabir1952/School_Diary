"use client";

import { useEffect, useState } from "react";
import { ClipboardCheck, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/dashboard/widgets";
import AttendanceReport from "@/components/attendance/AttendanceReport";
import {
  API_URL,
  getInitials,
  readResponse,
} from "@/components/attendance/attendance-utils";

const DEFAULT_LIMIT = 10;

export default function StudentAttendancePage() {
  const [student, setStudent] = useState(null);
  const [summary, setSummary] = useState(null);
  const [records, setRecords] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: DEFAULT_LIMIT,
    total: 0,
    totalPages: 1,
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(DEFAULT_LIMIT);
  const [reloadKey, setReloadKey] = useState(0);

  // Student identity is resolved from the session by the backend.
  // The frontend never sends a studentId for this endpoint.
  useEffect(() => {
    let cancelled = false;

    const loadAttendance = async () => {
      try {
        setLoading(true);
        setError("");

        const params = new URLSearchParams({
          page: String(page),
          limit: String(limit),
        });

        const response = await fetch(
          `${API_URL}/api/attendance/student/my?${params.toString()}`,
          {
            credentials: "include",
            cache: "no-store",
          }
        );
        const result = await readResponse(response);

        if (cancelled) return;

        const data = result.data || {};
        const nextRecords = Array.isArray(data.records) ? data.records : [];
        const nextPagination = result.pagination || {
          page,
          limit,
          total: nextRecords.length,
          totalPages: 1,
        };

        setStudent(data.student || null);
        setSummary(data.summary || null);
        setRecords(nextRecords);
        setPagination(nextPagination);

        if (
          Number.isFinite(nextPagination.totalPages) &&
          nextPagination.totalPages >= 1 &&
          page > nextPagination.totalPages
        ) {
          setPage(nextPagination.totalPages);
        }
      } catch (loadError) {
        if (cancelled) return;

        const message =
          loadError.message || "Failed to load your attendance.";
        setError(message);
        setStudent(null);
        setSummary(null);
        setRecords([]);
        toast.error(message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadAttendance();

    return () => {
      cancelled = true;
    };
  }, [page, limit, reloadKey]);

  const handleRefresh = () => {
    setLoading(true);
    setReloadKey((key) => key + 1);
  };

  const handleRetry = () => {
    setError("");
    setLoading(true);
    setReloadKey((key) => key + 1);
  };

  const handlePageChange = (nextPage) => {
    if (nextPage === page) return;
    setError("");
    setLoading(true);
    setPage(Math.max(1, nextPage));
  };

  const handleLimitChange = (nextLimit) => {
    if (nextLimit === limit) return;
    setError("");
    setLoading(true);
    setLimit(nextLimit);
    setPage(1);
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-start sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-indigo-100 text-[#3730A3]">
            <ClipboardCheck size={24} />
          </div>
          <div className="min-w-0">
            <h1 className="text-2xl font-bold tracking-tight text-[#1F2937] sm:text-3xl">
              My Attendance
            </h1>
            <p className="mt-1.5 text-sm leading-relaxed text-gray-500 sm:text-base">
              View your attendance summary and date-wise attendance history.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleRefresh}
          disabled={loading}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-indigo-100 bg-white px-4 py-2.5 text-sm font-semibold text-[#3730A3] transition hover:bg-indigo-50 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
        >
          <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
          Refresh
        </button>
      </div>

      {/* Student Profile */}
      {student && (
        <section className="rounded-2xl border border-indigo-100/70 bg-white p-5 shadow-sm sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-base font-bold text-[#3730A3]">
                {getInitials(student.name)}
              </div>
              <div className="min-w-0">
                <h2 className="truncate text-lg font-bold tracking-tight text-[#1F2937]">
                  {student.name || "Student"}
                </h2>
                <p className="mt-0.5 text-xs text-gray-500">
                  {student.studentId || "—"}
                </p>
              </div>
            </div>

            <Badge className="bg-indigo-50 text-[#3730A3]">
              {student.className || student.classId || "—"} / Section{" "}
              {student.sectionName || student.sectionId || "—"}
            </Badge>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-indigo-50 bg-[#F8F7FF] p-4">
              <p className="text-xs font-medium text-gray-500">Roll Number</p>
              <p className="mt-1 break-words text-sm font-semibold text-[#1F2937]">
                {student.rollNumber || "—"}
              </p>
            </div>

            <div className="rounded-xl border border-indigo-50 bg-[#F8F7FF] p-4">
              <p className="text-xs font-medium text-gray-500">Academic Year</p>
              <p className="mt-1 break-words text-sm font-semibold text-[#1F2937]">
                {student.academicYear || "—"}
              </p>
            </div>

            <div className="rounded-xl border border-indigo-50 bg-[#F8F7FF] p-4">
              <p className="text-xs font-medium text-gray-500">Account Status</p>
              <p className="mt-1 break-words text-sm font-semibold text-[#1F2937]">
                {student.accountStatus || "—"}
              </p>
            </div>
          </div>
        </section>
      )}

      {/* Summary and Attendance History */}
      <AttendanceReport
        summary={summary}
        records={records}
        pagination={pagination}
        loading={loading}
        error={error}
        onRetry={handleRetry}
        page={page}
        limit={limit}
        onPageChange={handlePageChange}
        onLimitChange={handleLimitChange}
        emptyTitle="No Attendance Records Yet"
        emptyDescription="Your attendance history will appear here once your teacher marks attendance."
      />
    </div>
  );
}
