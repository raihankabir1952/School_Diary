"use client";

import { useEffect, useState } from "react";
import {
  CalendarDays,
  Clock,
  FileText,
  Loader2,
  Plus,
  RefreshCw,
} from "lucide-react";
import { toast } from "sonner";

const API_URL =
  typeof window === "undefined" ? process.env.NEXT_PUBLIC_API_URL : "";

const initialForm = {
  leaveType: "CASUAL",
  startDate: "",
  endDate: "",
  reason: "",
};

const inputClassName =
  "w-full rounded-xl border border-indigo-100 bg-[#F8F7FF]/60 px-4 py-2.5 text-sm text-gray-800 outline-none transition placeholder:text-gray-400 focus:border-[#3730A3] focus:bg-white focus:ring-2 focus:ring-indigo-100 disabled:cursor-not-allowed disabled:opacity-60";

const labelClassName = "mb-2 block text-sm font-medium text-gray-700";

const statusStyles = {
  PENDING: "bg-amber-100 text-amber-700",
  APPROVED: "bg-emerald-100 text-emerald-700",
  REJECTED: "bg-red-100 text-red-700",
};

const TeacherLeavesPage = () => {
  const [form, setForm] = useState(initialForm);
  const [leaves, setLeaves] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const fetchLeaves = async () => {
    try {
      setLoading(true);

      const response = await fetch(`${API_URL}/api/leaves/my`, {
        credentials: "include",
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Failed to load applications.");
      }

      setLeaves(result.data || []);
    } catch (error) {
      toast.error(error.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLeaves();
  }, []);

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (form.startDate > form.endDate) {
      return toast.error("End date cannot be before start date.");
    }

    try {
      setSubmitting(true);

      const response = await fetch(`${API_URL}/api/leaves`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify(form),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Failed to submit application.");
      }

      toast.success("Leave application submitted successfully!");

      setForm(initialForm);
      fetchLeaves();
    } catch (error) {
      toast.error(error.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Heading */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#1F2937] sm:text-3xl">
          Leave Applications
        </h1>
        <p className="mt-1.5 text-sm leading-relaxed text-gray-500 sm:text-base">
          Apply for leave and track your application status.
        </p>
      </div>

      {/* Application Form */}
      <section className="rounded-2xl border border-indigo-100/70 bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-6 flex items-start gap-3">
          <div className="rounded-xl bg-indigo-100 p-3 text-[#3730A3]">
            <Plus size={22} />
          </div>
          <div className="min-w-0">
            <h2 className="text-lg font-bold tracking-tight text-[#1F2937]">
              Apply for Leave
            </h2>
            <p className="mt-0.5 text-sm leading-relaxed text-gray-500">
              Fill in the details of your leave request.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label htmlFor="leave-type" className={labelClassName}>
              Leave Type
            </label>

            <select
              id="leave-type"
              name="leaveType"
              value={form.leaveType}
              onChange={handleChange}
              className={inputClassName}
            >
              <option value="CASUAL">Casual Leave</option>
              <option value="SICK">Sick Leave</option>
              <option value="EMERGENCY">Emergency Leave</option>
              <option value="OTHER">Other</option>
            </select>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="leave-start-date" className={labelClassName}>
                Start Date
              </label>

              <input
                id="leave-start-date"
                type="date"
                name="startDate"
                value={form.startDate}
                onChange={handleChange}
                min={new Date().toLocaleDateString("en-CA")}
                required
                className={inputClassName}
              />
            </div>

            <div>
              <label htmlFor="leave-end-date" className={labelClassName}>
                End Date
              </label>

              <input
                id="leave-end-date"
                type="date"
                name="endDate"
                value={form.endDate}
                onChange={handleChange}
                min={form.startDate || new Date().toLocaleDateString("en-CA")}
                required
                className={inputClassName}
              />
            </div>
          </div>

          <div>
            <label htmlFor="leave-reason" className={labelClassName}>
              Reason for Leave
            </label>

            <textarea
              id="leave-reason"
              name="reason"
              value={form.reason}
              onChange={handleChange}
              placeholder="Explain why you need leave..."
              rows={4}
              required
              maxLength={1000}
              className={`${inputClassName} resize-none`}
            />
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#3730A3] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-800 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
            >
              {submitting ? (
                <Loader2 size={18} className="animate-spin" />
              ) : (
                <CalendarDays size={18} />
              )}
              {submitting ? "Submitting..." : "Submit Application"}
            </button>
          </div>
        </form>
      </section>

      {/* Application History */}
      <section className="rounded-2xl border border-indigo-100/70 bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-start sm:justify-between">
          <div className="min-w-0">
            <h2 className="text-lg font-bold tracking-tight text-[#1F2937]">
              My Leave Applications
            </h2>
            <p className="mt-0.5 text-sm leading-relaxed text-gray-500">
              Track all your submitted leave requests.
            </p>
          </div>

          <button
            type="button"
            onClick={fetchLeaves}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-indigo-100 bg-white px-4 py-2.5 text-sm font-semibold text-[#3730A3] shadow-sm transition hover:bg-indigo-50 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
            Refresh
          </button>
        </div>

        {loading ? (
          <div className="flex min-h-40 flex-col items-center justify-center gap-3 rounded-xl border border-indigo-50 bg-[#F8F7FF] px-4 py-8">
            <Loader2 className="h-7 w-7 animate-spin text-[#3730A3]" />
            <p className="text-sm text-gray-500">Loading applications...</p>
          </div>
        ) : leaves.length === 0 ? (
          <div className="flex flex-col items-center rounded-2xl border border-dashed border-indigo-200 bg-white/70 px-5 py-10 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-indigo-100 text-[#3730A3]">
              <FileText size={22} />
            </div>
            <h3 className="mt-4 text-sm font-semibold text-gray-800">
              No Applications Yet
            </h3>
            <p className="mt-1 max-w-xs text-sm leading-relaxed text-gray-500">
              Your submitted leave applications will appear here.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {leaves.map((leave) => (
              <div
                key={leave.leaveId}
                className="rounded-xl border border-indigo-50 bg-[#F8F7FF] p-4 transition hover:border-indigo-100 sm:p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="break-words font-bold text-[#1F2937]">
                      {leave.leaveType} Leave
                    </h3>
                    <p className="mt-1 break-all text-xs text-gray-400">
                      Application ID: {leave.leaveId}
                    </p>
                  </div>

                  <span
                    className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${
                      statusStyles[leave.status] || "bg-gray-100 text-gray-600"
                    }`}
                  >
                    {leave.status}
                  </span>
                </div>

                <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-sm text-gray-600">
                  <span className="flex items-center gap-2">
                    <CalendarDays size={16} className="shrink-0 text-[#3730A3]" />
                    {leave.startDate} to {leave.endDate}
                  </span>

                  <span className="flex items-center gap-2">
                    <Clock size={16} className="shrink-0 text-[#3730A3]" />
                    {new Date(leave.createdAt).toLocaleDateString()}
                  </span>
                </div>

                <div className="mt-4 rounded-xl border border-indigo-100/70 bg-white p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                    Reason
                  </p>
                  <p className="mt-1 whitespace-pre-wrap break-words text-sm leading-relaxed text-gray-700">
                    {leave.reason}
                  </p>
                </div>

                {leave.status === "REJECTED" && leave.rejectionReason && (
                  <div className="mt-3 rounded-xl border border-red-200 bg-red-50 p-4">
                    <p className="text-xs font-semibold text-red-700">
                      Rejection Reason
                    </p>
                    <p className="mt-1 break-words text-sm text-red-600">
                      {leave.rejectionReason}
                    </p>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

export default TeacherLeavesPage;
