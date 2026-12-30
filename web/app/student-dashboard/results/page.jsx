"use client";

import { useEffect, useMemo, useState } from "react";
import {
    AlertCircle,
    Award,
    BookOpenCheck,
    GraduationCap,
    Loader2,
} from "lucide-react";
import { toast } from "sonner";
import { Badge, SectionCard } from "@/components/dashboard/widgets";
import DownloadMarksheetButton from "@/components/dashboard/DownloadMarksheetButton";

const API_URL =
  typeof window === "undefined" ? process.env.NEXT_PUBLIC_API_URL : "";

const inputClassName =
    "w-full rounded-xl border border-indigo-100 bg-[#F8F7FF]/60 px-4 py-2.5 text-sm text-gray-800 outline-none transition placeholder:text-gray-400 focus:border-[#3730A3] focus:bg-white focus:ring-2 focus:ring-indigo-100 disabled:cursor-not-allowed disabled:opacity-60";

export default function StudentResultsPage() {
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const [yearFilter, setYearFilter] = useState("");
    const [examFilter, setExamFilter] = useState("");

    const [reloadKey, setReloadKey] = useState(0);
    const reload = () => setReloadKey((key) => key + 1);

    useEffect(() => {
        let cancelled = false;

        const fetchResults = async () => {
            try {
                setLoading(true);
                setError(null);

                const response = await fetch(`${API_URL}/api/exams/my-results`, {
                    credentials: "include",
                });
                const result = await response.json();

                if (!response.ok || !result.success) {
                    throw new Error(result.message || "Failed to fetch results.");
                }

                if (cancelled) return;
                setData(result.data);
            } catch (err) {
                if (cancelled) return;
                setError(err.message);
                toast.error(err.message);
            } finally {
                if (!cancelled) setLoading(false);
            }
        };

        fetchResults();
        return () => {
            cancelled = true;
        };
    }, [reloadKey]);

    const results = useMemo(() => data?.results || [], [data]);

    const yearOptions = useMemo(() => {
        const map = new Map();
        for (const result of results) {
            map.set(result.academicYearId, result.academicYearName);
        }
        return [...map.entries()].map(([id, name]) => ({ id, name }));
    }, [results]);

    const examOptions = useMemo(() => {
        return results
            .filter(
                (result) => !yearFilter || result.academicYearId === yearFilter
            )
            .map((result) => ({
                id: result.examId,
                name: result.examName,
            }));
    }, [results, yearFilter]);

    const visibleResults = results.filter(
        (result) =>
            (!yearFilter || result.academicYearId === yearFilter) &&
            (!examFilter || result.examId === examFilter)
    );

    if (loading) {
        return (
            <div className="flex min-h-[50vh] flex-col items-center justify-center gap-3 rounded-2xl border border-indigo-100/70 bg-white p-10 text-center shadow-sm">
                <Loader2 className="h-8 w-8 animate-spin text-[#3730A3]" />
                <p className="text-sm text-gray-500">Loading your results...</p>
            </div>
        );
    }

    if (error) {
        return (
            <div className="flex min-h-[50vh] flex-col items-center justify-center rounded-2xl border border-red-200 bg-red-50 p-5 text-center sm:p-6">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-red-100 text-red-600">
                    <AlertCircle size={22} />
                </div>
                <h4 className="mt-4 text-base font-semibold text-red-700">
                    Failed to load results
                </h4>
                <p className="mt-1 max-w-md break-words text-sm text-red-600">
                    {error}
                </p>
                <button
                    onClick={reload}
                    className="mt-4 inline-flex items-center justify-center gap-2 rounded-xl bg-[#3730A3] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-800 disabled:cursor-not-allowed disabled:opacity-60"
                >
                    Try again
                </button>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <div className="flex items-start gap-3 sm:items-center sm:gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-indigo-100 text-[#3730A3] sm:h-14 sm:w-14 sm:rounded-2xl">
                    <Award size={26} />
                </div>
                <div className="min-w-0">
                    <h2 className="text-2xl font-bold tracking-tight text-[#1F2937] sm:text-3xl">
                        My Results
                    </h2>
                    <p className="mt-1.5 break-words text-sm leading-relaxed text-gray-500 sm:text-base">
                        {data?.student
                            ? `${data.student.name} · ${data.student.className || ""} ${data.student.sectionName || ""}`
                            : "Published results only."}
                    </p>
                </div>
            </div>

            {/* Filters */}
            <SectionCard title="Filters" subtitle="Select an academic year or exam.">
                <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                        <label className="mb-2 block text-sm font-medium text-gray-700">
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
                        <label className="mb-2 block text-sm font-medium text-gray-700">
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

            {results.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-indigo-200 bg-white/70 px-5 py-10 text-center sm:py-14">
                    <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-[#3730A3]">
                        <GraduationCap size={28} />
                    </div>
                    <h4 className="mt-4 text-lg font-bold text-[#1F2937]">
                        No published results yet
                    </h4>
                    <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-gray-500">
                        Results appear here once they are published by the
                        school.
                    </p>
                </div>
            ) : visibleResults.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-indigo-200 bg-white/70 px-5 py-10 text-center">
                    <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-[#3730A3]">
                        <GraduationCap size={28} />
                    </div>
                    <h4 className="mt-4 text-lg font-bold text-[#1F2937]">
                        No matching results
                    </h4>
                    <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-gray-500">
                        No results match the selected filters.
                    </p>
                </div>
            ) : (
                visibleResults.map((result) => {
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

                                {/* Only PUBLISHED results are ever listed here. */}
                                <DownloadMarksheetButton
                                    examId={result.examId}
                                />
                            </div>

                            <div className="overflow-x-auto rounded-xl border border-indigo-100/70">
                                <table className="w-full min-w-[640px] text-left text-sm">
                                    <thead className="bg-[#F8F7FF] text-xs uppercase tracking-wide text-gray-500">
                                        <tr>
                                            <th className="px-4 py-3 font-semibold">Subject</th>
                                            <th className="px-4 py-3 text-right font-semibold">
                                                Full Marks
                                            </th>
                                            <th className="px-4 py-3 text-right font-semibold">
                                                Obtained
                                            </th>
                                            <th className="px-4 py-3 text-right font-semibold">
                                                %
                                            </th>
                                            <th className="px-4 py-3 font-semibold">Grade</th>
                                            <th className="px-4 py-3 text-right font-semibold">
                                                Grade Point
                                            </th>
                                            <th className="px-4 py-3 font-semibold">Result</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-indigo-50">
                                        {row.subjects.map((subject) => (
                                            <tr
                                                key={subject.subjectId}
                                                className="transition hover:bg-indigo-50/30"
                                            >
                                                <td className="px-4 py-3 align-middle font-semibold text-[#1F2937]">
                                                    {subject.subjectName}
                                                </td>
                                                <td className="px-4 py-3 text-right align-middle text-gray-600">
                                                    {subject.fullMarks}
                                                </td>
                                                <td className="px-4 py-3 text-right align-middle font-semibold text-[#1F2937]">
                                                    {subject.obtainedMarks}
                                                </td>
                                                <td className="px-4 py-3 text-right align-middle text-gray-600">
                                                    {subject.percentage}%
                                                </td>
                                                <td className="px-4 py-3 align-middle text-gray-600">
                                                    {subject.grade}
                                                </td>
                                                <td className="px-4 py-3 text-right align-middle text-gray-600">
                                                    {subject.gradePoint.toFixed(2)}
                                                </td>
                                                <td className="px-4 py-3 align-middle">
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
                                        <tr className="bg-[#F8F7FF] font-bold text-[#1F2937]">
                                            <td className="px-4 py-3 align-middle">
                                                Total
                                            </td>
                                            <td className="px-4 py-3 text-right align-middle">
                                                {row.totalFullMarks}
                                            </td>
                                            <td className="px-4 py-3 text-right align-middle">
                                                {row.totalObtainedMarks}
                                            </td>
                                            <td className="px-4 py-3 text-right align-middle">
                                                {row.overallPercentage}%
                                            </td>
                                            <td className="px-4 py-3 align-middle">
                                                {row.overallGrade}
                                            </td>
                                            <td className="px-4 py-3 text-right align-middle">
                                                {row.gpa.toFixed(2)}
                                            </td>
                                            <td className="px-4 py-3 align-middle">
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
                                <div className="rounded-xl border border-indigo-50 bg-[#F8F7FF] p-4 text-center">
                                    <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                                        GPA
                                    </p>
                                    <p className="mt-1 text-2xl font-bold text-[#3730A3]">
                                        {row.gpa.toFixed(2)}
                                    </p>
                                </div>
                                <div className="rounded-xl border border-indigo-50 bg-[#F8F7FF] p-4 text-center">
                                    <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                                        Percentage
                                    </p>
                                    <p className="mt-1 text-2xl font-bold text-[#3730A3]">
                                        {row.overallPercentage}%
                                    </p>
                                </div>
                                <div className="rounded-xl border border-indigo-50 bg-[#F8F7FF] p-4 text-center">
                                    <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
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

                            <p className="mt-4 text-xs leading-relaxed text-gray-400">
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
