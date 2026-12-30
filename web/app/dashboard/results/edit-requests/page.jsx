"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
    AlertCircle,
    ArrowLeft,
    CheckCircle2,
    Inbox,
    Loader2,
    RefreshCw,
    Search,
    XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { Badge, SectionCard } from "@/components/dashboard/widgets";

const API_URL =
  typeof window === "undefined" ? process.env.NEXT_PUBLIC_API_URL : "";
  
const inputClassName =
    "w-full rounded-lg border border-gray-300 px-4 py-3 text-sm text-gray-700 outline-none transition focus:border-[#3730A3] focus:ring-2 focus:ring-indigo-100";

const statusStyles = {
    PENDING: "bg-amber-100 text-amber-700",
    APPROVED: "bg-emerald-100 text-emerald-700",
    REJECTED: "bg-red-100 text-red-700",
    COMPLETED: "bg-indigo-100 text-[#3730A3]",
};

export default function EditRequestsPage() {
    const [requests, setRequests] = useState([]);
    const [statusFilter, setStatusFilter] = useState("PENDING");

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const [reviewTarget, setReviewTarget] = useState(null);
    const [reviewAction, setReviewAction] = useState("APPROVED");
    const [reviewNote, setReviewNote] = useState("");
    const [submitting, setSubmitting] = useState(false);

    const [reloadKey, setReloadKey] = useState(0);
    const reload = () => setReloadKey((key) => key + 1);

    useEffect(() => {
        let cancelled = false;

        // Loader lives inside the effect so no state is set synchronously
        // during the effect body (react-hooks/set-state-in-effect).
        const load = async () => {
            try {
                setLoading(true);
                setError(null);

                const params = new URLSearchParams();
                if (statusFilter) params.set("status", statusFilter);

                const response = await fetch(
                    `${API_URL}/api/exams/edit-requests?${params}`,
                    { credentials: "include" }
                );
                const result = await response.json();

                if (!response.ok || !result.success) {
                    throw new Error(
                        result.message || "Failed to fetch edit requests."
                    );
                }

                if (cancelled) return;

                setRequests(Array.isArray(result.data) ? result.data : []);
            } catch (err) {
                if (cancelled) return;
                setError(err.message);
                setRequests([]);
                toast.error(err.message);
            } finally {
                if (!cancelled) setLoading(false);
            }
        };

        load();
        return () => {
            cancelled = true;
        };
    }, [statusFilter, reloadKey]);

    const openReview = (request, action) => {
        setReviewTarget(request);
        setReviewAction(action);
        setReviewNote("");
    };

    const handleReview = async () => {
        if (!reviewTarget) return;

        if (reviewAction === "REJECTED" && reviewNote.trim().length < 3) {
            toast.error("Add a short note explaining the rejection.");
            return;
        }

        setSubmitting(true);

        try {
            const response = await fetch(
                `${API_URL}/api/exams/edit-requests/${reviewTarget.requestId}`,
                {
                    method: "PATCH",
                    headers: { "Content-Type": "application/json" },
                    credentials: "include",
                    body: JSON.stringify({
                        action: reviewAction,
                        reviewNote: reviewNote.trim(),
                    }),
                }
            );

            const result = await response.json();

            if (!response.ok || !result.success) {
                throw new Error(
                    result.message || "Failed to review edit request."
                );
            }

            toast.success(
                `Edit request ${reviewAction.toLowerCase()} successfully.`
            );
            setReviewTarget(null);
            reload();
        } catch (err) {
            toast.error(err.message);
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="space-y-6">
            <div>
                <Link
                    href="/dashboard/results"
                    className="mb-4 inline-flex items-center gap-2 text-sm font-medium text-gray-500 transition hover:text-indigo-600"
                >
                    <ArrowLeft size={17} />
                    Back to Results
                </Link>

                <div className="flex flex-wrap items-center justify-between gap-4">
                    <div className="flex items-center gap-4">
                        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-indigo-100 text-indigo-600">
                            <Inbox size={27} />
                        </div>
                        <div>
                            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#5B54B3]">
                                Academics
                            </p>
                            <h2 className="mt-1 text-2xl font-semibold tracking-tight text-[#111827] sm:text-[30px] sm:leading-tight">
                                Edit Requests
                            </h2>
                            <p className="mt-1 text-sm text-[#6B7280]">
                                Approve or reject teacher requests to edit
                                submitted marks.
                            </p>
                        </div>
                    </div>

                    <button
                        onClick={reload}
                        className="flex items-center gap-2 rounded-xl border border-gray-300 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-indigo-50"
                    >
                        <RefreshCw size={15} />
                        Refresh
                    </button>
                </div>
            </div>

            <SectionCard title="Requests" subtitle="Filter by request status.">
                <div className="mb-6 flex flex-wrap items-center gap-3">
                    <div className="flex flex-wrap gap-2">
                        {["", "PENDING", "APPROVED", "REJECTED", "COMPLETED"].map(
                            (status) => (
                                <button
                                    key={status || "ALL"}
                                    type="button"
                                    onClick={() => {
                                        setStatusFilter(status);
                                    }}
                                    className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
                                        statusFilter === status
                                            ? "bg-[#3730A3] text-white"
                                            : "border border-gray-200 bg-white text-gray-600 hover:bg-indigo-50"
                                    }`}
                                >
                                    {status || "All"}
                                </button>
                            )
                        )}
                    </div>
                </div>

                {loading ? (
                    <div className="flex items-center justify-center gap-2 py-10 text-sm text-gray-500">
                        <Loader2 className="h-6 w-6 animate-spin text-[#3730A3]" />
                        Loading edit requests...
                    </div>
                ) : error ? (
                    <div className="flex flex-col items-center px-4 py-10 text-center">
                        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-red-100 text-red-600">
                            <AlertCircle size={22} />
                        </div>
                        <h4 className="mt-4 text-sm font-semibold text-gray-800">
                            Failed to load edit requests
                        </h4>
                        <p className="mt-1 max-w-md text-sm text-gray-500">
                            {error}
                        </p>
                        <button
                            onClick={reload}
                            className="mt-4 rounded-lg border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-700 transition hover:bg-gray-50"
                        >
                            Try again
                        </button>
                    </div>
                ) : requests.length === 0 ? (
                    <div className="flex flex-col items-center px-4 py-10 text-center">
                        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-indigo-100 text-[#3730A3]">
                            <Inbox size={22} />
                        </div>
                        <h4 className="mt-4 text-sm font-semibold text-gray-800">
                            No edit requests found
                        </h4>
                        <p className="mt-1 max-w-md text-sm text-gray-500">
                            {statusFilter
                                ? `No ${statusFilter.toLowerCase()} requests.`
                                : "Teachers have not requested any mark edits yet."}
                        </p>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[900px] text-left">
                            <thead>
                                <tr className="border-b border-indigo-50 text-xs font-semibold uppercase tracking-wide text-gray-400">
                                    <th className="pb-3 pr-4">Request</th>
                                    <th className="pb-3 pr-4">Exam</th>
                                    <th className="pb-3 pr-4">
                                        Class / Section
                                    </th>
                                    <th className="pb-3 pr-4">Subject</th>
                                    <th className="pb-3 pr-4">Teacher</th>
                                    <th className="pb-3 pr-4">Reason</th>
                                    <th className="pb-3 pr-4">Status</th>
                                    <th className="pb-3">Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {requests.map((request) => (
                                    <tr
                                        key={request.requestId}
                                        className="border-b border-indigo-50 last:border-b-0"
                                    >
                                        <td className="whitespace-nowrap py-3 pr-4 text-sm font-semibold text-gray-800">
                                            {request.requestId}
                                            <span className="block text-xs font-normal text-gray-400">
                                                {new Date(
                                                    request.createdAt
                                                ).toLocaleDateString()}
                                            </span>
                                        </td>
                                        <td className="whitespace-nowrap py-3 pr-4 text-sm text-gray-600">
                                            {request.examName}
                                        </td>
                                        <td className="whitespace-nowrap py-3 pr-4 text-sm text-gray-600">
                                            {request.className} —{" "}
                                            {request.sectionName}
                                        </td>
                                        <td className="whitespace-nowrap py-3 pr-4 text-sm text-gray-600">
                                            {request.subjectName}
                                        </td>
                                        <td className="whitespace-nowrap py-3 pr-4 text-sm text-gray-600">
                                            {request.teacherName || "—"}
                                        </td>
                                        <td className="py-3 pr-4 text-sm text-gray-600">
                                            <span
                                                title={request.reason}
                                                className="block max-w-52 truncate"
                                            >
                                                {request.reason}
                                            </span>
                                        </td>
                                        <td className="whitespace-nowrap py-3 pr-4">
                                            <Badge
                                                className={
                                                    statusStyles[
                                                        request.status
                                                    ] || statusStyles.PENDING
                                                }
                                            >
                                                {request.status}
                                            </Badge>
                                        </td>
                                        <td className="whitespace-nowrap py-3">
                                            {request.status === "PENDING" ? (
                                                <div className="flex items-center gap-2">
                                                    <button
                                                        onClick={() =>
                                                            openReview(
                                                                request,
                                                                "APPROVED"
                                                            )
                                                        }
                                                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-700"
                                                    >
                                                        <CheckCircle2
                                                            size={13}
                                                        />
                                                        Approve
                                                    </button>
                                                    <button
                                                        onClick={() =>
                                                            openReview(
                                                                request,
                                                                "REJECTED"
                                                            )
                                                        }
                                                        className="inline-flex items-center gap-1 rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-red-700"
                                                    >
                                                        <XCircle size={13} />
                                                        Reject
                                                    </button>
                                                </div>
                                            ) : request.reviewNote ? (
                                                <span
                                                    title={request.reviewNote}
                                                    className="block max-w-40 truncate text-xs text-gray-400"
                                                >
                                                    {request.reviewNote}
                                                </span>
                                            ) : (
                                                <span className="text-xs text-gray-400">
                                                    —
                                                </span>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </SectionCard>

            {reviewTarget && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
                    onClick={() => !submitting && setReviewTarget(null)}
                >
                    <div
                        className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl"
                        onClick={(event) => event.stopPropagation()}
                    >
                        <div className="flex items-center gap-3">
                            <div
                                className={`flex h-10 w-10 items-center justify-center rounded-xl ${
                                    reviewAction === "APPROVED"
                                        ? "bg-emerald-100 text-emerald-600"
                                        : "bg-red-100 text-red-600"
                                }`}
                            >
                                {reviewAction === "APPROVED" ? (
                                    <CheckCircle2 size={19} />
                                ) : (
                                    <XCircle size={19} />
                                )}
                            </div>
                            <h3 className="text-lg font-bold text-gray-900">
                                {reviewAction === "APPROVED"
                                    ? "Approve Edit Request?"
                                    : "Reject Edit Request?"}
                            </h3>
                        </div>

                        <div className="mt-4 rounded-xl bg-[#F8F7FF] p-4 text-sm text-gray-600">
                            <p>
                                <span className="font-semibold text-gray-800">
                                    {reviewTarget.requestId}
                                </span>{" "}
                                · {reviewTarget.examName}
                            </p>
                            <p className="mt-1">
                                {reviewTarget.className} —{" "}
                                {reviewTarget.sectionName} ·{" "}
                                {reviewTarget.subjectName}
                            </p>
                            <p className="mt-1 text-gray-500">
                                Teacher: {reviewTarget.teacherName || "—"}
                            </p>
                            <p className="mt-2 border-t border-indigo-50 pt-2">
                                <span className="font-semibold text-gray-800">
                                    Reason:
                                </span>{" "}
                                {reviewTarget.reason}
                            </p>
                        </div>

                        <div className="mt-4">
                            <label className="mb-2 block text-sm font-semibold text-gray-700">
                                Review note{" "}
                                {reviewAction === "REJECTED"
                                    ? "*"
                                    : "(optional)"}
                            </label>
                            <textarea
                                value={reviewNote}
                                onChange={(event) =>
                                    setReviewNote(event.target.value)
                                }
                                rows={3}
                                placeholder={
                                    reviewAction === "APPROVED"
                                        ? "e.g. Verified with the teacher."
                                        : "Explain why this request is rejected."
                                }
                                className={`${inputClassName} resize-y`}
                            />
                        </div>

                        <div className="mt-6 flex justify-end gap-3">
                            <button
                                onClick={() => setReviewTarget(null)}
                                disabled={submitting}
                                className="rounded-xl border border-gray-300 px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 disabled:opacity-50"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={handleReview}
                                disabled={submitting}
                                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-white transition disabled:opacity-50 ${
                                    reviewAction === "APPROVED"
                                        ? "bg-emerald-600 hover:bg-emerald-700"
                                        : "bg-red-600 hover:bg-red-700"
                                }`}
                            >
                                {submitting && (
                                    <Loader2 size={15} className="animate-spin" />
                                )}
                                {submitting
                                    ? "Saving..."
                                    : reviewAction === "APPROVED"
                                      ? "Approve"
                                      : "Reject"}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
