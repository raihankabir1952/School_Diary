"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
    AlertCircle,
    ArrowLeft,
    FileEdit,
    Loader2,
    RefreshCw,
} from "lucide-react";
import { toast } from "sonner";
import { Badge, SectionCard } from "@/components/dashboard/widgets";

const API_URL =
  typeof window === "undefined" ? process.env.NEXT_PUBLIC_API_URL : "";

const statusStyles = {
    PENDING: "bg-amber-100 text-amber-700",
    APPROVED: "bg-emerald-100 text-emerald-700",
    REJECTED: "bg-red-100 text-red-700",
    COMPLETED: "bg-indigo-100 text-[#3730A3]",
};

export default function TeacherEditRequestsPage() {
    const [requests, setRequests] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const [reloadKey, setReloadKey] = useState(0);
    const reload = () => setReloadKey((key) => key + 1);

    useEffect(() => {
        let cancelled = false;

        const fetchRequests = async () => {
            try {
                setLoading(true);
                setError(null);

                const response = await fetch(
                    `${API_URL}/api/exams/teacher/edit-requests`,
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

        fetchRequests();
        return () => {
            cancelled = true;
        };
    }, [reloadKey]);

    return (
        <div className="space-y-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                    <Link
                        href="/teacher-dashboard/results"
                        className="mb-3 inline-flex items-center gap-2 text-sm font-medium text-gray-500 transition hover:text-indigo-600"
                    >
                        <ArrowLeft size={17} />
                        Back to My Results
                    </Link>
                    <div className="flex items-center gap-3">
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-indigo-100 text-indigo-600">
                            <FileEdit size={24} />
                        </div>
                        <div>
                            <h2 className="text-2xl font-bold text-gray-900">
                                Edit Requests
                            </h2>
                            <p className="mt-1 text-sm text-gray-500">
                                Track your requests to edit submitted marks.
                            </p>
                        </div>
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

            <SectionCard
                title="Request History"
                subtitle="Create a new request from the Marks Entry page after submitting marks."
            >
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
                            <FileEdit size={22} />
                        </div>
                        <h4 className="mt-4 text-sm font-semibold text-gray-800">
                            No edit requests yet
                        </h4>
                        <p className="mt-1 max-w-md text-sm text-gray-500">
                            After submitting marks, use “Request Edit
                            Permission” on the Marks Entry page to correct
                            them.
                        </p>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[800px] text-left">
                            <thead>
                                <tr className="border-b border-indigo-50 text-xs font-semibold uppercase tracking-wide text-gray-400">
                                    <th className="pb-3 pr-4">Request</th>
                                    <th className="pb-3 pr-4">Exam</th>
                                    <th className="pb-3 pr-4">
                                        Class / Section
                                    </th>
                                    <th className="pb-3 pr-4">Subject</th>
                                    <th className="pb-3 pr-4">Reason</th>
                                    <th className="pb-3 pr-4">Status</th>
                                    <th className="pb-3">Admin Note</th>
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
                                            {request.subjectName ||
                                                request.subjectId}
                                        </td>
                                        <td className="py-3 pr-4 text-sm text-gray-600">
                                            <span
                                                title={request.reason}
                                                className="block max-w-56 truncate"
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
                                        <td className="py-3 text-sm text-gray-500">
                                            {request.reviewNote || "—"}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </SectionCard>
        </div>
    );
}
