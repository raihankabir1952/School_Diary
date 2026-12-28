
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
    BookOpen,
    CalendarDays,
    Search,
    BookMarked,
    Eye,
    X,
    RefreshCw,
    AlertCircle,
    GraduationCap,
    Filter,
} from "lucide-react";
import { motion } from "framer-motion";

const API_BASE =
    process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

const formatDate = (date) => {
    if (!date) return "Date not available";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) return date;

    return parsedDate.toLocaleDateString("en-GB", {
        day: "numeric",
        month: "long",
        year: "numeric",
    });
};

export default function StudentDiaryPage() {
    const [diaries, setDiaries] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [search, setSearch] = useState("");
    const [selectedSubject, setSelectedSubject] = useState("ALL");
    const [selectedDiary, setSelectedDiary] = useState(null);

    const fetchDiaries = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            const response = await fetch(
                `${API_BASE}/api/diary/student/my`,
                {
                    method: "GET",
                    credentials: "include",
                    headers: {
                        "Content-Type": "application/json",
                    },
                }
            );

            const result = await response.json();

            if (!response.ok || !result.success) {
                throw new Error(
                    result.message || "Failed to load diaries."
                );
            }

            const publishedDiaries = Array.isArray(result.data)
                ? result.data.filter(
                    (diary) => diary.status === "PUBLISHED"
                )
                : [];

            setDiaries(publishedDiaries);
        } catch (err) {
            setError(err.message || "Something went wrong.");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchDiaries();
    }, [fetchDiaries]);

    const subjects = useMemo(() => {
        return [
            ...new Set(
                diaries
                    .map((diary) => diary.subjectName)
                    .filter(Boolean)
            ),
        ].sort();
    }, [diaries]);

    const filteredDiaries = useMemo(() => {
        return diaries
            .filter((diary) => {
                const searchText = search.toLowerCase();

                const matchesSearch =
                    (diary.title || "")
                        .toLowerCase()
                        .includes(searchText) ||
                    (diary.description || "")
                        .toLowerCase()
                        .includes(searchText) ||
                    (diary.subjectName || "")
                        .toLowerCase()
                        .includes(searchText) ||
                    (diary.teacherName || "")
                        .toLowerCase()
                        .includes(searchText);

                const matchesSubject =
                    selectedSubject === "ALL" ||
                    diary.subjectName === selectedSubject;

                return matchesSearch && matchesSubject;
            })
            .sort((a, b) => {
                return new Date(b.date) - new Date(a.date);
            });
    }, [diaries, search, selectedSubject]);

    return (
        <div className="space-y-6">
            <div className="mx-auto max-w-7xl space-y-6">

                {/* Header */}
                <div className="flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-start sm:justify-between">
                    <div className="min-w-0">
                        <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-[#3730A3]">
                            <BookOpen size={17} />
                            Academic Diary
                        </div>

                        <h1 className="text-2xl font-bold tracking-tight text-[#1F2937] sm:text-3xl">
                            Class Diary
                        </h1>

                        <p className="mt-1.5 text-sm leading-relaxed text-gray-500 sm:text-base">
                            View your daily classroom lessons and learning activities.
                        </p>
                    </div>

                    <button
                        onClick={fetchDiaries}
                        disabled={loading}
                        className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-indigo-100 bg-white px-4 py-2.5 text-sm font-semibold text-[#3730A3] transition hover:bg-indigo-50 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
                    >
                        <RefreshCw
                            size={16}
                            className={loading ? "animate-spin" : ""}
                        />
                        Refresh
                    </button>
                </div>

                {/* Stats */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="rounded-2xl border border-indigo-100/70 bg-white p-5 shadow-sm sm:p-6">
                        <div className="flex items-center justify-between gap-3">
                            <div className="min-w-0">
                                <p className="text-sm font-medium text-gray-500">
                                    Total Published Diaries
                                </p>
                                <h2 className="mt-2 text-3xl font-bold tracking-tight text-[#3730A3]">
                                    {diaries.length}
                                </h2>
                            </div>

                            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-[#3730A3]">
                                <BookMarked size={23} />
                            </div>
                        </div>
                    </div>

                    <div className="rounded-2xl border border-indigo-100/70 bg-white p-5 shadow-sm sm:p-6">
                        <div className="flex items-center justify-between gap-3">
                            <div className="min-w-0">
                                <p className="text-sm font-medium text-gray-500">
                                    Available Subjects
                                </p>
                                <h2 className="mt-2 text-3xl font-bold tracking-tight text-[#3730A3]">
                                    {subjects.length}
                                </h2>
                            </div>

                            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-[#3730A3]">
                                <GraduationCap size={23} />
                            </div>
                        </div>
                    </div>
                </div>

                {/* Search and Filter */}
                <div className="rounded-2xl border border-indigo-100/70 bg-white p-5 shadow-sm sm:p-6">
                    <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
                        <div className="relative min-w-0 flex-1">
                            <Search
                                size={18}
                                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400"
                            />

                            <input
                                type="text"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Search by title, description, subject..."
                                aria-label="Search diaries"
                                className="w-full rounded-xl border border-indigo-100 bg-[#F8F7FF]/60 py-2.5 pl-10 pr-4 text-sm text-gray-800 outline-none transition placeholder:text-gray-400 focus:border-[#3730A3] focus:bg-white focus:ring-2 focus:ring-indigo-100"
                            />
                        </div>

                        <div className="relative w-full sm:w-56">
                            <Filter
                                size={17}
                                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400"
                            />

                            <select
                                value={selectedSubject}
                                onChange={(e) =>
                                    setSelectedSubject(e.target.value)
                                }
                                aria-label="Filter by subject"
                                className="w-full appearance-none rounded-xl border border-indigo-100 bg-[#F8F7FF]/60 py-2.5 pl-10 pr-4 text-sm text-gray-800 outline-none transition focus:border-[#3730A3] focus:bg-white focus:ring-2 focus:ring-indigo-100"
                            >
                                <option value="ALL">All Subjects</option>

                                {subjects.map((subject) => (
                                    <option key={subject} value={subject}>
                                        {subject}
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>
                </div>

                {/* Error */}
                {error && (
                    <div className="flex flex-col gap-3 rounded-2xl border border-red-200 bg-red-50 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
                        <div className="flex items-start gap-2.5 text-sm text-red-700">
                            <AlertCircle size={18} className="mt-0.5 shrink-0" />
                            <span className="break-words">{error}</span>
                        </div>

                        <button
                            onClick={fetchDiaries}
                            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#3730A3] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-800 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                            Try Again
                        </button>
                    </div>
                )}

                {/* Loading */}
                {loading ? (
                    <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                        {[1, 2, 3, 4].map((item) => (
                            <div
                                key={item}
                                className="h-52 animate-pulse rounded-2xl border border-indigo-100/70 bg-white p-5 sm:p-6"
                            >
                                <div className="h-5 w-1/3 rounded bg-indigo-50" />
                                <div className="mt-5 h-4 w-2/3 rounded bg-indigo-50" />
                                <div className="mt-3 h-4 w-full rounded bg-indigo-50/70" />
                                <div className="mt-3 h-4 w-4/5 rounded bg-indigo-50/70" />
                            </div>
                        ))}
                    </div>
                ) : !error && filteredDiaries.length === 0 ? (
                    /* Empty State */
                    <div className="rounded-2xl border border-dashed border-indigo-200 bg-white/70 px-5 py-10 text-center sm:py-14">
                        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-[#3730A3]">
                            <BookOpen size={28} />
                        </div>

                        <h3 className="mt-4 text-lg font-bold text-[#1F2937]">
                            {diaries.length === 0
                                ? "No Diaries Available"
                                : "No Matching Diaries"}
                        </h3>

                        <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-gray-500">
                            {diaries.length === 0
                                ? "Your teachers have not published any class diaries yet."
                                : "Try changing your search or subject filter."}
                        </p>

                        {(search || selectedSubject !== "ALL") && (
                            <button
                                onClick={() => {
                                    setSearch("");
                                    setSelectedSubject("ALL");
                                }}
                                className="mt-5 inline-flex items-center justify-center gap-2 rounded-xl bg-[#3730A3] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-800"
                            >
                                Clear Filters
                            </button>
                        )}
                    </div>
                ) : (
                    /* Diary Cards */
                    <>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <h2 className="text-lg font-bold tracking-tight text-[#1F2937]">
                                Published Diaries
                            </h2>

                            <p className="text-sm text-gray-500">
                                {filteredDiaries.length}{" "}
                                {filteredDiaries.length === 1
                                    ? "diary"
                                    : "diaries"}{" "}
                                found
                            </p>
                        </div>

                        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                            {filteredDiaries.map((diary, index) => (
                                <motion.div
                                    key={diary.diaryId || index}
                                    initial={{ opacity: 0, y: 15 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ duration: 0.25 }}
                                    className="group flex flex-col rounded-2xl border border-indigo-100/70 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-md sm:p-6"
                                >
                                    <div className="flex items-start justify-between gap-3">
                                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-[#3730A3]">
                                            <BookOpen size={22} />
                                        </div>

                                        <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                                            Published
                                        </span>
                                    </div>

                                    <h3 className="mt-4 break-words text-lg font-bold tracking-tight text-[#1F2937]">
                                        {diary.title || "Untitled Diary"}
                                    </h3>

                                    <p className="mt-2 line-clamp-2 min-h-10 break-words text-sm leading-relaxed text-gray-500">
                                        {diary.description ||
                                            "No description available."}
                                    </p>

                                    <div className="mt-4 space-y-2 border-t border-indigo-50 pt-4">
                                        <div className="flex items-center gap-2 text-sm text-gray-600">
                                            <BookMarked
                                                size={16}
                                                className="shrink-0 text-[#3730A3]"
                                            />
                                            <span className="break-words">
                                                {diary.subjectName || "Subject"}
                                            </span>
                                        </div>

                                        <div className="flex items-center gap-2 text-sm text-gray-600">
                                            <CalendarDays
                                                size={16}
                                                className="shrink-0 text-[#3730A3]"
                                            />
                                            <span>
                                                {formatDate(diary.date)}
                                            </span>
                                        </div>
                                    </div>

                                    <button
                                        onClick={() =>
                                            setSelectedDiary(diary)
                                        }
                                        className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl border border-indigo-100 bg-white px-4 py-2.5 text-sm font-semibold text-[#3730A3] transition hover:bg-indigo-50"
                                    >
                                        <Eye size={17} />
                                        View Details
                                    </button>
                                </motion.div>
                            ))}
                        </div>
                    </>
                )}
            </div>

            {/* Diary Details Modal */}
            {selectedDiary && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
                    onClick={() => setSelectedDiary(null)}
                >
                    <motion.div
                        initial={{ opacity: 0, scale: 0.95, y: 15 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        onClick={(e) => e.stopPropagation()}
                        className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-indigo-100 bg-white shadow-2xl"
                    >
                        <div className="flex items-center justify-between gap-3 border-b border-indigo-50 p-5 sm:px-6">
                            <div className="flex min-w-0 items-center gap-3">
                                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-[#3730A3]">
                                    <BookOpen size={20} />
                                </div>

                                <h2 className="text-lg font-bold tracking-tight text-[#1F2937]">
                                    Diary Details
                                </h2>
                            </div>

                            <button
                                onClick={() => setSelectedDiary(null)}
                                aria-label="Close diary details"
                                className="rounded-lg p-2 text-gray-500 transition hover:bg-indigo-50 hover:text-[#3730A3]"
                            >
                                <X size={20} />
                            </button>
                        </div>

                        <div className="space-y-5 p-5 sm:p-6">
                            <div>
                                <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                                    Published
                                </span>

                                <h3 className="mt-4 break-words text-xl font-bold tracking-tight text-[#1F2937] sm:text-2xl">
                                    {selectedDiary.title || "Untitled Diary"}
                                </h3>
                            </div>

                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                <div className="rounded-xl border border-indigo-50 bg-[#F8F7FF] p-4">
                                    <p className="text-xs font-medium text-gray-500">
                                        Class
                                    </p>
                                    <p className="mt-1 break-words font-semibold text-[#1F2937]">
                                        {selectedDiary.className ||
                                            selectedDiary.classId ||
                                            "N/A"}
                                    </p>
                                </div>

                                <div className="rounded-xl border border-indigo-50 bg-[#F8F7FF] p-4">
                                    <p className="text-xs font-medium text-gray-500">
                                        Section
                                    </p>
                                    <p className="mt-1 break-words font-semibold text-[#1F2937]">
                                        {selectedDiary.sectionName ||
                                            selectedDiary.sectionId ||
                                            "N/A"}
                                    </p>
                                </div>

                                <div className="rounded-xl border border-indigo-50 bg-[#F8F7FF] p-4">
                                    <p className="text-xs font-medium text-gray-500">
                                        Subject
                                    </p>
                                    <p className="mt-1 break-words font-semibold text-[#1F2937]">
                                        {selectedDiary.subjectName ||
                                            selectedDiary.subjectId ||
                                            "N/A"}
                                    </p>
                                </div>

                                <div className="rounded-xl border border-indigo-50 bg-[#F8F7FF] p-4">
                                    <p className="text-xs font-medium text-gray-500">
                                        Date
                                    </p>
                                    <p className="mt-1 break-words font-semibold text-[#1F2937]">
                                        {formatDate(selectedDiary.date)}
                                    </p>
                                </div>
                            </div>

                            <div>
                                <h4 className="mb-2 font-semibold text-[#1F2937]">
                                    Lesson Description
                                </h4>

                                <div className="rounded-xl border border-indigo-50 bg-[#F8F7FF] p-4">
                                    <p className="whitespace-pre-wrap break-words text-sm leading-7 text-gray-700">
                                        {selectedDiary.description ||
                                            "No description available."}
                                    </p>
                                </div>
                            </div>

                            {selectedDiary.teacherName && (
                                <div className="text-sm text-gray-500">
                                    Published by:{" "}
                                    <span className="font-semibold text-gray-800">
                                        {selectedDiary.teacherName}
                                    </span>
                                </div>
                            )}
                        </div>

                        <div className="border-t border-indigo-50 p-5 sm:px-6">
                            <button
                                onClick={() => setSelectedDiary(null)}
                                className="w-full rounded-xl bg-[#3730A3] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-800"
                            >
                                Close
                            </button>
                        </div>
                    </motion.div>
                </div>
            )}
        </div>
    );
}
