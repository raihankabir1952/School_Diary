
"use client";

import { useEffect, useMemo, useState } from "react";
import {
  CalendarDays,
  Check,
  X,
  Clock,
  FileText,
  Search,
  Eye,
  CheckCircle2,
  XCircle,
  RefreshCw,
  User,
  Filter,
  AlertCircle,
  Loader2,
} from "lucide-react";
import { toast } from "sonner";

const API_URL =
  typeof window === "undefined" ? process.env.NEXT_PUBLIC_API_URL : "";
  
const statusStyles = {
  PENDING: "bg-amber-50 text-amber-700 border-amber-200",
  APPROVED: "bg-green-50 text-green-700 border-green-200",
  REJECTED: "bg-red-50 text-red-700 border-red-200",
};

const formatDate = (date) => {
  if (!date) return "N/A";

  return new Date(date).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

export default function AdminLeavesPage() {
  const [leaves, setLeaves] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const [selectedLeave, setSelectedLeave] = useState(null);
  const [rejectingLeave, setRejectingLeave] = useState(null);
  const [rejectionReason, setRejectionReason] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const fetchLeaves = async () => {
    try {
      setLoading(true);

      const response = await fetch(`${API_URL}/api/leaves/admin/all`, {
        credentials: "include",
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Failed to load applications.");
      }

      setLeaves(result.data || []);
    } catch (error) {
      toast.error(error.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLeaves();
  }, []);

  const statistics = useMemo(
    () => ({
      total: leaves.length,
      pending: leaves.filter((item) => item.status === "PENDING").length,
      approved: leaves.filter((item) => item.status === "APPROVED").length,
      rejected: leaves.filter((item) => item.status === "REJECTED").length,
    }),
    [leaves]
  );

  const filteredLeaves = useMemo(() => {
    return leaves.filter((leave) => {
      const matchesStatus =
        statusFilter === "ALL" || leave.status === statusFilter;

      const searchText = search.toLowerCase();

      const matchesSearch = [
        leave.leaveId,
        leave.applicantName,
        leave.applicantRole,
        leave.leaveType,
        leave.childName,
        leave.childStudentId,
      ].some((value) => String(value || "").toLowerCase().includes(searchText));

      return matchesStatus && matchesSearch;
    });
  }, [leaves, search, statusFilter]);

  const handleReview = async (leaveId, status, reason = "") => {
    try {
      setSubmitting(true);

      const response = await fetch(
        `${API_URL}/api/leaves/admin/${leaveId}/review`,
        {
          method: "PATCH",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            status,
            rejectionReason: reason,
          }),
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Failed to review application.");
      }

      toast.success(
        status === "APPROVED"
          ? "Leave application approved successfully."
          : "Leave application rejected successfully."
      );

      setSelectedLeave(null);
      setRejectingLeave(null);
      setRejectionReason("");

      await fetchLeaves();
    } catch (error) {
      toast.error(error.message || "Something went wrong.");
    } finally {
      setSubmitting(false);
    }
  };

  const StatCard = ({ title, count, icon: Icon, color, bg }) => (
    <div className="rounded-2xl border border-indigo-100/70 bg-white p-5 shadow-sm sm:p-6">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-medium text-gray-500">{title}</p>
          <h3 className="mt-2 text-2xl font-bold tracking-tight text-[#1F2937] sm:text-3xl">
            {count}
          </h3>
        </div>
        <div className={`shrink-0 rounded-xl p-3 ${bg}`}>
          <Icon size={22} className={color} />
        </div>
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:flex-wrap sm:items-start">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-sm text-gray-500">
            <span>Dashboard</span>
            <span>/</span>
            <span className="font-medium text-[#3730A3]">Leave Applications</span>
          </div>

          <h1 className="mt-2 text-2xl font-bold tracking-tight text-[#1F2937] sm:text-3xl">
            Leave Applications
          </h1>

          <p className="mt-1.5 text-sm leading-relaxed text-gray-500 sm:text-base">
            Manage and review teacher and parent leave applications.
          </p>
        </div>

        <button
          onClick={fetchLeaves}
          disabled={loading}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-indigo-100 bg-white px-4 py-2.5 text-sm font-semibold text-[#3730A3] shadow-sm transition hover:bg-indigo-50 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
        >
          <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
          Refresh
        </button>
      </div>

        {/* Statistics */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            title="Total Applications"
            count={statistics.total}
            icon={FileText}
            color="text-[#3730A3]"
            bg="bg-indigo-50"
          />

          <StatCard
            title="Pending"
            count={statistics.pending}
            icon={Clock}
            color="text-amber-600"
            bg="bg-amber-50"
          />

          <StatCard
            title="Approved"
            count={statistics.approved}
            icon={CheckCircle2}
            color="text-green-600"
            bg="bg-green-50"
          />

          <StatCard
            title="Rejected"
            count={statistics.rejected}
            icon={XCircle}
            color="text-red-600"
            bg="bg-red-50"
          />
        </div>

      {/* Applications */}
      <div className="rounded-2xl border border-indigo-100/70 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
          <div className="min-w-0">
            <h2 className="text-base font-bold tracking-tight text-[#1F2937] sm:text-lg">
              All Applications
            </h2>
            <p className="mt-1 text-sm leading-relaxed text-gray-500">
              Review and manage submitted leave requests.
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
            <div className="relative w-full sm:w-64">
              <Search
                size={16}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400"
              />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search applications..."
                className="w-full rounded-xl border border-indigo-100 bg-[#F8F7FF]/60 py-2.5 pl-10 pr-4 text-sm text-gray-800 outline-none transition placeholder:text-gray-400 focus:border-[#3730A3] focus:bg-white focus:ring-2 focus:ring-indigo-100"
              />
            </div>

            <div className="relative w-full sm:w-44">
              <Filter
                size={16}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400"
              />
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full appearance-none rounded-xl border border-indigo-100 bg-[#F8F7FF]/60 py-2.5 pl-9 pr-8 text-sm text-gray-800 outline-none transition focus:border-[#3730A3] focus:bg-white focus:ring-2 focus:ring-indigo-100"
              >
                <option value="ALL">All Status</option>
                <option value="PENDING">Pending</option>
                <option value="APPROVED">Approved</option>
                <option value="REJECTED">Rejected</option>
              </select>
            </div>
          </div>
        </div>

        {/* Table */}
        {loading ? (
          <div className="mt-5 flex flex-col items-center justify-center gap-3 rounded-2xl border border-indigo-50 bg-[#F8F7FF] px-4 py-14 text-center">
            <Loader2 size={28} className="animate-spin text-[#3730A3]" />
            <p className="text-sm text-gray-500">Loading applications...</p>
          </div>
        ) : filteredLeaves.length === 0 ? (
          <div className="mt-5 flex flex-col items-center rounded-2xl border border-dashed border-indigo-200 bg-white/70 px-5 py-10 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-indigo-100 text-[#3730A3]">
              <FileText size={22} />
            </div>
            <p className="mt-4 text-sm font-semibold text-[#1F2937]">
              No applications found
            </p>
            <p className="mt-1 max-w-md text-sm leading-relaxed text-gray-500">
              Try changing your search or status filter.
            </p>
          </div>
        ) : (
          <div className="mt-5 overflow-x-auto rounded-xl border border-indigo-100/70">
            <table className="w-full min-w-[850px] text-left text-sm">
              <thead className="bg-[#F8F7FF] text-xs uppercase tracking-wide text-gray-500">
                <tr>
                  <th className="px-4 py-3 font-semibold">Application</th>
                  <th className="px-4 py-3 font-semibold">Applicant</th>
                  <th className="px-4 py-3 font-semibold">Leave Type</th>
                  <th className="px-4 py-3 font-semibold">Duration</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 text-center font-semibold">
                    Action
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-indigo-50">
                {filteredLeaves.map((leave) => (
                  <tr
                    key={leave.leaveId}
                    className="transition hover:bg-indigo-50/30"
                  >
                    <td className="px-4 py-3 align-middle">
                      <p className="font-semibold text-[#3730A3]">
                        {leave.leaveId}
                      </p>
                      <p className="mt-1 text-xs text-gray-400">
                        {formatDate(leave.createdAt)}
                      </p>
                    </td>

                    <td className="px-4 py-3 align-middle">
                      <p className="font-semibold text-gray-800">
                        {leave.applicantName || "Unknown"}
                      </p>
                      <p className="mt-1 text-xs text-gray-500">
                        {leave.applicantRole || "TEACHER"}
                      </p>
                      {leave.childName && (
                        <p className="mt-1 break-words text-xs font-medium text-[#3730A3]">
                          For {leave.childName}
                          {leave.childStudentId
                            ? ` (${leave.childStudentId})`
                            : ""}
                        </p>
                      )}
                    </td>

                    <td className="px-4 py-3 align-middle">
                      <span className="inline-flex whitespace-nowrap rounded-lg bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-[#3730A3]">
                        {leave.leaveType}
                      </span>
                    </td>

                    <td className="whitespace-nowrap px-4 py-3 align-middle text-sm text-gray-600">
                      <p>{formatDate(leave.startDate)}</p>
                      <p className="mt-1 text-xs text-gray-400">
                        to {formatDate(leave.endDate)}
                      </p>
                    </td>

                    <td className="px-4 py-3 align-middle">
                      <span
                        className={`inline-flex whitespace-nowrap rounded-full border px-3 py-1 text-xs font-semibold ${statusStyles[leave.status] || "border-gray-200 bg-gray-50 text-gray-600"}`}
                      >
                        {leave.status}
                      </span>
                    </td>

                    <td className="px-4 py-3 align-middle">
                      <div className="flex items-center justify-center gap-2">
                        <button
                          type="button"
                          onClick={() => setSelectedLeave(leave)}
                          title="View Details"
                          aria-label={`View details for ${leave.leaveId}`}
                          className="rounded-xl border border-indigo-100 bg-white p-2 text-[#3730A3] transition hover:bg-indigo-50"
                        >
                          <Eye size={17} />
                        </button>

                        {leave.status === "PENDING" && (
                          <>
                            <button
                              type="button"
                              onClick={() =>
                                handleReview(leave.leaveId, "APPROVED")
                              }
                              title="Approve"
                              aria-label={`Approve ${leave.leaveId}`}
                              disabled={submitting}
                              className="rounded-xl border border-green-200 bg-white p-2 text-green-600 transition hover:bg-green-50 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              <Check size={17} />
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                setRejectingLeave(leave);
                                setRejectionReason("");
                              }}
                              title="Reject"
                              aria-label={`Reject ${leave.leaveId}`}
                              disabled={submitting}
                              className="rounded-xl border border-red-200 bg-white p-2 text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              <X size={17} />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="mt-5 border-t border-indigo-50 pt-4 text-sm text-gray-500">
          Showing{" "}
          <span className="font-semibold text-gray-800">
            {filteredLeaves.length}
          </span>{" "}
          of <span className="font-semibold text-gray-800">{leaves.length}</span>{" "}
          applications
        </div>
      </div>

      {/* Details Modal */}
      {selectedLeave && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
          onClick={() => setSelectedLeave(null)}
        >
          <div
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-5 shadow-xl sm:p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-indigo-50 pb-4">
              <div className="min-w-0">
                <h2 className="text-xl font-bold tracking-tight text-[#1F2937]">
                  Application Details
                </h2>
                <p className="mt-1 text-sm font-medium text-[#3730A3]">
                  {selectedLeave.leaveId}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setSelectedLeave(null)}
                aria-label="Close application details"
                className="rounded-xl p-2 text-gray-500 transition hover:bg-indigo-50 hover:text-[#3730A3]"
              >
                <X size={20} />
              </button>
            </div>

            <div className="mt-5 space-y-4">
              <div className="rounded-xl border border-indigo-50 bg-[#F8F7FF] p-4">
                <div className="flex items-center gap-3">
                  <div className="shrink-0 rounded-xl bg-white p-2.5 text-[#3730A3]">
                    <User size={20} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs text-gray-500">Applicant</p>
                    <p className="break-words font-semibold text-gray-800">
                      {selectedLeave.applicantName}
                    </p>
                    <p className="text-xs text-gray-500">
                      {selectedLeave.applicantRole}
                    </p>
                  </div>
                </div>

                {selectedLeave.childName && (
                  <div className="mt-4 flex items-center gap-3 border-t border-indigo-100/70 pt-4">
                    <div className="shrink-0 rounded-xl bg-white p-2.5 text-[#3730A3]">
                      <User size={20} />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs text-gray-500">Leave for Student</p>
                      <p className="break-words font-semibold text-gray-800">
                        {selectedLeave.childName}
                      </p>
                      <p className="text-xs text-gray-500">
                        {selectedLeave.childStudentId}
                      </p>
                    </div>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-indigo-50 bg-[#F8F7FF] p-4">
                  <p className="text-xs text-gray-500">Leave Type</p>
                  <p className="mt-1 break-words font-semibold text-gray-800">
                    {selectedLeave.leaveType}
                  </p>
                </div>

                <div className="rounded-xl border border-indigo-50 bg-[#F8F7FF] p-4">
                  <p className="text-xs text-gray-500">Status</p>
                  <p className="mt-1 font-semibold text-gray-800">
                    {selectedLeave.status}
                  </p>
                </div>

                <div className="rounded-xl border border-indigo-50 bg-[#F8F7FF] p-4">
                  <p className="text-xs text-gray-500">Start Date</p>
                  <p className="mt-1 font-semibold text-gray-800">
                    {formatDate(selectedLeave.startDate)}
                  </p>
                </div>

                <div className="rounded-xl border border-indigo-50 bg-[#F8F7FF] p-4">
                  <p className="text-xs text-gray-500">End Date</p>
                  <p className="mt-1 font-semibold text-gray-800">
                    {formatDate(selectedLeave.endDate)}
                  </p>
                </div>
              </div>

              <div>
                <p className="mb-2 block text-sm font-medium text-gray-700">
                  Reason for Leave
                </p>
                <div className="whitespace-pre-wrap break-words rounded-xl border border-indigo-50 bg-[#F8F7FF] p-4 text-sm leading-relaxed text-gray-600">
                  {selectedLeave.reason}
                </div>
              </div>

              {selectedLeave.status === "REJECTED" &&
                selectedLeave.rejectionReason && (
                  <div className="rounded-xl border border-red-100 bg-red-50 p-4">
                    <p className="text-sm font-semibold text-red-700">
                      Rejection Reason
                    </p>
                    <p className="mt-1 break-words text-sm leading-relaxed text-red-600">
                      {selectedLeave.rejectionReason}
                    </p>
                  </div>
                )}
            </div>

            {selectedLeave.status === "PENDING" && (
              <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row">
                <button
                  type="button"
                  onClick={() => {
                    setRejectingLeave(selectedLeave);
                    setSelectedLeave(null);
                    setRejectionReason("");
                  }}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-red-200 bg-white px-4 py-2.5 text-sm font-semibold text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  Reject
                </button>

                <button
                  type="button"
                  onClick={() =>
                    handleReview(selectedLeave.leaveId, "APPROVED")
                  }
                  disabled={submitting}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#3730A3] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-800 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {submitting && <Loader2 size={16} className="animate-spin" />}
                  Approve Application
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Reject Modal */}
      {rejectingLeave && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl bg-white p-5 shadow-xl sm:p-6">
            <div className="flex items-start gap-3">
              <div className="shrink-0 rounded-xl bg-red-50 p-3 text-red-600">
                <AlertCircle size={22} />
              </div>
              <div className="min-w-0">
                <h2 className="text-lg font-bold tracking-tight text-[#1F2937]">
                  Reject Application
                </h2>
                <p className="mt-0.5 text-sm text-gray-500">
                  {rejectingLeave.leaveId}
                </p>
              </div>
            </div>

            <label className="mb-2 mt-5 block text-sm font-medium text-gray-700">
              Rejection Reason <span className="text-red-500">*</span>
            </label>

            <textarea
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              rows={4}
              placeholder="Write the reason for rejecting this application..."
              className="w-full resize-none rounded-xl border border-indigo-100 bg-[#F8F7FF]/60 px-4 py-2.5 text-sm text-gray-800 outline-none transition placeholder:text-gray-400 focus:border-[#3730A3] focus:bg-white focus:ring-2 focus:ring-indigo-100"
            />

            <div className="mt-5 flex flex-col-reverse gap-3 sm:flex-row">
              <button
                type="button"
                onClick={() => setRejectingLeave(null)}
                disabled={submitting}
                className="inline-flex flex-1 items-center justify-center rounded-xl border border-indigo-100 bg-white px-4 py-2.5 text-sm font-semibold text-[#3730A3] transition hover:bg-indigo-50 disabled:cursor-not-allowed disabled:opacity-60"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={() => {
                  if (!rejectionReason.trim()) {
                    toast.error("Please provide a rejection reason.");
                    return;
                  }

                  handleReview(
                    rejectingLeave.leaveId,
                    "REJECTED",
                    rejectionReason.trim()
                  );
                }}
                disabled={submitting}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submitting && <Loader2 size={16} className="animate-spin" />}
                {submitting ? "Rejecting..." : "Confirm Reject"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
