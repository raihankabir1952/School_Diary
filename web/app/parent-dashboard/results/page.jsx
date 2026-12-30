"use client";

import { useEffect, useMemo, useState } from "react";
import {
    AlertCircle,
    Award,
    Baby,
    BookOpenCheck,
    Loader2,
} from "lucide-react";
import { toast } from "sonner";
import { Badge, SectionCard } from "@/components/dashboard/widgets";
import DownloadMarksheetButton from "@/components/dashboard/DownloadMarksheetButton";

const API_URL =
  typeof window === "undefined" ? process.env.NEXT_PUBLIC_API_URL : "";

const inputClassName =
    "w-full rounded-lg border border-gray-300 px-4 py-3 text-sm text-gray-700 outline-none transition focus:border-[#3730A3] focus:ring-2 focus:ring-indigo-100";

export default function ParentResultsPage() {
    const [children, setChildren] = useState([]);
    const [childrenLoading, setChildrenLoading] = useState(true);
    const [childrenError, setChildrenError] = useState(null);

    const [selectedChildId, setSelectedChildId] = useState("");

    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    const [yearFilter, setYearFilter] = useState("");
    const [examFilter, setExamFilter] = useState("");

    const [reloadKey, setReloadKey] = useState(0);
    const reload = () => setReloadKey((key) => key + 1);

    // Load linked children once (identity comes from the session server-side).
    useEffect(() => {
        let cancelled = false;

        const fetchChildren = async () => {
            try {
                setChildrenLoading(true);
                setChildrenError(null);

                const response = await fetch(
                    `${API_URL}/api/parents/children`,
                    { credentials: "include" }
                );
                const result = await response.json();

                if (!response.ok || !result.success) {
                    throw new Error(
                        result.message || "Failed to fetch your children."
                    );
                }

                if (cancelled) return;

                const list = Array.isArray(result.data) ? result.data : [];
                setChildren(list);

                if (list.length > 0) {
                    setSelectedChildId((prev) => prev || list[0].studentId);
                }
            } catch (err) {
                if (cancelled) return;
                setChildrenError(err.message);
                toast.error(err.message);
            } finally {
                if (!cancelled) setChildrenLoading(false);
            }
        };

        fetchChildren();
        return () => {
            cancelled = true;
        };
    }, []);

    // Fetch published results for the selected child (relationship is
    // re-verified by the backend on every request).
    useEffect(() => {
        if (!selectedChildId) return;

        let cancelled = false;

        const fetchResults = async () => {
            try {
                setLoading(true);
                setError(null);

                const params = new URLSearchParams({
                    studentId: selectedChildId,
                });
                if (yearFilter) params.set("academicYearId", yearFilter);
                if (examFilter) params.set("examId", examFilter);

                const response = await fetch(
                    `${API_URL}/api/exams/child-results?${params}`,
                    { credentials: "include" }
                );
                const result = await response.json();

                if (!response.ok || !result.success) {
                    throw new Error(result.message || "Failed to fetch results.");
                }

                if (cancelled) return;
                setData(result.data);
            } catch (err) {
                if (cancelled) return;
                setError(err.message);
                setData(null);
            } finally {
                if (!cancelled) setLoading(false);
            }
        };

        fetchResults();
        return () => {
            cancelled = true;
        };
    }, [selectedChildId, yearFilter, examFilter, reloadKey]);

    const results = useMemo(() => data?.results || [], [data]);

    const yearOptions = useMemo(() => {
        const map = new Map();
        for (const result of results) {
            map.set(result.academicYearId, result.academicYearName);
        }
        return [...map.entries()].map(([id, name]) => ({ id, name }));
    }, [results]);

    const examOptions = useMemo(
        () =>
            results
                .filter(
                    (result) =>
                        !yearFilter || result.academicYearId === yearFilter
                )
                .map((result) => ({
                    id: result.examId,
                    name: result.examName,
                })),
        [results, yearFilter]
    );

    if (childrenLoading) {
        return (
            <div className="flex items-center justify-center gap-2 py-24 text-sm text-gray-500">
                <Loader2 className="h-6 w-6 animate-spin text-[#3730A3]" />
                Loading your children...
            </div>
        );
    }

    if (childrenError) {
        return (
            <div className="flex flex-col items-center px-4 py-24 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-red-100 text-red-600">
                    <AlertCircle size={22} />
                </div>
                <h4 className="mt-4 text-sm font-semibold text-gray-800">
                    Failed to load your children
                </h4>
                <p className="mt-1 max-w-md text-sm text-gray-500">
                    {childrenError}
                </p>
                <button
                    onClick={reload}
                    className="mt-4 rounded-lg border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-700 transition hover:bg-gray-50"
                >
                    Try again
                </button>
            </div>
        );
    }

    if (children.length === 0) {
        return (
            <div className="flex flex-col items-center px-4 py-24 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-indigo-100 text-[#3730A3]">
                    <Baby size={22} />
                </div>
                <h4 className="mt-4 text-sm font-semibold text-gray-800">
                    No linked children
                </h4>
                <p className="mt-1 max-w-md text-sm text-gray-500">
                    No students are linked to your account yet. Contact the
                    school office.
                </p>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <div className="flex items-center gap-4">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-indigo-100 text-indigo-600">
                    <Award size={27} />
                </div>
                <div>
                    <h2 className="text-2xl font-bold text-gray-900 sm:text-3xl">
                        Child Results
                    </h2>
                    <p className="mt-1 text-sm text-gray-500">
                        Published results for your linked children only.
                    </p>
                </div>
            </div>

            {/* Child selector */}
            <SectionCard
                title="Select Child"
                subtitle="Results are shown only for children linked to your account."
            >
                <div className="flex flex-wrap gap-3">
                    {children.map((child) => {
                        const active = child.studentId === selectedChildId;

                        return (
                            <button
                                key={child.studentId}
                                type="button"
                                onClick={() => {
                                    setSelectedChildId(child.studentId);
                                    setYearFilter("");
                                    setExamFilter("");
                                }}
                                className={`flex items-center gap-3 rounded-xl border px-4 py-3 text-left transition ${
                                    active
                                        ? "border-[#3730A3] bg-indigo-50"
                                        : "border-gray-200 bg-white hover:bg-indigo-50"
                                }`}
                            >
                                <div
                                    className={`flex h-10 w-10 items-center justify-center rounded-full text-sm font-bold ${
                                        active
                                            ? "bg-[#3730A3] text-white"
                                            : "bg-indigo-100 text-[#3730A3]"
                                    }`}
                                >
                                    {(child.name || "?").charAt(0).toUpperCase()}
                                </div>
                                <div>
                                    <p className="text-sm font-semibold text-gray-800">
                                        {child.name}
                                    </p>
                                    <p className="text-xs text-gray-500">
                                        {child.className || "—"}{" "}
                                        {child.sectionName
                                            ? `· ${child.sectionName}`
                                            : ""}
                                    </p>
                                </div>
                            </button>
                        );
                    })}
                </div>
            </SectionCard>

            {/* Filters */}
            <SectionCard title="Filters" subtitle="Select an academic year or exam.">
                <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                        <label className="mb-2 block text-sm font-semibold text-gray-700">
                            Academic Year
                        </label>
                        <select
                            value={yearFilter}
                            onChange={(event) => {
                                setYearFilter(event.target.value);
                                setExamFilter("");
                            }}
                            className={inputClassName}
                        >
                            <option value="">All academic years</option>
                            {yearOptions.map((option) => (
                                <option key={option.id} value={option.id}>
                                    {option.name}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div>
                        <label className="mb-2 block text-sm font-semibold text-gray-700">
                            Exam
                        </label>
                        <select
                            value={examFilter}
                            onChange={(event) => setExamFilter(event.target.value)}
                            className={inputClassName}
                        >
                            <option value="">All exams</option>
                            {examOptions.map((option) => (
                                <option key={option.id} value={option.id}>
                                    {option.name}
                                </option>
                            ))}
                        </select>
                    </div>
                </div>
            </SectionCard>

            {loading ? (
                <div className="flex items-center justify-center gap-2 py-10 text-sm text-gray-500">
                    <Loader2 className="h-5 w-5 animate-spin text-[#3730A3]" />
                    Loading results...
                </div>
            ) : error ? (
                <div className="flex flex-col items-center px-4 py-10 text-center">
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-red-100 text-red-600">
                        <AlertCircle size={22} />
                    </div>
                    <h4 className="mt-4 text-sm font-semibold text-gray-800">
                        Failed to load results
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
            ) : results.length === 0 ? (
                <div className="flex flex-col items-center px-4 py-14 text-center">
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-indigo-100 text-[#3730A3]">
                        <Award size={22} />
                    </div>
                    <h4 className="mt-4 text-sm font-semibold text-gray-800">
                        No published results
                    </h4>
                    <p className="mt-1 max-w-md text-sm text-gray-500">
                        {data?.student?.name || "This child"} has no published
                        results{yearFilter || examFilter ? " for this filter" : ""}
                        {" "}yet.
                    </p>
                </div>
            ) : (
                results.map((result) => {
                    const row = result.result;

                    return (
                        <SectionCard
                            key={`${result.examId}_${result.classSection.classId}_${result.classSection.sectionId}`}
                            title={result.examName}
                            subtitle={`${result.examTypeName} · ${result.academicYearName} · ${result.classSection.className} / ${result.classSection.sectionName}`}
                        >
                            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                                <div className="flex flex-wrap items-center gap-3">
                                    <Badge className="bg-emerald-100 text-emerald-700">
                                        PUBLISHED
                                    </Badge>
                                    <span className="inline-flex items-center gap-1.5 text-xs text-gray-500">
                                        <BookOpenCheck size={14} />
                                        Published on{" "}
                                        {result.publishedAt
                                            ? new Date(
                                                  result.publishedAt
                                              ).toLocaleDateString()
                                            : "—"}
                                    </span>
                                    {result.gradingSnapshot && (
                                        <span className="text-xs text-gray-400">
                                            Grading scale:{" "}
                                            {result.gradingSnapshot
                                                .academicYearName}
                                        </span>
                                    )}
                                </div>

                                {/* Only PUBLISHED results are listed; the API
                                    re-verifies the parent-child link. */}
                                <DownloadMarksheetButton
                                    examId={result.examId}
                                    studentId={selectedChildId}
                                />
                            </div>

                            <div className="overflow-x-auto">
                                <table className="w-full min-w-[720px] text-left">
                                    <thead>
                                        <tr className="border-b border-indigo-50 text-xs font-semibold uppercase tracking-wide text-gray-400">
                                            <th className="pb-3 pr-4">Subject</th>
                                            <th className="pb-3 pr-4 text-right">
                                                Full Marks
                                            </th>
                                            <th className="pb-3 pr-4 text-right">
                                                Obtained
                                            </th>
                                            <th className="pb-3 pr-4 text-right">
                                                %
                                            </th>
                                            <th className="pb-3 pr-4">Grade</th>
                                            <th className="pb-3 pr-4 text-right">
                                                Grade Point
                                            </th>
                                            <th className="pb-3">Result</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {row.subjects.map((subject) => (
                                            <tr
                                                key={subject.subjectId}
                                                className="border-b border-indigo-50 last:border-b-0"
                                            >
                                                <td className="py-3 pr-4 text-sm font-semibold text-gray-800">
                                                    {subject.subjectName}
                                                </td>
                                                <td className="py-3 pr-4 text-right text-sm text-gray-600">
                                                    {subject.fullMarks}
                                                </td>
                                                <td className="py-3 pr-4 text-right text-sm font-semibold text-gray-800">
                                                    {subject.obtainedMarks}
                                                </td>
                                                <td className="py-3 pr-4 text-right text-sm text-gray-600">
                                                    {subject.percentage}%
                                                </td>
                                                <td className="py-3 pr-4 text-sm text-gray-600">
                                                    {subject.grade}
                                                </td>
                                                <td className="py-3 pr-4 text-right text-sm text-gray-600">
                                                    {subject.gradePoint.toFixed(2)}
                                                </td>
                                                <td className="py-3">
                                                    <Badge
                                                        className={
                                                            subject.status ===
                                                            "PASS"
                                                                ? "bg-emerald-100 text-emerald-700"
                                                                : "bg-red-100 text-red-700"
                                                        }
                                                    >
                                                        {subject.status}
                                                    </Badge>
                                                </td>
                                            </tr>
                                        ))}
                                        <tr className="bg-[#F8F7FF]">
                                            <td className="py-3 pr-4 text-sm font-bold text-gray-800">
                                                Total
                                            </td>
                                            <td className="py-3 pr-4 text-right text-sm font-bold text-gray-800">
                                                {row.totalFullMarks}
                                            </td>
                                            <td className="py-3 pr-4 text-right text-sm font-bold text-gray-800">
                                                {row.totalObtainedMarks}
                                            </td>
                                            <td className="py-3 pr-4 text-right text-sm font-bold text-gray-800">
                                                {row.overallPercentage}%
                                            </td>
                                            <td className="py-3 pr-4 text-sm font-bold text-gray-800">
                                                {row.overallGrade}
                                            </td>
                                            <td className="py-3 pr-4 text-right text-sm font-bold text-gray-800">
                                                {row.gpa.toFixed(2)}
                                            </td>
                                            <td className="py-3">
                                                <Badge
                                                    className={
                                                        row.status === "PASS"
                                                            ? "bg-emerald-100 text-emerald-700"
                                                            : "bg-red-100 text-red-700"
                                                    }
                                                >
                                                    {row.status}
                                                </Badge>
                                            </td>
                                        </tr>
                                    </tbody>
                                </table>
                            </div>

                            <div className="mt-5 grid gap-3 sm:grid-cols-3">
                                <div className="rounded-xl border border-indigo-50 bg-white p-4 text-center">
                                    <p className="text-xs font-semibold uppercase tracking-wide text-gray-400">
                                        GPA
                                    </p>
                                    <p className="mt-1 text-2xl font-bold text-[#3730A3]">
                                        {row.gpa.toFixed(2)}
                                    </p>
                                </div>
                                <div className="rounded-xl border border-indigo-50 bg-white p-4 text-center">
                                    <p className="text-xs font-semibold uppercase tracking-wide text-gray-400">
                                        Percentage
                                    </p>
                                    <p className="mt-1 text-2xl font-bold text-[#3730A3]">
                                        {row.overallPercentage}%
                                    </p>
                                </div>
                                <div className="rounded-xl border border-indigo-50 bg-white p-4 text-center">
                                    <p className="text-xs font-semibold uppercase tracking-wide text-gray-400">
                                        Overall
                                    </p>
                                    <p
                                        className={`mt-1 text-2xl font-bold ${
                                            row.status === "PASS"
                                                ? "text-emerald-600"
                                                : "text-red-600"
                                        }`}
                                    >
                                        {row.status}
                                    </p>
                                </div>
                            </div>

                            <p className="mt-4 text-xs text-gray-400">
                                GPA is the average of subject grade points (2
                                decimal places). Any subject below pass marks or
                                graded F makes the overall result FAIL.
                            </p>
                        </SectionCard>
                    );
                })
            )}
        </div>
    );
}
