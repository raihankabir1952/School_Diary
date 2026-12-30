"use client";

import { useEffect, useState } from "react";
import {
  Baby,
  CalendarDays,
  Clock,
  FileText,
  Loader2,
  Plus,
  RefreshCw,
} from "lucide-react";
import { toast } from "sonner";
import { authClient } from "@/lib/auth-client";

const API_URL =
  typeof window === "undefined" ? process.env.NEXT_PUBLIC_API_URL : "";

const initialForm = {
  studentId: "",
  leaveType: "CASUAL",
  startDate: "",
  endDate: "",
  reason: "",
};

const statusStyles = {
  PENDING: "bg-amber-100 text-amber-700",
  APPROVED: "bg-emerald-100 text-emerald-700",
  REJECTED: "bg-red-100 text-red-700",
};

const ParentLeavesPage = () => {
  const { data: session } = authClient.useSession();

  const [form, setForm] = useState(initialForm);
  const [children, setChildren] = useState([]);
  const [childrenLoading, setChildrenLoading] = useState(true);
  const [leaves, setLeaves] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  // Loading flags are set from event handlers; the effect reacts to the
  // refresh tick so no state updates run during the effect itself.
  const [refreshTick, setRefreshTick] = useState(0);

  useEffect(() => {
    let cancelled = false;

    // Linked children (the child must be linked before leave can be applied)
    const loadChildren = async () => {
      try {
        const response = await fetch(`${API_URL}/api/parents/children`, {
          credentials: "include",
        });

        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(result.message || "Failed to load your children.");
        }

        if (cancelled) return;

        const linkedChildren = result.data || [];
        setChildren(linkedChildren);

        setForm((previous) =>
          previous.studentId
            ? previous
            : { ...previous, studentId: linkedChildren[0]?.studentId || "" }
        );
      } catch (error) {
        if (cancelled) return;
        toast.error(error.message);
        setChildren([]);
      } finally {
        if (!cancelled) setChildrenLoading(false);
      }
    };

    const loadLeaves = async () => {
      try {
        const response = await fetch(`${API_URL}/api/leaves/parent/my`, {
          credentials: "include",
        });

        const result = await response.json();

        if (!response.ok) {
          throw new Error(result.message || "Failed to load applications.");
        }

        if (cancelled) return;

        setLeaves(result.data || []);
      } catch (error) {
        if (cancelled) return;
        toast.error(error.message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadChildren();
    loadLeaves();

    return () => {
      cancelled = true;
    };
  }, [refreshTick]);

  const refresh = () => {
    setLoading(true);
    setRefreshTick((tick) => tick + 1);
  };

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!form.studentId) {
      return toast.error("Please select a child.");
    }

    if (form.startDate > form.endDate) {
      return toast.error("End date cannot be before start date.");
    }

    try {
      setSubmitting(true);

      const response = await fetch(`${API_URL}/api/leaves/parent`, {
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

      setForm({ ...initialForm, studentId: form.studentId });
      setRefreshTick((tick) => tick + 1);
    } catch (error) {
      toast.error(error.message);
    } finally {
      setSubmitting(false);
    }
  };

  const selectedChild = children.find(
    (child) => child.studentId === form.studentId
  );

  return (
    <div className="space-y-8">
      {/* Page Heading */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">
          Leave Applications
        </h1>
        <p className="mt-1 text-sm text-gray-500">
          Submit leave applications for your linked children and track their
          status.
        </p>
      </div>

      {childrenLoading ? (
        <section className="rounded-2xl border border-indigo-100 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-center gap-2 py-8 text-sm text-gray-500">
            <Loader2 className="h-6 w-6 animate-spin text-[#3730A3]" />
            Loading your children...
          </div>
        </section>
      ) : children.length === 0 ? (
        <section className="rounded-2xl border border-indigo-100 bg-white p-10 text-center shadow-sm">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-indigo-100 text-[#3730A3]">
            <Baby size={26} />
          </div>
          <h2 className="mt-4 text-lg font-bold text-gray-900">
            No children linked yet
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-gray-500">
            You can apply for leave once the school administrator links a student
            to your account.
          </p>
        </section>
      ) : (
        /* Application Form */
        <section className="rounded-2xl border border-indigo-100 bg-white p-6 shadow-sm">
          <div className="mb-6 flex items-center gap-3">
            <div className="rounded-xl bg-indigo-100 p-3 text-[#3730A3]">
              <Plus size={22} />
            </div>
            <div>
              <h2 className="text-lg font-bold text-gray-900">
                Apply for Leave
              </h2>
              <p className="text-sm text-gray-500">
                Fill in the details of the leave request.
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="mb-2 block text-sm font-semibold text-gray-700">
                Child
              </label>

              <select
                name="studentId"
                value={form.studentId}
                onChange={handleChange}
                required
                className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm outline-none focus:border-[#3730A3] focus:ring-2 focus:ring-indigo-100"
              >
                {children.map((child) => (
                  <option key={child.studentId} value={child.studentId}>
                    {child.name} ({child.studentId})
                    {child.className ? ` — ${child.className}` : ""}
                  </option>
                ))}
              </select>

              {selectedChild && (
                <p className="mt-2 text-xs text-gray-500">
                  Applying for {selectedChild.name}
                  {selectedChild.sectionName
                    ? `, Section ${selectedChild.sectionName}`
                    : ""}
                  {selectedChild.rollNumber
                    ? `, Roll ${selectedChild.rollNumber}`
                    : ""}
                  .
                </p>
              )}
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-gray-700">
                Leave Type
              </label>

              <select
                name="leaveType"
                value={form.leaveType}
                onChange={handleChange}
                className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm outline-none focus:border-[#3730A3] focus:ring-2 focus:ring-indigo-100"
              >
                <option value="CASUAL">Casual Leave</option>
                <option value="SICK">Sick Leave</option>
                <option value="EMERGENCY">Emergency Leave</option>
                <option value="OTHER">Other</option>
              </select>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-semibold text-gray-700">
                  Start Date
                </label>

                <input
                  type="date"
                  name="startDate"
                  value={form.startDate}
                  onChange={handleChange}
                  min={new Date().toLocaleDateString("en-CA")}
                  required
                  className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-[#3730A3] focus:ring-2 focus:ring-indigo-100"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-gray-700">
                  End Date
                </label>

                <input
                  type="date"
                  name="endDate"
                  value={form.endDate}
                  onChange={handleChange}
                  min={form.startDate || new Date().toLocaleDateString("en-CA")}
                  required
                  className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-[#3730A3] focus:ring-2 focus:ring-indigo-100"
                />
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-gray-700">
                Reason for Leave
              </label>

              <textarea
                name="reason"
                value={form.reason}
                onChange={handleChange}
                placeholder="Explain why leave is needed..."
                rows={4}
                required
                maxLength={1000}
                className="w-full resize-none rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-[#3730A3] focus:ring-2 focus:ring-indigo-100"
              />
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={submitting}
                className="flex items-center gap-2 rounded-xl bg-[#3730A3] px-6 py-3 text-sm font-semibold text-white transition hover:bg-indigo-800 disabled:cursor-not-allowed disabled:opacity-60"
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
      )}

      {/* Application History */}
      <section className="rounded-2xl border border-indigo-100 bg-white p-6 shadow-sm">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-gray-900">
              My Leave Applications
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              Track all leave requests you submitted for your children.
            </p>
          </div>

          <button
            onClick={refresh}
            disabled={loading}
            className="flex items-center gap-2 rounded-lg border border-indigo-100 px-4 py-2 text-sm font-medium text-[#3730A3] hover:bg-indigo-50"
          >
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
            Refresh
          </button>
        </div>

        {loading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="animate-spin text-[#3730A3]" size={28} />
          </div>
        ) : leaves.length === 0 ? (
          <div className="py-12 text-center">
            <FileText size={38} className="mx-auto text-indigo-200" />
            <h3 className="mt-3 font-semibold text-gray-700">
              No Applications Yet
            </h3>
            <p className="mt-1 text-sm text-gray-500">
              Your submitted leave applications will appear here.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {leaves.map((leave) => (
              <div
                key={leave.leaveId}
                className="rounded-xl border border-gray-100 p-5 transition hover:border-indigo-100"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="font-bold text-gray-800">
                      {leave.leaveType} Leave
                    </h3>
                    <p className="mt-1 text-xs text-gray-400">
                      Application ID: {leave.leaveId}
                    </p>
                  </div>

                  <span
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${
                      statusStyles[leave.status] || "bg-gray-100 text-gray-600"
                    }`}
                  >
                    {leave.status}
                  </span>
                </div>

                {leave.childName && (
                  <p className="mt-3 flex items-center gap-2 text-sm font-medium text-[#3730A3]">
                    <Baby size={15} />
                    For {leave.childName}
                    {leave.childStudentId ? ` (${leave.childStudentId})` : ""}
                  </p>
                )}

                <div className="mt-4 flex flex-wrap gap-4 text-sm text-gray-600">
                  <span className="flex items-center gap-2">
                    <CalendarDays size={16} className="text-[#3730A3]" />
                    {leave.startDate} to {leave.endDate}
                  </span>

                  <span className="flex items-center gap-2">
                    <Clock size={16} className="text-[#3730A3]" />
                    {new Date(leave.createdAt).toLocaleDateString()}
                  </span>
                </div>

                <div className="mt-4 rounded-lg bg-[#F8F7FF] p-4">
                  <p className="text-xs font-semibold text-gray-500">
                    Reason
                  </p>
                  <p className="mt-1 text-sm text-gray-700">{leave.reason}</p>
                </div>

                {leave.status === "REJECTED" && leave.rejectionReason && (
                  <div className="mt-3 rounded-lg bg-red-50 p-4">
                    <p className="text-xs font-semibold text-red-700">
                      Rejection Reason
                    </p>
                    <p className="mt-1 text-sm text-red-600">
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

export default ParentLeavesPage;
