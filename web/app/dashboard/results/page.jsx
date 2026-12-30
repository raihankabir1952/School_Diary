"use client";

import { Fragment, useEffect, useState } from "react";
import Link from "next/link";
import {
    AlertCircle,
    Award,
    ChevronLeft,
    ChevronRight,
    Download,
    Loader2,
    Search,
} from "lucide-react";
import { toast } from "sonner";
import { Badge, SectionCard } from "@/components/dashboard/widgets";
import DownloadMarksheetButton from "@/components/dashboard/DownloadMarksheetButton";

const API_URL =
  typeof window === "undefined" ? process.env.NEXT_PUBLIC_API_URL : "";
  
const inputClassName =
    "w-full rounded-xl border border-indigo-100 bg-[#F8F7FF]/60 px-4 py-2.5 text-sm text-gray-800 outline-none transition placeholder:text-gray-400 focus:border-[#3730A3] focus:bg-white focus:ring-2 focus:ring-indigo-100 disabled:cursor-not-allowed disabled:opacity-60";

const primaryButtonClassName =
    "inline-flex items-center justify-center gap-2 rounded-xl bg-[#3730A3] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-800 disabled:cursor-not-allowed disabled:opacity-60";

const secondaryButtonClassName =
    "inline-flex items-center justify-center gap-2 rounded-xl border border-indigo-100 bg-white px-4 py-2.5 text-sm font-semibold text-[#3730A3] transition hover:bg-indigo-50 disabled:cursor-not-allowed disabled:opacity-60";

const resultStatusStyles = {
    PENDING: "bg-gray-100 text-gray-600",
    SUBMITTED: "bg-sky-100 text-sky-700",
    UNDER_REVIEW: "bg-amber-100 text-amber-700",
    FINALIZED: "bg-indigo-100 text-[#3730A3]",
    PUBLISHED: "bg-emerald-100 text-emerald-700",
    REOPENED: "bg-red-100 text-red-700",
};

export default function ResultsPage() {
    const [exams, setExams] = useState([]);
    const [resultsByExam, setResultsByExam] = useState({});
    const [searchInput, setSearchInput] = useState("");
    const [appliedSearch, setAppliedSearch] = useState("");
    const [page, setPage] = useState(1);
    const [limit, setLimit] = useState(10);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    // Inline student-wise marksheet download panel (published exams only).
    const [downloadExamId, setDownloadExamId] = useState(null);
    const [downloadStudents, setDownloadStudents] = useState([]);
    const [downloadStudentId, setDownloadStudentId] = useState("");
    const [downloadLoading, setDownloadLoading] = useState(false);
    const [downloadError, setDownloadError] = useState(null);

    const [reloadKey, setReloadKey] = useState(0);
    const reload = () => setReloadKey((key) => key + 1);

    useEffect(() => {
        let cancelled = false;

        const fetchExams = async () => {
            try {
                setLoading(true);
                setError(null);

                const params = new URLSearchParams();
                if (appliedSearch.trim()) params.set("search", appliedSearch.trim());

                const response = await fetch(`${API_URL}/api/exams?${params}`, {
                    credentials: "include",
                });
                const result = await response.json();

                if (!response.ok || !result.success) {
                    throw new Error(result.message || "Failed to fetch exams.");
                }

                if (cancelled) return;

                const examList = Array.isArray(result.data) ? result.data : [];
                setExams(examList);

                // Load result statuses for each exam (list is small).
                const entries = await Promise.all(
                    examList.map(async (exam) => {
                        try {
                            const response = await fetch(
                                `${API_URL}/api/exams/${exam.examId}/results`,
                                { credentials: "include" }
                            );
                            const payload = await response.json();

                            if (!response.ok || !payload.success) return null;

                            return [exam.examId, payload.data];
                        } catch {
                            return null;
                        }
                    })
                );

                if (cancelled) return;

                const map = {};
                for (const entry of entries) {
                    if (entry) map[entry[0]] = entry[1];
                }
                setResultsByExam(map);
            } catch (err) {
                if (cancelled) return;
                setError(err.message);
                setExams([]);
                toast.error(err.message);
            } finally {
                if (!cancelled) setLoading(false);
            }
        };

        fetchExams();
        return () => {
            cancelled = true;
        };
    }, [appliedSearch, reloadKey]);

    const handleSearch = (event) => {
        event.preventDefault();
        setAppliedSearch(searchInput);
        setPage(1);
    };

    // Load the students of every PUBLISHED class/section of an exam so the
    // admin can pick one student and download their marksheet.
    const openDownloadPanel = async (exam, publishedCombos) => {
        if (downloadExamId === exam.examId) {
            setDownloadExamId(null);
            return;
        }

        setDownloadExamId(exam.examId);
        setDownloadStudents([]);
        setDownloadStudentId("");
        setDownloadError(null);
        setDownloadLoading(true);

        try {
            const lists = await Promise.all(
                publishedCombos.map(async (combo) => {
                    const response = await fetch(
                        `${API_URL}/api/exams/${exam.examId}/results/${combo.classId}/${combo.sectionId}`,
                        { credentials: "include" }
                    );
                    const payload = await response.json();

                    if (!response.ok || !payload.success) {
                        throw new Error(
                            payload.message || "Failed to load students."
                        );
                    }

                    return (payload.data?.rows || [])
                        .filter((row) => row.result)
                        .map((row) => ({
                            studentId: row.studentId,
                            label: `${row.name} · Roll ${
                                row.rollNumber || "—"
                            } · ${combo.className}/${combo.sectionName}`,
                        }));
                })
            );

            const students = lists.flat();
            setDownloadStudents(students);

            if (students.length > 0) {
                setDownloadStudentId(students[0].studentId);
            }
        } catch (err) {
            setDownloadError(err.message);
        } finally {
            setDownloadLoading(false);
        }
    };

    const totalPages = Math.max(1, Math.ceil(exams.length / limit));
    const currentPage = Math.min(page, totalPages);
    const visibleExams = exams.slice(
        (currentPage - 1) * limit,
        currentPage * limit
    );

    return (
        <div className="space-y-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-start sm:justify-between">
                <div className="min-w-0">
                    <h2 className="text-2xl font-bold tracking-tight text-[#1F2937] sm:text-3xl">
                        Results
                    </h2>
                    <p className="mt-1.5 text-sm leading-relaxed text-gray-500 sm:text-base">
                        Review marks, run the result workflow and publish
                        results per class and section.
                    </p>
                </div>

                <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:flex-wrap">
                    <Link
                        href="/dashboard/results/grading"
                        className={`${secondaryButtonClassName} w-full sm:w-auto`}
                    >
                        Grading Configuration
                    </Link>
                    <Link
                        href="/dashboard/results/edit-requests"
                        className={`${secondaryButtonClassName} w-full sm:w-auto`}
                    >
                        Edit Requests
                    </Link>
                </div>
            </div>

            <SectionCard title="Exams" subtitle="Select an exam to manage its results.">
                <form
                    onSubmit={handleSearch}
                    className="mb-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end"
                >
                    <div className="relative w-full sm:min-w-[220px] sm:flex-1">
                        <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                        <input
                            type="text"
                            value={searchInput}
                            onChange={(event) => setSearchInput(event.target.value)}
                            placeholder="Search exams by name..."
                            className={`${inputClassName} pl-11`}
                        />
                    </div>
                    <button
                        type="submit"
                        className={`${primaryButtonClassName} w-full sm:w-auto`}
                    >
                        Search
                    </button>
                </form>

                {loading ? (
                    <div className="flex flex-col items-center justify-center gap-3 py-12 text-sm text-gray-500">
                        <Loader2 className="h-6 w-6 animate-spin text-[#3730A3]" />
                        <span>Loading exams...</span>
                    </div>
                ) : error ? (
                    <div className="flex flex-col items-start gap-4 rounded-2xl border border-red-200 bg-red-50 p-5 text-red-700 sm:flex-row sm:items-center sm:p-6">
                        <AlertCircle className="h-5 w-5 shrink-0" />
                        <div className="min-w-0 flex-1">
                            <h4 className="text-sm font-semibold text-red-800">
                                Failed to load exams
                            </h4>
                            <p className="mt-1 break-words text-sm leading-relaxed">
                                {error}
                            </p>
                        </div>
                        <button
                            onClick={reload}
                            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-red-200 bg-white px-4 py-2.5 text-sm font-semibold text-red-700 transition hover:bg-red-100"
                        >
                            Try again
                        </button>
                    </div>
                ) : visibleExams.length === 0 ? (
                    <div className="flex flex-col items-center rounded-2xl border border-dashed border-indigo-200 bg-white/70 px-5 py-10 text-center">
                        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-indigo-100 text-[#3730A3]">
                            <Award size={22} />
                        </div>
                        <h4 className="mt-4 text-sm font-semibold text-[#1F2937]">
                            No exams found
                        </h4>
                        <p className="mt-1 max-w-md text-sm leading-relaxed text-gray-500">
                            Create an exam first to manage its results.
                        </p>
                        <Link
                            href="/dashboard/exams/create"
                            className={`${primaryButtonClassName} mt-4 w-full sm:w-auto`}
                        >
                            Create Exam
                        </Link>
                    </div>
                ) : (
                    <div className="overflow-x-auto rounded-xl border border-indigo-100/70">
                        <table className="w-full min-w-[820px] text-left text-sm">
                            <thead className="bg-[#F8F7FF] text-xs uppercase tracking-wide text-gray-500">
                                <tr>
                                    <th className="px-4 py-3 font-semibold">Exam</th>
                                    <th className="px-4 py-3 font-semibold">Type</th>
                                    <th className="px-4 py-3 font-semibold">Academic Year</th>
                                    <th className="px-4 py-3 font-semibold">
                                        Class / Section Results
                                    </th>
                                    <th className="px-4 py-3 font-semibold">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-indigo-50">
                                {visibleExams.map((exam) => {
                                    const resultData =
                                        resultsByExam[exam.examId];
                                    const combinations =
                                        resultData?.combinations || [];
                                    const publishedCombos =
                                        combinations.filter(
                                            (item) =>
                                                item.status === "PUBLISHED"
                                        );

                                    return (
                                        <Fragment key={exam.examId}>
                                            <tr className="transition hover:bg-indigo-50/30">
                                                <td className="whitespace-nowrap px-4 py-3 align-middle font-semibold text-gray-800">
                                                    <Link
                                                        href={`/dashboard/results/${exam.examId}`}
                                                        className="text-[#3730A3] hover:underline"
                                                    >
                                                        {exam.name}
                                                    </Link>
                                                    <span className="block text-xs font-normal text-gray-400">
                                                        {exam.examId}
                                                    </span>
                                                </td>
                                                <td className="whitespace-nowrap px-4 py-3 align-middle text-gray-600">
                                                    {exam.examTypeName}
                                                </td>
                                                <td className="whitespace-nowrap px-4 py-3 align-middle text-gray-600">
                                                    {exam.academicYearName}
                                                </td>
                                                <td className="px-4 py-3 align-middle">
                                                    {combinations.length === 0 ? (
                                                        <span className="text-xs text-gray-400">
                                                            {resultData
                                                                ? "No combinations"
                                                                : "Loading..."}
                                                        </span>
                                                    ) : (
                                                        <div className="flex flex-wrap gap-2">
                                                            {combinations.map(
                                                                (item) => (
                                                                    <span
                                                                        key={`${item.classId}_${item.sectionId}`}
                                                                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#F8F7FF] px-2.5 py-1 text-xs text-gray-600"
                                                                    >
                                                                        {
                                                                            item.className
                                                                        }
                                                                        -
                                                                        {
                                                                            item.sectionName
                                                                        }
                                                                        <Badge
                                                                            className={
                                                                                resultStatusStyles[
                                                                                    item
                                                                                        .status
                                                                                ] ||
                                                                                resultStatusStyles.PENDING
                                                                            }
                                                                        >
                                                                            {
                                                                                item.status
                                                                            }
                                                                        </Badge>
                                                                    </span>
                                                                )
                                                            )}
                                                        </div>
                                                    )}
                                                </td>
                                                <td className="whitespace-nowrap px-4 py-3 align-middle">
                                                    <div className="flex flex-wrap items-center gap-2">
                                                        <Link
                                                            href={`/dashboard/results/${exam.examId}`}
                                                            className="rounded-lg border border-indigo-100 bg-white px-3 py-2 text-xs font-semibold text-[#3730A3] transition hover:bg-indigo-50"
                                                        >
                                                            Review Results
                                                        </Link>

                                                        {/* Individual student
                                                            marksheet download —
                                                            published results only. */}
                                                        {publishedCombos.length >
                                                            0 && (
                                                            <button
                                                                type="button"
                                                                onClick={() =>
                                                                    openDownloadPanel(
                                                                        exam,
                                                                        publishedCombos
                                                                    )
                                                                }
                                                                className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-100 bg-white px-3 py-2 text-xs font-semibold text-[#3730A3] transition hover:bg-indigo-50"
                                                            >
                                                                <Download
                                                                    size={13}
                                                                />
                                                                Download
                                                                Marksheet
                                                            </button>
                                                        )}
                                                    </div>
                                                </td>
                                            </tr>

                                            {/* Student picker for the marksheet */}
                                            {downloadExamId === exam.examId && (
                                                <tr className="bg-[#F8F7FF]/70">
                                                    <td colSpan={5} className="px-4 py-4 align-middle">
                                                        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
                                                            <div className="w-full sm:w-auto">
                                                                <label className="mb-2 block text-sm font-medium text-gray-700">
                                                                    Student
                                                                </label>
                                                                <select
                                                                    value={
                                                                        downloadStudentId
                                                                    }
                                                                    onChange={(event) =>
                                                                        setDownloadStudentId(
                                                                            event
                                                                                .target
                                                                                .value
                                                                        )
                                                                    }
                                                                    disabled={
                                                                        downloadLoading
                                                                    }
                                                                    className={`${inputClassName} sm:min-w-72 sm:w-auto`}
                                                                >
                                                                    {downloadLoading ? (
                                                                        <option value="">
                                                                            Loading
                                                                            students...
                                                                        </option>
                                                                    ) : downloadStudents.length ===
                                                                      0 ? (
                                                                        <option value="">
                                                                            No
                                                                            published
                                                                            students
                                                                            found
                                                                        </option>
                                                                    ) : (
                                                                        downloadStudents.map(
                                                                            (
                                                                                student
                                                                            ) => (
                                                                                <option
                                                                                    key={
                                                                                        student.studentId
                                                                                    }
                                                                                    value={
                                                                                        student.studentId
                                                                                    }
                                                                                >
                                                                                    {
                                                                                        student.label
                                                                                    }
                                                                                </option>
                                                                            )
                                                                        )
                                                                    )}
                                                                </select>
                                                            </div>

                                                            <DownloadMarksheetButton
                                                                examId={
                                                                    exam.examId
                                                                }
                                                                studentId={
                                                                    downloadStudentId
                                                                }
                                                                disabled={
                                                                    downloadLoading ||
                                                                    !downloadStudentId
                                                                }
                                                            />

                                                            {downloadError && (
                                                                <p className="break-words text-xs font-medium text-red-600">
                                                                    {downloadError}
                                                                </p>
                                                            )}
                                                        </div>
                                                    </td>
                                                </tr>
                                            )}
                                        </Fragment>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}

                {!loading && !error && exams.length > 0 && (
                    <div className="mt-6 flex flex-col gap-4 border-t border-indigo-50 pt-4 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
                        <p className="text-sm text-gray-500">
                            Showing{" "}
                            {(currentPage - 1) * limit + 1}–
                            {Math.min(currentPage * limit, exams.length)} of{" "}
                            {exams.length} exams
                        </p>
                        <div className="flex flex-wrap items-center gap-3">
                            <label className="flex items-center gap-2 text-sm text-gray-500">
                                Per page
                                <select
                                    value={limit}
                                    onChange={(event) => {
                                        setLimit(Number(event.target.value));
                                        setPage(1);
                                    }}
                                    className="rounded-lg border border-indigo-100 bg-[#F8F7FF]/60 px-2.5 py-1.5 text-sm text-gray-700 outline-none transition focus:border-[#3730A3] focus:bg-white focus:ring-2 focus:ring-indigo-100"
                                >
                                    <option value={10}>10</option>
                                    <option value={20}>20</option>
                                    <option value={50}>50</option>
                                </select>
                            </label>
                            <div className="flex items-center gap-2">
                                <button
                                    onClick={() => setPage((value) => Math.max(1, value - 1))}
                                    disabled={currentPage <= 1}
                                    aria-label="Previous page"
                                    className="rounded-lg border border-indigo-100 bg-white p-2 text-[#3730A3] transition hover:bg-indigo-50 disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                    <ChevronLeft size={18} />
                                </button>
                                <span className="text-sm text-gray-600">
                                    Page {currentPage} of {totalPages}
                                </span>
                                <button
                                    onClick={() =>
                                        setPage((value) => Math.min(totalPages, value + 1))
                                    }
                                    disabled={currentPage >= totalPages}
                                    aria-label="Next page"
                                    className="rounded-lg border border-indigo-100 bg-white p-2 text-[#3730A3] transition hover:bg-indigo-50 disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                    <ChevronRight size={18} />
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </SectionCard>
        </div>
    );
}
