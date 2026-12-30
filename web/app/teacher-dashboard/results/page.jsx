"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
    AlertCircle,
    Award,
    ClipboardList,
    FileEdit,
    Loader2,
} from "lucide-react";
import { toast } from "sonner";
import { Badge, SectionCard } from "@/components/dashboard/widgets";

const API_URL =
  typeof window === "undefined" ? process.env.NEXT_PUBLIC_API_URL : "";

const examStatusStyles = {
    DRAFT: "bg-gray-100 text-gray-600",
    ACTIVE: "bg-emerald-100 text-emerald-700",
    COMPLETED: "bg-indigo-100 text-[#3730A3]",
    ARCHIVED: "bg-red-100 text-red-700",
};

export default function TeacherResultsPage() {
    const [exams, setExams] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const [reloadKey, setReloadKey] = useState(0);
    const reload = () => setReloadKey((key) => key + 1);

    useEffect(() => {
        let cancelled = false;

        const fetchExams = async () => {
            try {
                setLoading(true);
                setError(null);

                const response = await fetch(
                    `${API_URL}/api/exams/teacher/exams`,
                    { credentials: "include" }
                );
                const result = await response.json();

                if (!response.ok || !result.success) {
                    throw new Error(
                        result.message || "Failed to fetch assigned exams."
                    );
                }

                if (cancelled) return;
                setExams(Array.isArray(result.data) ? result.data : []);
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
    }, [reloadKey]);

    return (
        <div className="space-y-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                    <h2 className="text-2xl font-bold text-gray-900 sm:text-3xl">
                        My Results
                    </h2>
                    <p className="mt-1 text-sm text-gray-500">
                        Enter marks for your assigned classes, sections and
                        subjects.
                    </p>
                </div>

                <Link
                    href="/teacher-dashboard/results/edit-requests"
                    className="flex items-center gap-2 rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm font-semibold text-gray-700 transition hover:bg-indigo-50"
                >
                    <FileEdit size={16} />
                    Edit Requests
                </Link>
            </div>

            <SectionCard
                title="Assigned Exams"
                subtitle="Only exams covering your assigned classes and sections are shown."
            >
                {loading ? (
                    <div className="flex items-center justify-center gap-2 py-10 text-sm text-gray-500">
                        <Loader2 className="h-6 w-6 animate-spin text-[#3730A3]" />
                        Loading assigned exams...
                    </div>
                ) : error ? (
                    <div className="flex flex-col items-center px-4 py-10 text-center">
                        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-red-100 text-red-600">
                            <AlertCircle size={22} />
                        </div>
                        <h4 className="mt-4 text-sm font-semibold text-gray-800">
                            Failed to load exams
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
                ) : exams.length === 0 ? (
                    <div className="flex flex-col items-center px-4 py-10 text-center">
                        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-indigo-100 text-[#3730A3]">
                            <Award size={22} />
                        </div>
                        <h4 className="mt-4 text-sm font-semibold text-gray-800">
                            No assigned exams
                        </h4>
                        <p className="mt-1 max-w-md text-sm text-gray-500">
                            Exams covering your assigned classes and sections
                            will appear here.
                        </p>
                    </div>
                ) : (
                    <div className="space-y-4">
                        {exams.map((exam) => (
                            <div
                                key={exam.examId}
                                className="rounded-2xl border border-indigo-50 p-4 sm:p-5"
                            >
                                <div className="flex flex-wrap items-center justify-between gap-3">
                                    <div>
                                        <div className="flex items-center gap-2">
                                            <ClipboardList
                                                size={17}
                                                className="text-[#3730A3]"
                                            />
                                            <h3 className="text-sm font-bold text-gray-900 sm:text-base">
                                                {exam.name}
                                            </h3>
                                            <Badge
                                                className={
                                                    examStatusStyles[
                                                        exam.status
                                                    ] || examStatusStyles.DRAFT
                                                }
                                            >
                                                {exam.status}
                                            </Badge>
                                        </div>
                                        <p className="mt-1 text-xs text-gray-400">
                                            {exam.examTypeName} ·{" "}
                                            {exam.academicYearName} ·{" "}
                                            {exam.startDate} → {exam.endDate}
                                        </p>
                                    </div>
                                </div>

                                <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                                    {exam.assignedCombinations.map(
                                        (combination) =>
                                            combination.subjects.map(
                                                (subject) => (
                                                    <div
                                                        key={`${combination.classId}_${combination.sectionId}_${subject.subjectId}`}
                                                        className="flex items-center justify-between gap-3 rounded-xl bg-[#F8F7FF] px-4 py-3"
                                                    >
                                                        <div>
                                                            <p className="text-sm font-semibold text-gray-800">
                                                                {
                                                                    subject.subjectName
                                                                }
                                                            </p>
                                                            <p className="text-xs text-gray-500">
                                                                {
                                                                    combination.className
                                                                }{" "}
                                                                —{" "}
                                                                {
                                                                    combination.sectionName
                                                                }
                                                            </p>
                                                        </div>

                                                        {subject.configured ? (
                                                            <Link
                                                                href={`/teacher-dashboard/results/marks-entry?examId=${exam.examId}&classId=${combination.classId}&sectionId=${combination.sectionId}&subjectId=${subject.subjectId}`}
                                                                className="whitespace-nowrap rounded-lg bg-[#3730A3] px-3 py-2 text-xs font-semibold text-white transition hover:bg-indigo-800"
                                                            >
                                                                Enter Marks
                                                            </Link>
                                                        ) : (
                                                            <span className="whitespace-nowrap rounded-lg bg-amber-100 px-3 py-2 text-xs font-semibold text-amber-700">
                                                                Not configured
                                                            </span>
                                                        )}
                                                    </div>
                                                )
                                            )
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </SectionCard>
        </div>
    );
}
