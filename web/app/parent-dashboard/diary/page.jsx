
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
    BookOpen,
    BookMarked,
    CalendarDays,
    Search,
    Eye,
    X,
    RefreshCw,
    AlertCircle,
    Users,
    GraduationCap,
    Filter,
    UserRound,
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

export default function ParentDiaryPage() {
    const [children, setChildren] = useState([]);
    const [selectedStudentId, setSelectedStudentId] = useState("");

    const [diaries, setDiaries] = useState([]);

    const [childrenLoading, setChildrenLoading] = useState(true);
    const [diaryLoading, setDiaryLoading] = useState(false);

    const [error, setError] = useState("");
    const [childrenError, setChildrenError] = useState("");

    const [search, setSearch] = useState("");
    const [selectedSubject, setSelectedSubject] = useState("ALL");
    const [selectedDiary, setSelectedDiary] = useState(null);

    // Fetch linked children
    const fetchChildren = useCallback(async () => {
        try {
            setChildrenLoading(true);
            setChildrenError("");

            const response = await fetch(
                `${API_BASE}/api/parents/children`,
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
                    result.message || "Failed to load children."
                );
            }

            const childList = Array.isArray(result.data)
                ? result.data
                : [];

            setChildren(childList);

            if (childList.length > 0) {
                setSelectedStudentId((current) => {
                    const stillExists = childList.some(
                        (child) => child.studentId === current
                    );

                    return stillExists
                        ? current
                        : childList[0].studentId;
                });
            } else {
                setSelectedStudentId("");
                setDiaries([]);
            }
        } catch (err) {
            setChildrenError(
                err.message || "Failed to load linked children."
            );
        } finally {
            setChildrenLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchChildren();
    }, [fetchChildren]);

    // Fetch selected child's diaries
    const fetchDiaries = useCallback(async () => {
        if (!selectedStudentId) {
            setDiaries([]);
            return;
        }

        try {
            setDiaryLoading(true);
            setError("");

            const response = await fetch(
                `${API_BASE}/api/diary/parent/my?studentId=${encodeURIComponent(
                    selectedStudentId
                )}`,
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
            setDiaries([]);
            setError(err.message || "Something went wrong.");
        } finally {
            setDiaryLoading(false);
        }
    }, [selectedStudentId]);

    useEffect(() => {
        fetchDiaries();
    }, [fetchDiaries]);

    // Selected child
    const selectedChild = useMemo(() => {
        return children.find(
            (child) => child.studentId === selectedStudentId
        );
    }, [children, selectedStudentId]);

    // Subjects
    const subjects = useMemo(() => {
        return [
            ...new Set(
                diaries
                    .map((diary) => diary.subjectName)
                    .filter(Boolean)
            ),
        ].sort();
    }, [diaries]);

    // Search and filter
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

    const handleChildChange = (studentId) => {
        setSelectedStudentId(studentId);
        setSearch("");
        setSelectedSubject("ALL");
        setSelectedDiary(null);
    };

    const handleRefresh = async () => {
        await fetchChildren();
    };

    return (
        <div className="min-h-screen bg-[#F8F7FF] p-4 sm:p-6 lg:p-8">
            <div className="mx-auto max-w-7xl space-y-6">

                {/* Header */}
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                    <div>
                        <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-indigo-700">
                            <BookOpen size={17} />
                            Academic Diary
                        </div>

                        <h1 className="text-2xl font-bold text-gray-900 sm:text-3xl">
                            Child's Class Diary
                        </h1>

                        <p className="mt-2 text-sm text-gray-500">
                            Monitor your child's daily classroom lessons and learning activities.
                        </p>
                    </div>

                    <button
                        onClick={handleRefresh}
                        disabled={childrenLoading || diaryLoading}
                        className="inline-flex items-center justify-center gap-2 rounded-xl border border-indigo-200 bg-white px-4 py-2.5 text-sm font-semibold text-indigo-700 transition hover:bg-indigo-50 disabled:opacity-50"
                    >
                        <RefreshCw
                            size={16}
                            className={
                                childrenLoading || diaryLoading
                                    ? "animate-spin"
                                    : ""
                            }
                        />
                        Refresh
                    </button>
                </div>

                {/* Children Loading */}
                {childrenLoading ? (
                    <div className="h-32 animate-pulse rounded-2xl border border-indigo-100 bg-white" />
                ) : childrenError ? (
                    <div className="flex flex-col gap-3 rounded-xl border border-red-200 bg-red-50 p-4 sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex items-center gap-2 text-sm text-red-700">
                            <AlertCircle size={18} />
                            {childrenError}
                        </div>

                        <button
                            onClick={fetchChildren}
                            className="text-sm font-semibold text-red-700 hover:underline"
                        >
                            Try Again
                        </button>
                    </div>
                ) : children.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-indigo-200 bg-white px-5 py-14 text-center">
                        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
                            <Users size={30} />
                        </div>

                        <h3 className="mt-5 text-lg font-bold text-gray-800">
                            No Linked Children Found
                        </h3>

                        <p className="mt-2 text-sm text-gray-500">
                            No student account is currently linked to your parent account.
                        </p>
                    </div>
                ) : (
                    <>
                        {/* Child Selector */}
                        <div className="rounded-2xl border border-indigo-100 bg-white p-5 shadow-sm">
                            <div className="mb-4 flex items-center gap-2">
                                <Users size={19} className="text-indigo-700" />

                                <h2 className="font-bold text-gray-900">
                                    Select Your Child
                                </h2>
                            </div>

                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                                {children.map((child) => {
                                    const isSelected =
                                        selectedStudentId === child.studentId;

                                    return (
                                        <button
                                            key={child.studentId}
                                            onClick={() =>
                                                handleChildChange(
                                                    child.studentId
                                                )
                                            }
                                            className={`rounded-xl border p-4 text-left transition ${
                                                isSelected
                                                    ? "border-indigo-600 bg-indigo-50 ring-2 ring-indigo-100"
                                                    : "border-gray-200 bg-white hover:border-indigo-300 hover:bg-indigo-50/40"
                                            }`}
                                        >
                                            <div className="flex items-center gap-3">
                                                <div
                                                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
                                                        isSelected
                                                            ? "bg-indigo-700 text-white"
                                                            : "bg-indigo-50 text-indigo-700"
                                                    }`}
                                                >
                                                    <UserRound size={21} />
                                                </div>

                                                <div className="min-w-0 flex-1">
                                                    <p className="truncate font-semibold text-gray-900">
                                                        {child.name ||
                                                            "Student"}
                                                    </p>

                                                    <p className="mt-1 text-xs text-gray-500">
                                                        {child.studentId}
                                                    </p>
                                                </div>

                                                {isSelected && (
                                                    <span className="rounded-full bg-indigo-700 px-2.5 py-1 text-xs font-semibold text-white">
                                                        Selected
                                                    </span>
                                                )}
                                            </div>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        {/* Selected Child Information */}
                        {selectedChild && (
                            <div className="rounded-2xl border border-indigo-100 bg-white p-5 shadow-sm">
                                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                                    <div className="flex items-center gap-3">
                                        <div className="rounded-xl bg-indigo-50 p-3 text-indigo-700">
                                            <GraduationCap size={25} />
                                        </div>

                                        <div>
                                            <p className="text-xs font-medium text-gray-500">
                                                Currently Viewing
                                            </p>

                                            <h2 className="mt-1 text-lg font-bold text-gray-900">
                                                {selectedChild.name}
                                            </h2>

                                            <p className="mt-1 text-xs text-gray-500">
                                                {selectedChild.studentId}
                                            </p>
                                        </div>
                                    </div>

                                    <div className="rounded-xl bg-indigo-50 px-4 py-3">
                                        <p className="text-xs text-indigo-600">
                                            Published Diaries
                                        </p>

                                        <p className="mt-1 text-2xl font-bold text-indigo-800">
                                            {diaries.length}
                                        </p>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* Stats */}
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <div className="rounded-2xl border border-indigo-100 bg-white p-5 shadow-sm">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <p className="text-sm font-medium text-gray-500">
                                            Total Published Diaries
                                        </p>

                                        <h2 className="mt-2 text-3xl font-bold text-indigo-700">
                                            {diaries.length}
                                        </h2>
                                    </div>

                                    <div className="rounded-xl bg-indigo-50 p-3 text-indigo-700">
                                        <BookMarked size={25} />
                                    </div>
                                </div>
                            </div>

                            <div className="rounded-2xl border border-indigo-100 bg-white p-5 shadow-sm">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <p className="text-sm font-medium text-gray-500">
                                            Available Subjects
                                        </p>

                                        <h2 className="mt-2 text-3xl font-bold text-indigo-700">
                                            {subjects.length}
                                        </h2>
                                    </div>

                                    <div className="rounded-xl bg-indigo-50 p-3 text-indigo-700">
                                        <GraduationCap size={25} />
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Search and Filter */}
                        <div className="rounded-2xl border border-indigo-100 bg-white p-4 shadow-sm">
                            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                                <div className="relative md:col-span-2">
                                    <Search
                                        size={18}
                                        className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                                    />

                                    <input
                                        type="text"
                                        value={search}
                                        onChange={(e) =>
                                            setSearch(e.target.value)
                                        }
                                        placeholder="Search by title, description, subject..."
                                        className="w-full rounded-xl border border-gray-200 bg-gray-50 py-3 pl-10 pr-4 text-sm outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-100"
                                    />
                                </div>

                                <div className="relative">
                                    <Filter
                                        size={17}
                                        className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                                    />

                                    <select
                                        value={selectedSubject}
                                        onChange={(e) =>
                                            setSelectedSubject(e.target.value)
                                        }
                                        className="w-full appearance-none rounded-xl border border-gray-200 bg-gray-50 py-3 pl-10 pr-4 text-sm outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-100"
                                    >
                                        <option value="ALL">
                                            All Subjects
                                        </option>

                                        {subjects.map((subject) => (
                                            <option
                                                key={subject}
                                                value={subject}
                                            >
                                                {subject}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            </div>
                        </div>

                        {/* Diary Content */}
                        {diaryLoading ? (
                            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                                {[1, 2, 3, 4].map((item) => (
                                    <div
                                        key={item}
                                        className="h-52 animate-pulse rounded-2xl border border-indigo-100 bg-white p-5"
                                    >
                                        <div className="h-5 w-1/3 rounded bg-gray-200" />
                                        <div className="mt-5 h-4 w-2/3 rounded bg-gray-200" />
                                        <div className="mt-3 h-4 w-full rounded bg-gray-100" />
                                    </div>
                                ))}
                            </div>
                        ) : error ? (
                            <div className="flex flex-col gap-3 rounded-xl border border-red-200 bg-red-50 p-4 sm:flex-row sm:items-center sm:justify-between">
                                <div className="flex items-center gap-2 text-sm text-red-700">
                                    <AlertCircle size={18} />
                                    {error}
                                </div>

                                <button
                                    onClick={fetchDiaries}
                                    className="text-sm font-semibold text-red-700 hover:underline"
                                >
                                    Try Again
                                </button>
                            </div>
                        ) : filteredDiaries.length === 0 ? (
                            <div className="rounded-2xl border border-dashed border-indigo-200 bg-white px-5 py-16 text-center">
                                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
                                    <BookOpen size={30} />
                                </div>

                                <h3 className="mt-5 text-lg font-bold text-gray-800">
                                    {diaries.length === 0
                                        ? "No Diaries Available"
                                        : "No Matching Diaries"}
                                </h3>

                                <p className="mx-auto mt-2 max-w-md text-sm text-gray-500">
                                    {diaries.length === 0
                                        ? "No published class diaries are available for this child yet."
                                        : "Try changing your search or subject filter."}
                                </p>

                                {(search || selectedSubject !== "ALL") && (
                                    <button
                                        onClick={() => {
                                            setSearch("");
                                            setSelectedSubject("ALL");
                                        }}
                                        className="mt-5 rounded-xl bg-indigo-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-800"
                                    >
                                        Clear Filters
                                    </button>
                                )}
                            </div>
                        ) : (
                            <>
                                <div className="flex items-center justify-between">
                                    <h2 className="text-lg font-bold text-gray-800">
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
                                            initial={{
                                                opacity: 0,
                                                y: 15,
                                            }}
                                            animate={{
                                                opacity: 1,
                                                y: 0,
                                            }}
                                            transition={{
                                                duration: 0.25,
                                            }}
                                            className="group rounded-2xl border border-indigo-100 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md"
                                        >
                                            <div className="flex items-start justify-between gap-3">
                                                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700">
                                                    <BookOpen size={22} />
                                                </div>

                                                <span className="rounded-full bg-green-50 px-3 py-1 text-xs font-semibold text-green-700">
                                                    Published
                                                </span>
                                            </div>

                                            <h3 className="mt-4 text-lg font-bold text-gray-900">
                                                {diary.title ||
                                                    "Untitled Diary"}
                                            </h3>

                                            <p className="mt-2 line-clamp-2 min-h-10 text-sm leading-6 text-gray-500">
                                                {diary.description ||
                                                    "No description available."}
                                            </p>

                                            <div className="mt-4 space-y-2 border-t border-gray-100 pt-4">
                                                <div className="flex items-center gap-2 text-sm text-gray-600">
                                                    <BookMarked
                                                        size={16}
                                                        className="text-indigo-600"
                                                    />
                                                    <span>
                                                        {diary.subjectName ||
                                                            "Subject"}
                                                    </span>
                                                </div>

                                                <div className="flex items-center gap-2 text-sm text-gray-600">
                                                    <CalendarDays
                                                        size={16}
                                                        className="text-indigo-600"
                                                    />
                                                    <span>
                                                        {formatDate(
                                                            diary.date
                                                        )}
                                                    </span>
                                                </div>
                                            </div>

                                            <button
                                                onClick={() =>
                                                    setSelectedDiary(diary)
                                                }
                                                className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-50 py-3 text-sm font-semibold text-indigo-700 transition hover:bg-indigo-700 hover:text-white"
                                            >
                                                <Eye size={17} />
                                                View Details
                                            </button>
                                        </motion.div>
                                    ))}
                                </div>
                            </>
                        )}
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
                        initial={{
                            opacity: 0,
                            scale: 0.95,
                            y: 15,
                        }}
                        animate={{
                            opacity: 1,
                            scale: 1,
                            y: 0,
                        }}
                        onClick={(e) => e.stopPropagation()}
                        className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl"
                    >
                        <div className="flex items-center justify-between border-b border-gray-100 p-5">
                            <div className="flex items-center gap-3">
                                <div className="rounded-xl bg-indigo-50 p-2.5 text-indigo-700">
                                    <BookOpen size={22} />
                                </div>

                                <h2 className="text-lg font-bold text-gray-900">
                                    Diary Details
                                </h2>
                            </div>

                            <button
                                onClick={() => setSelectedDiary(null)}
                                className="rounded-lg p-2 text-gray-500 transition hover:bg-gray-100 hover:text-gray-900"
                            >
                                <X size={20} />
                            </button>
                        </div>

                        <div className="space-y-5 p-5 sm:p-6">
                            <div>
                                <span className="rounded-full bg-green-50 px-3 py-1 text-xs font-semibold text-green-700">
                                    Published
                                </span>

                                <h3 className="mt-4 text-2xl font-bold text-gray-900">
                                    {selectedDiary.title ||
                                        "Untitled Diary"}
                                </h3>
                            </div>

                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                <div className="rounded-xl bg-indigo-50/70 p-4">
                                    <p className="text-xs font-medium text-gray-500">
                                        Class
                                    </p>

                                    <p className="mt-1 font-semibold text-gray-900">
                                        {selectedDiary.className ||
                                            selectedDiary.classId ||
                                            "N/A"}
                                    </p>
                                </div>

                                <div className="rounded-xl bg-indigo-50/70 p-4">
                                    <p className="text-xs font-medium text-gray-500">
                                        Section
                                    </p>

                                    <p className="mt-1 font-semibold text-gray-900">
                                        {selectedDiary.sectionName ||
                                            selectedDiary.sectionId ||
                                            "N/A"}
                                    </p>
                                </div>

                                <div className="rounded-xl bg-indigo-50/70 p-4">
                                    <p className="text-xs font-medium text-gray-500">
                                        Subject
                                    </p>

                                    <p className="mt-1 font-semibold text-gray-900">
                                        {selectedDiary.subjectName ||
                                            selectedDiary.subjectId ||
                                            "N/A"}
                                    </p>
                                </div>

                                <div className="rounded-xl bg-indigo-50/70 p-4">
                                    <p className="text-xs font-medium text-gray-500">
                                        Date
                                    </p>

                                    <p className="mt-1 font-semibold text-gray-900">
                                        {formatDate(selectedDiary.date)}
                                    </p>
                                </div>
                            </div>

                            <div>
                                <h4 className="mb-2 font-semibold text-gray-900">
                                    Lesson Description
                                </h4>

                                <div className="rounded-xl border border-gray-100 bg-gray-50 p-4">
                                    <p className="whitespace-pre-wrap text-sm leading-7 text-gray-700">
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

                        <div className="border-t border-gray-100 p-5">
                            <button
                                onClick={() => setSelectedDiary(null)}
                                className="w-full rounded-xl bg-indigo-700 py-3 text-sm font-semibold text-white transition hover:bg-indigo-800"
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
