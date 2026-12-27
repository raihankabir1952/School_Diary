"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  Baby,
  ClipboardCheck,
  GraduationCap,
  Loader2,
  RefreshCw,
  User,
} from "lucide-react";
import { toast } from "sonner";
import { SectionCard } from "@/components/dashboard/widgets";
import AttendanceReport from "@/components/attendance/AttendanceReport";
import {
  API_URL,
  readResponse,
} from "@/components/attendance/attendance-utils";

const DEFAULT_LIMIT = 10;

export default function ParentAttendancePage() {
  const [children, setChildren] = useState([]);
  const [selectedStudentId, setSelectedStudentId] = useState("");
  const [childrenLoading, setChildrenLoading] = useState(true);
  const [childrenError, setChildrenError] = useState("");
  const [childrenReloadKey, setChildrenReloadKey] = useState(0);

  const [summary, setSummary] = useState(null);
  const [records, setRecords] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: DEFAULT_LIMIT,
    total: 0,
    totalPages: 1,
  });
  const [loadingAttendance, setLoadingAttendance] = useState(false);
  const [attendanceError, setAttendanceError] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(DEFAULT_LIMIT);
  const [attendanceReloadKey, setAttendanceReloadKey] = useState(0);

  // Load linked children for the authenticated parent.
  useEffect(() => {
    let cancelled = false;

    const loadChildren = async () => {
      try {
        setChildrenLoading(true);
        setChildrenError("");

        const response = await fetch(`${API_URL}/api/parents/children`, {
          credentials: "include",
          cache: "no-store",
        });
        const result = await readResponse(response);

        if (cancelled) return;

        const loadedChildren = Array.isArray(result.data) ? result.data : [];

        setChildren(loadedChildren);
        setSummary(null);
        setRecords([]);
        setAttendanceError("");
        setPage(1);
        setPagination((previous) => ({
          page: 1,
          limit: previous.limit,
          total: 0,
          totalPages: 1,
        }));

        if (loadedChildren.length > 0) {
          setSelectedStudentId((current) => {
            const stillLinked = loadedChildren.some(
              (child) => child.studentId === current
            );

            return stillLinked ? current : loadedChildren[0].studentId;
          });
          setLoadingAttendance(true);
          setAttendanceReloadKey((key) => key + 1);
        } else {
          setSelectedStudentId("");
          setLoadingAttendance(false);
        }
      } catch (loadError) {
        if (cancelled) return;

        const message =
          loadError.message || "Failed to load linked children.";
        setChildrenError(message);
        setChildren([]);
        setSelectedStudentId("");
        setSummary(null);
        setRecords([]);
        setLoadingAttendance(false);
        toast.error(message);
      } finally {
        if (!cancelled) setChildrenLoading(false);
      }
    };

    loadChildren();

    return () => {
      cancelled = true;
    };
  }, [childrenReloadKey]);

  // Load the selected linked child's attendance. The backend verifies the
  // parent-child relationship; the frontend only sends the selected ID.
  useEffect(() => {
    if (!selectedStudentId) return undefined;

    let cancelled = false;

    const loadAttendance = async () => {
      try {
        setLoadingAttendance(true);
        setAttendanceError("");

        const params = new URLSearchParams({
          studentId: selectedStudentId,
          page: String(page),
          limit: String(limit),
        });

        const response = await fetch(
          `${API_URL}/api/attendance/parent/my?${params.toString()}`,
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

        const message = loadError.message || "Failed to load attendance.";
        setAttendanceError(message);
        setSummary(null);
        setRecords([]);
        toast.error(message);
      } finally {
        if (!cancelled) setLoadingAttendance(false);
      }
    };

    loadAttendance();

    return () => {
      cancelled = true;
    };
  }, [
    selectedStudentId,
    page,
    limit,
    attendanceReloadKey,
  ]);

  const selectedChild = useMemo(
    () =>
      children.find((child) => child.studentId === selectedStudentId) || null,
    [children, selectedStudentId]
  );

  const handleRefresh = () => {
    setChildrenError("");
    setChildrenLoading(true);
    setChildrenReloadKey((key) => key + 1);
  };

  const handleChildrenRetry = () => {
    setChildrenError("");
    setChildrenLoading(true);
    setChildrenReloadKey((key) => key + 1);
  };

  const handleChildChange = (event) => {
    const nextStudentId = event.target.value;

    if (!nextStudentId || nextStudentId === selectedStudentId) return;

    setSelectedStudentId(nextStudentId);
    setPage(1);
    setSummary(null);
    setRecords([]);
    setAttendanceError("");
    setPagination((previous) => ({
      page: 1,
      limit: previous.limit,
      total: 0,
      totalPages: 1,
    }));
    setLoadingAttendance(true);
  };

  const handleAttendanceRetry = () => {
    setAttendanceError("");
    setLoadingAttendance(true);
    setAttendanceReloadKey((key) => key + 1);
  };

  const handlePageChange = (nextPage) => {
    if (nextPage === page) return;
    setAttendanceError("");
    setLoadingAttendance(true);
    setPage(Math.max(1, nextPage));
  };

  const handleLimitChange = (nextLimit) => {
    if (nextLimit === limit) return;
    setAttendanceError("");
    setLoadingAttendance(true);
    setLimit(nextLimit);
    setPage(1);
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="rounded-xl bg-indigo-100 p-3 text-[#3730A3]">
            <ClipboardCheck size={24} />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-900 sm:text-3xl">
              Child Attendance
            </h1>
            <p className="mt-1 text-sm text-gray-500">
              View attendance summaries and date-wise history for your linked
              children.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleRefresh}
          disabled={childrenLoading || loadingAttendance}
          className="flex items-center gap-2 rounded-xl border border-indigo-200 bg-white px-4 py-2.5 text-sm font-medium text-[#3730A3] transition hover:bg-indigo-50 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <RefreshCw
            size={16}
            className={
              childrenLoading || loadingAttendance ? "animate-spin" : ""
            }
          />
          Refresh
        </button>
      </div>

      {childrenLoading ? (
        <SectionCard
          title="Linked Children"
          subtitle="Loading your linked children..."
        >
          <div className="flex items-center justify-center gap-2 py-12 text-sm text-gray-500">
            <Loader2 className="h-6 w-6 animate-spin text-[#3730A3]" />
            Loading your linked children...
          </div>
        </SectionCard>
      ) : childrenError ? (
        <SectionCard
          title="Linked Children"
          subtitle="Unable to load your linked children."
        >
          <div className="flex flex-col items-center px-4 py-10 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-red-100 text-red-600">
              <AlertCircle size={22} />
            </div>
            <h4 className="mt-4 text-sm font-semibold text-gray-800">
              Failed to load linked children
            </h4>
            <p className="mt-1 max-w-md text-sm text-gray-500">
              {childrenError}
            </p>
            <button
              type="button"
              onClick={handleChildrenRetry}
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#3730A3] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-800"
            >
              <RefreshCw size={16} />
              Try Again
            </button>
          </div>
        </SectionCard>
      ) : children.length === 0 ? (
        <SectionCard
          title="Linked Children"
          subtitle="No student account is currently linked to your parent account."
        >
          <div className="flex flex-col items-center px-4 py-10 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-indigo-100 text-[#3730A3]">
              <Baby size={26} />
            </div>
            <h4 className="mt-4 text-base font-semibold text-gray-800">
              No Linked Children Yet
            </h4>
            <p className="mt-1 max-w-md text-sm text-gray-500">
              Attendance will be available here once the school administrator
              links a student to your parent account.
            </p>
          </div>
        </SectionCard>
      ) : (
        <>
          {/* Child Selector */}
          <SectionCard
            title="Select Child"
            subtitle="Choose a linked child to view their attendance summary and history."
          >
            <label
              htmlFor="parent-attendance-child"
              className="mb-2 block text-sm font-semibold text-gray-700"
            >
              Linked Child
            </label>

            <select
              id="parent-attendance-child"
              value={selectedStudentId}
              onChange={handleChildChange}
              className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm text-gray-700 outline-none transition focus:border-[#3730A3] focus:ring-2 focus:ring-indigo-100"
            >
              {children.map((child) => (
                <option key={child.studentId} value={child.studentId}>
                  {child.name || "Student"} ({child.studentId})
                </option>
              ))}
            </select>

            {selectedChild && (
              <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-indigo-50 pt-4 text-sm text-gray-600">
                <span className="flex items-center gap-1.5">
                  <GraduationCap size={16} className="text-[#3730A3]" />
                  {selectedChild.className || "Class"} / Section{" "}
                  {selectedChild.sectionName || "—"}
                </span>

                <span className="flex items-center gap-1.5">
                  <User size={16} className="text-[#3730A3]" />
                  {selectedChild.studentId || "—"}
                </span>

                {selectedChild.rollNumber && (
                  <span className="flex items-center gap-1.5">
                    <ClipboardCheck size={16} className="text-[#3730A3]" />
                    Roll No: {selectedChild.rollNumber}
                  </span>
                )}
              </div>
            )}
          </SectionCard>

          {/* Summary and Attendance History */}
          <AttendanceReport
            key={selectedStudentId}
            summary={summary}
            records={records}
            pagination={pagination}
            loading={loadingAttendance}
            error={attendanceError}
            onRetry={handleAttendanceRetry}
            page={page}
            limit={limit}
            onPageChange={handlePageChange}
            onLimitChange={handleLimitChange}
            emptyTitle="No Attendance Records Yet"
            emptyDescription="This child does not have any attendance records yet."
          />
        </>
      )}
    </div>
  );
}
