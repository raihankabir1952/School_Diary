"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
    AlertCircle,
    BookOpen,
    CalendarDays,
    Eye,
    FileText,
    Loader2,
    Pencil,
    Plus,
    RefreshCw,
    Search,
    Trash2,
    X,
} from "lucide-react";
import { toast } from "sonner";

const API_URL =
    process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

const inputClassName =
    "w-full rounded-xl border border-indigo-100 bg-[#F8F7FF]/60 px-4 py-2.5 text-sm text-gray-800 outline-none transition placeholder:text-gray-400 focus:border-[#3730A3] focus:bg-white focus:ring-2 focus:ring-indigo-100 disabled:cursor-not-allowed disabled:opacity-60";

const labelClassName = "mb-2 block text-sm font-medium text-gray-700";

const createEmptyForm = () => ({
    title: "",
    description: "",
    classId: "",
    sectionId: "",
    subjectId: "",
    date: new Date().toISOString().slice(0, 10),
    status: "PUBLISHED",
});

export default function TeacherDiaryPage() {
    const [diaries, setDiaries] = useState([]);
    const [assignments, setAssignments] = useState([]);

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [deleting, setDeleting] = useState(false);
    const [error, setError] = useState("");

    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("ALL");

    const [showForm, setShowForm] = useState(false);
    const [editingDiary, setEditingDiary] = useState(null);
    const [selectedDiary, setSelectedDiary] = useState(null);
    const [deletingDiary, setDeletingDiary] = useState(null);

    const [form, setForm] = useState(createEmptyForm);

    // Fetch Teacher Diaries
    const fetchDiaries = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            const response = await fetch(`${API_URL}/api/diary/my`, {
                credentials: "include",
            });

            const result = await response.json();

            if (!response.ok || !result.success) {
                throw new Error(
                    result.message || "Failed to load diaries."
                );
            }

            setDiaries(Array.isArray(result.data) ? result.data : []);
            setAssignments(
                Array.isArray(result.assignments)
                    ? result.assignments
                    : []
            );
        } catch (err) {
            setError(err.message || "Something went wrong.");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchDiaries();
    }, [fetchDiaries]);

    // Search and Filter
    const filteredDiaries = useMemo(() => {
        const keyword = search.toLowerCase().trim();

        return diaries.filter((item) => {
            const matchesSearch =
                !keyword ||
                [
                    item.title,
                    item.description,
                    item.diaryId,
                    item.subjectName,
                    item.className,
                ].some((value) =>
                    String(value || "")
                        .toLowerCase()
                        .includes(keyword)
                );

            const matchesStatus =
                statusFilter === "ALL" ||
                item.status === statusFilter;

            return matchesSearch && matchesStatus;
        });
    }, [diaries, search, statusFilter]);

    // Available Classes
    const availableClasses = useMemo(() => {
        return [
            ...new Map(
                assignments.map((item) => [
                    item.classId,
                    item,
                ])
            ).values(),
        ];
    }, [assignments]);

    // Assignments of Selected Class
    const selectedClassAssignments = useMemo(() => {
        return assignments.filter(
            (item) => item.classId === form.classId
        );
    }, [assignments, form.classId]);

    // Available Sections
    const availableSections = useMemo(() => {
        return [
            ...new Map(
                selectedClassAssignments.map((item) => [
                    item.sectionId,
                    item,
                ])
            ).values(),
        ];
    }, [selectedClassAssignments]);

    // Available Subjects
    // Backend structure: assignment.subjects[]
    const availableSubjects = useMemo(() => {
        const selectedAssignments =
            selectedClassAssignments.filter(
                (item) => item.sectionId === form.sectionId
            );

        return selectedAssignments.flatMap((item) =>
            Array.isArray(item.subjects)
                ? item.subjects
                : []
        );
    }, [selectedClassAssignments, form.sectionId]);

    // Format Date
    const formatDate = (date) => {
        if (!date) return "N/A";

        const parsedDate = new Date(date);

        if (Number.isNaN(parsedDate.getTime())) {
            return "N/A";
        }

        return parsedDate.toLocaleDateString("en-GB", {
            day: "2-digit",
            month: "short",
            year: "numeric",
        });
    };

    // Create Diary
    const openCreateForm = () => {
        setEditingDiary(null);
        setForm(createEmptyForm());
        setShowForm(true);
    };

    // Edit Diary
    const openEditForm = (diary) => {
        setEditingDiary(diary);

        setForm({
            title: diary.title || "",
            description: diary.description || "",
            classId: diary.classId || "",
            sectionId: diary.sectionId || "",
            subjectId: diary.subjectId || "",
            date: diary.date
                ? new Date(diary.date)
                    .toISOString()
                    .slice(0, 10)
                : "",
            status: diary.status || "PUBLISHED",
        });

        setShowForm(true);
        setSelectedDiary(null);
    };

    // Close Form
    const closeForm = () => {
        setShowForm(false);
        setEditingDiary(null);
        setForm(createEmptyForm());
    };

    // Handle Form Submit
    const handleSubmit = async (e) => {
        e.preventDefault();

        if (
            !form.classId ||
            !form.sectionId ||
            !form.subjectId
        ) {
            toast.error(
                "Please select class, section and subject."
            );
            return;
        }

        try {
            setSaving(true);

            const url = editingDiary
                ? `${API_URL}/api/diary/${editingDiary.diaryId}`
                : `${API_URL}/api/diary`;

            const response = await fetch(url, {
                method: editingDiary ? "PATCH" : "POST",
                credentials: "include",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify(form),
            });

            const result = await response.json();

            if (!response.ok || !result.success) {
                throw new Error(
                    result.message || "Failed to save diary."
                );
            }

            toast.success(
                editingDiary
                    ? "Diary updated successfully."
                    : "Diary created successfully."
            );

            closeForm();
            await fetchDiaries();
        } catch (err) {
            toast.error(
                err.message || "Failed to save diary."
            );
        } finally {
            setSaving(false);
        }
    };

    // Delete Diary
    const handleDelete = async () => {
        if (!deletingDiary) return;

        try {
            setDeleting(true);

            const response = await fetch(
                `${API_URL}/api/diary/${deletingDiary.diaryId}`,
                {
                    method: "DELETE",
                    credentials: "include",
                }
            );

            const result = await response.json();

            if (!response.ok || !result.success) {
                throw new Error(
                    result.message || "Failed to delete diary."
                );
            }

            toast.success("Diary deleted successfully.");

            setDiaries((prev) =>
                prev.filter(
                    (item) =>
                        item.diaryId !== deletingDiary.diaryId
                )
            );

            setDeletingDiary(null);
            setSelectedDiary(null);
        } catch (err) {
            toast.error(
                err.message || "Failed to delete diary."
            );
        } finally {
            setDeleting(false);
        }
    };

    // Statistics
    const stats = [
        {
            label: "Total Diaries",
            value: diaries.length,
            icon: BookOpen,
            color: "bg-indigo-50 text-indigo-700",
        },
        {
            label: "Published",
            value: diaries.filter(
                (item) => item.status === "PUBLISHED"
            ).length,
            icon: FileText,
            color: "bg-green-50 text-green-700",
        },
        {
            label: "Drafts",
            value: diaries.filter(
                (item) => item.status === "DRAFT"
            ).length,
            icon: Pencil,
            color: "bg-amber-50 text-amber-700",
        },
    ];

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                <div className="min-w-0">
                    <div className="flex items-center gap-3">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-100 text-[#3730A3]">
                            <BookOpen size={24} />
                        </div>

                        <h1 className="text-2xl font-bold tracking-tight text-[#1F2937] sm:text-3xl">
                            My Class Diary
                        </h1>
                    </div>

                    <p className="mt-1.5 text-sm leading-relaxed text-gray-500 sm:text-base">
                        Create and manage your daily classroom activities.
                    </p>
                </div>

                <div className="flex flex-wrap gap-2">
                    <button
                        type="button"
                        onClick={fetchDiaries}
                        disabled={loading}
                        className="inline-flex items-center justify-center gap-2 rounded-xl border border-indigo-100 bg-white px-4 py-2.5 text-sm font-semibold text-[#3730A3] shadow-sm transition hover:bg-indigo-50 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                        <RefreshCw
                            size={16}
                            className={loading ? "animate-spin" : ""}
                        />
                        Refresh
                    </button>

                    <button
                        type="button"
                        onClick={openCreateForm}
                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#3730A3] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-800"
                    >
                        <Plus size={18} />
                        Create Diary
                    </button>
                </div>
            </div>

            {/* Statistics */}
            <div className="grid gap-4 sm:grid-cols-3">
                {stats.map((stat) => {
                    const Icon = stat.icon;

                    return (
                        <div
                            key={stat.label}
                            className="rounded-2xl border border-indigo-100/70 bg-white p-5 shadow-sm"
                        >
                            <div className="flex items-center justify-between gap-3">
                                <div className="min-w-0">
                                    <p className="text-sm font-medium text-gray-500">
                                        {stat.label}
                                    </p>

                                    <p className="mt-2 text-2xl font-bold tracking-tight text-[#1F2937]">
                                        {loading ? "..." : stat.value}
                                    </p>
                                </div>

                                <div className={`rounded-xl p-3 ${stat.color}`}>
                                    <Icon size={22} />
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>

            {/* Assignments */}
            <div className="rounded-2xl border border-indigo-100/70 bg-white p-5 shadow-sm sm:p-6">
                <h2 className="mb-3 text-base font-bold tracking-tight text-[#1F2937] sm:text-lg">
                    My Teaching Assignments
                </h2>

                {assignments.length === 0 ? (
                    <p className="text-sm text-gray-500">
                        No teaching assignments found.
                    </p>
                ) : (
                    <div className="flex flex-wrap gap-2">
                        {assignments.flatMap((item) =>
                            (item.subjects || []).map((subject) => (
                                <span
                                    key={`${item.classId}-${item.sectionId}-${subject.subjectId}`}
                                    className="max-w-full break-words rounded-lg border border-indigo-100 bg-[#F8F7FF] px-3 py-2 text-xs font-medium text-indigo-800"
                                >
                                    {item.className} / {item.sectionName} / {subject.subjectName}
                                </span>
                            ))
                        )}
                    </div>
                )}
            </div>

            {/* Search and Filters */}
            <div className="rounded-2xl border border-indigo-100/70 bg-white p-5 shadow-sm sm:p-6">
                <div className="mb-4 flex items-center gap-2">
                    <Search size={18} className="text-[#3730A3]" />

                    <h2 className="text-base font-bold tracking-tight text-[#1F2937] sm:text-lg">
                        Search Diaries
                    </h2>
                </div>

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
                            placeholder="Search by title, subject or diary ID..."
                            aria-label="Search diaries"
                            className={`${inputClassName} pl-10`}
                        />
                    </div>

                    <select
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                        aria-label="Filter diaries by status"
                        className={`${inputClassName} sm:w-48`}
                    >
                        <option value="ALL">All Status</option>
                        <option value="PUBLISHED">Published</option>
                        <option value="DRAFT">Draft</option>
                    </select>
                </div>

                <p className="mt-3 text-xs text-gray-500">
                    Showing {filteredDiaries.length} of {diaries.length} diaries
                </p>
            </div>

            {/* Error */}
            {error && (
                <div className="rounded-2xl border border-red-200 bg-red-50 p-5 sm:p-6">
                    <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-red-100 text-red-600">
                            <AlertCircle size={22} />
                        </div>

                        <div className="min-w-0 flex-1">
                            <p className="font-semibold text-red-700">
                                Failed to load diaries
                            </p>
                            <p className="mt-0.5 break-words text-sm text-red-600">
                                {error}
                            </p>
                        </div>

                        <button
                            type="button"
                            onClick={fetchDiaries}
                            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#3730A3] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-800"
                        >
                            <RefreshCw size={15} />
                            Retry
                        </button>
                    </div>
                </div>
            )}

            {/* Diary List */}
            <div className="rounded-2xl border border-indigo-100/70 bg-white p-5 shadow-sm sm:p-6">
                <div className="mb-5">
                    <h2 className="text-base font-bold tracking-tight text-[#1F2937] sm:text-lg">
                        My Diary Entries
                    </h2>
                </div>

                {loading ? (
                    <div className="flex min-h-52 flex-col items-center justify-center gap-3 rounded-xl border border-indigo-50 bg-[#F8F7FF] px-4 py-10">
                        <Loader2 className="h-7 w-7 animate-spin text-[#3730A3]" />
                        <p className="text-sm text-gray-500">Loading diaries...</p>
                    </div>
                ) : filteredDiaries.length === 0 ? (
                    <div className="flex flex-col items-center rounded-2xl border border-dashed border-indigo-200 bg-white/70 px-5 py-10 text-center">
                        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-indigo-100 text-[#3730A3]">
                            <BookOpen size={22} />
                        </div>

                        <h3 className="mt-4 text-sm font-semibold text-gray-800">
                            No Diary Found
                        </h3>

                        <p className="mt-1 max-w-xs text-sm leading-relaxed text-gray-500">
                            Create your first diary entry or change your filters.
                        </p>

                        <button
                            type="button"
                            onClick={openCreateForm}
                            className="mt-4 inline-flex items-center justify-center gap-2 rounded-xl bg-[#3730A3] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-800"
                        >
                            <Plus size={16} />
                            Create Diary
                        </button>
                    </div>
                ) : (
                    <div className="overflow-x-auto rounded-xl border border-indigo-100/70">
                        <table className="w-full min-w-[850px] text-left text-sm">
                            <thead className="bg-[#F8F7FF] text-xs uppercase tracking-wide text-gray-500">
                                <tr>
                                    <th className="px-4 py-3 font-semibold">Diary</th>
                                    <th className="px-4 py-3 font-semibold">Class</th>
                                    <th className="px-4 py-3 font-semibold">Subject</th>
                                    <th className="px-4 py-3 font-semibold">Date</th>
                                    <th className="px-4 py-3 font-semibold">Status</th>
                                    <th className="px-4 py-3 text-right font-semibold">
                                        Actions
                                    </th>
                                </tr>
                            </thead>

                            <tbody className="divide-y divide-indigo-50">
                                {filteredDiaries.map((item) => (
                                    <tr
                                        key={item.diaryId}
                                        className="transition hover:bg-indigo-50/30"
                                    >
                                        <td className="px-4 py-3 align-middle">
                                            <p className="break-words font-semibold text-gray-800">
                                                {item.title}
                                            </p>

                                            <p className="mt-1 break-all text-xs text-gray-400">
                                                {item.diaryId}
                                            </p>
                                        </td>

                                        <td className="px-4 py-3 align-middle text-sm text-gray-700">
                                            {item.className} - {item.sectionName}
                                        </td>

                                        <td className="px-4 py-3 align-middle text-sm text-gray-700">
                                            {item.subjectName}
                                        </td>

                                        <td className="px-4 py-3 align-middle text-sm text-gray-600">
                                            <span className="flex items-center gap-2 whitespace-nowrap">
                                                <CalendarDays
                                                    size={15}
                                                    className="text-gray-400"
                                                />
                                                {formatDate(item.date)}
                                            </span>
                                        </td>

                                        <td className="px-4 py-3 align-middle">
                                            <span
                                                className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${
                                                    item.status === "PUBLISHED"
                                                        ? "bg-green-50 text-green-700"
                                                        : "bg-amber-50 text-amber-700"
                                                }`}
                                            >
                                                {item.status}
                                            </span>
                                        </td>

                                        <td className="px-4 py-3 align-middle">
                                            <div className="flex justify-end gap-2">
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setSelectedDiary(item)
                                                    }
                                                    title="View"
                                                    aria-label={`View ${item.title}`}
                                                    className="rounded-lg bg-indigo-50 p-2 text-[#3730A3] transition hover:bg-indigo-100"
                                                >
                                                    <Eye size={16} />
                                                </button>

                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        openEditForm(item)
                                                    }
                                                    title="Edit"
                                                    aria-label={`Edit ${item.title}`}
                                                    className="rounded-lg bg-amber-50 p-2 text-amber-700 transition hover:bg-amber-100"
                                                >
                                                    <Pencil size={16} />
                                                </button>

                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setDeletingDiary(item)
                                                    }
                                                    title="Delete"
                                                    aria-label={`Delete ${item.title}`}
                                                    className="rounded-lg bg-red-50 p-2 text-red-600 transition hover:bg-red-100"
                                                >
                                                    <Trash2 size={16} />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {/* Create / Edit Modal */}
            {showForm && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/50 p-4 backdrop-blur-sm">
                    <form
                        onSubmit={handleSubmit}
                        className="max-h-[90vh] w-full max-w-xl space-y-4 overflow-y-auto rounded-2xl border border-indigo-100/70 bg-white p-5 shadow-xl sm:p-6"
                    >
                        <div className="flex items-start justify-between gap-4">
                            <div className="min-w-0">
                                <h2 className="text-xl font-bold tracking-tight text-[#1F2937]">
                                    {editingDiary
                                        ? "Edit Diary"
                                        : "Create New Diary"}
                                </h2>

                                <p className="mt-1 text-sm leading-relaxed text-gray-500">
                                    Enter the details of today&apos;s classroom lesson.
                                </p>
                            </div>

                            <button
                                type="button"
                                onClick={closeForm}
                                aria-label="Close diary form"
                                className="rounded-lg p-2 text-gray-500 transition hover:bg-indigo-50 hover:text-[#3730A3]"
                            >
                                <X size={20} />
                            </button>
                        </div>

                        {/* Title */}
                        <div>
                            <label htmlFor="diary-title" className={labelClassName}>
                                Diary Title
                            </label>

                            <input
                                id="diary-title"
                                required
                                maxLength={150}
                                value={form.title}
                                onChange={(e) =>
                                    setForm({
                                        ...form,
                                        title: e.target.value,
                                    })
                                }
                                placeholder="Enter lesson title"
                                className={inputClassName}
                            />
                        </div>

                        {/* Description */}
                        <div>
                            <label
                                htmlFor="diary-description"
                                className={labelClassName}
                            >
                                Description
                            </label>

                            <textarea
                                id="diary-description"
                                required
                                rows={5}
                                value={form.description}
                                onChange={(e) =>
                                    setForm({
                                        ...form,
                                        description: e.target.value,
                                    })
                                }
                                placeholder="What did you teach today?"
                                className={`${inputClassName} resize-none`}
                            />
                        </div>

                        {/* Class and Section */}
                        <div className="grid gap-4 sm:grid-cols-2">
                            <div>
                                <label
                                    htmlFor="diary-class"
                                    className={labelClassName}
                                >
                                    Class
                                </label>

                                <select
                                    id="diary-class"
                                    required
                                    value={form.classId}
                                    onChange={(e) =>
                                        setForm({
                                            ...form,
                                            classId: e.target.value,
                                            sectionId: "",
                                            subjectId: "",
                                        })
                                    }
                                    className={inputClassName}
                                >
                                    <option value="">
                                        Select Class
                                    </option>

                                    {availableClasses.map((item) => (
                                        <option
                                            key={item.classId}
                                            value={item.classId}
                                        >
                                            {item.className}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label
                                    htmlFor="diary-section"
                                    className={labelClassName}
                                >
                                    Section
                                </label>

                                <select
                                    id="diary-section"
                                    required
                                    disabled={!form.classId}
                                    value={form.sectionId}
                                    onChange={(e) =>
                                        setForm({
                                            ...form,
                                            sectionId: e.target.value,
                                            subjectId: "",
                                        })
                                    }
                                    className={inputClassName}
                                >
                                    <option value="">
                                        Select Section
                                    </option>

                                    {availableSections.map((item) => (
                                        <option
                                            key={`${item.classId}-${item.sectionId}`}
                                            value={item.sectionId}
                                        >
                                            {item.sectionName}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </div>

                        {/* Subject */}
                        <div>
                            <label
                                htmlFor="diary-subject"
                                className={labelClassName}
                            >
                                Subject
                            </label>

                            <select
                                id="diary-subject"
                                required
                                disabled={!form.sectionId}
                                value={form.subjectId}
                                onChange={(e) =>
                                    setForm({
                                        ...form,
                                        subjectId: e.target.value,
                                    })
                                }
                                className={inputClassName}
                            >
                                <option value="">
                                    Select Subject
                                </option>

                                {availableSubjects.map((item) => (
                                    <option
                                        key={item.subjectId}
                                        value={item.subjectId}
                                    >
                                        {item.subjectName}
                                    </option>
                                ))}
                            </select>

                            {form.sectionId &&
                                availableSubjects.length === 0 && (
                                    <p className="mt-1 text-xs text-amber-600">
                                        No subjects assigned to this section.
                                    </p>
                                )}
                        </div>

                        {/* Date and Status */}
                        <div className="grid gap-4 sm:grid-cols-2">
                            <div>
                                <label
                                    htmlFor="diary-date"
                                    className={labelClassName}
                                >
                                    Diary Date
                                </label>

                                <input
                                    id="diary-date"
                                    type="date"
                                    required
                                    value={form.date}
                                    onChange={(e) =>
                                        setForm({
                                            ...form,
                                            date: e.target.value,
                                        })
                                    }
                                    className={inputClassName}
                                />
                            </div>

                            <div>
                                <label
                                    htmlFor="diary-status"
                                    className={labelClassName}
                                >
                                    Status
                                </label>

                                <select
                                    id="diary-status"
                                    value={form.status}
                                    onChange={(e) =>
                                        setForm({
                                            ...form,
                                            status: e.target.value,
                                        })
                                    }
                                    className={inputClassName}
                                >
                                    <option value="PUBLISHED">
                                        Published
                                    </option>
                                    <option value="DRAFT">
                                        Draft
                                    </option>
                                </select>
                            </div>
                        </div>

                        {/* Actions */}
                        <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
                            <button
                                type="button"
                                onClick={closeForm}
                                className="inline-flex items-center justify-center gap-2 rounded-xl border border-indigo-100 bg-white px-4 py-2.5 text-sm font-semibold text-[#3730A3] transition hover:bg-indigo-50"
                            >
                                Cancel
                            </button>

                            <button
                                type="submit"
                                disabled={saving}
                                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#3730A3] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-800 disabled:cursor-not-allowed disabled:opacity-60"
                            >
                                {saving && (
                                    <Loader2
                                        size={16}
                                        className="animate-spin"
                                    />
                                )}

                                {editingDiary
                                    ? "Save Changes"
                                    : "Create Diary"}
                            </button>
                        </div>
                    </form>
                </div>
            )}

            {/* View Modal */}
            {selectedDiary && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/50 p-4 backdrop-blur-sm"
                    onClick={() => setSelectedDiary(null)}
                >
                    <div
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="diary-details-title"
                        className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-indigo-100/70 bg-white p-5 shadow-xl sm:p-6"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="flex items-start justify-between gap-4">
                            <div className="min-w-0">
                                <p className="break-all text-xs font-semibold text-[#3730A3]">
                                    {selectedDiary.diaryId}
                                </p>

                                <h2
                                    id="diary-details-title"
                                    className="mt-1 break-words text-xl font-bold tracking-tight text-[#1F2937]"
                                >
                                    {selectedDiary.title}
                                </h2>
                            </div>

                            <button
                                type="button"
                                onClick={() => setSelectedDiary(null)}
                                aria-label="Close diary details"
                                className="rounded-lg p-2 text-gray-500 transition hover:bg-indigo-50 hover:text-[#3730A3]"
                            >
                                <X size={20} />
                            </button>
                        </div>

                        <div className="mt-5 grid grid-cols-1 gap-4 rounded-xl border border-indigo-50 bg-[#F8F7FF] p-4 text-sm sm:grid-cols-2">
                            <div>
                                <p className="text-xs text-gray-500">
                                    Class
                                </p>

                                <p className="mt-1 break-words font-semibold text-gray-800">
                                    {selectedDiary.className} - {selectedDiary.sectionName}
                                </p>
                            </div>

                            <div>
                                <p className="text-xs text-gray-500">
                                    Subject
                                </p>

                                <p className="mt-1 break-words font-semibold text-gray-800">
                                    {selectedDiary.subjectName}
                                </p>
                            </div>

                            <div>
                                <p className="text-xs text-gray-500">
                                    Date
                                </p>

                                <p className="mt-1 font-semibold text-gray-800">
                                    {formatDate(selectedDiary.date)}
                                </p>
                            </div>

                            <div>
                                <p className="text-xs text-gray-500">
                                    Status
                                </p>

                                <p className="mt-1 font-semibold text-gray-800">
                                    {selectedDiary.status}
                                </p>
                            </div>
                        </div>

                        <div className="mt-5">
                            <h3 className="mb-2 text-sm font-semibold text-gray-800">
                                Lesson Description
                            </h3>

                            <p className="whitespace-pre-wrap break-words rounded-xl border border-indigo-100/70 bg-[#F8F7FF]/60 p-4 text-sm leading-7 text-gray-600">
                                {selectedDiary.description}
                            </p>
                        </div>

                        <div className="mt-5 flex justify-end">
                            <button
                                type="button"
                                onClick={() =>
                                    openEditForm(selectedDiary)
                                }
                                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#3730A3] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-800"
                            >
                                <Pencil size={15} />
                                Edit Diary
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Delete Confirmation */}
            {deletingDiary && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/50 p-4 backdrop-blur-sm">
                    <div
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="delete-diary-title"
                        className="w-full max-w-md rounded-2xl border border-indigo-100/70 bg-white p-5 shadow-xl sm:p-6"
                    >
                        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-600">
                            <Trash2 size={23} />
                        </div>

                        <h2
                            id="delete-diary-title"
                            className="mt-4 text-center text-lg font-bold tracking-tight text-[#1F2937]"
                        >
                            Delete Diary?
                        </h2>

                        <p className="mt-2 break-words text-center text-sm leading-relaxed text-gray-500">
                            Are you sure you want to delete{" "}
                            <strong>{deletingDiary.title}</strong>? This action cannot
                            be undone.
                        </p>

                        <div className="mt-6 flex flex-col-reverse justify-center gap-3 sm:flex-row">
                            <button
                                type="button"
                                onClick={() => setDeletingDiary(null)}
                                disabled={deleting}
                                className="inline-flex items-center justify-center gap-2 rounded-xl border border-indigo-100 bg-white px-4 py-2.5 text-sm font-semibold text-[#3730A3] transition hover:bg-indigo-50 disabled:cursor-not-allowed disabled:opacity-60"
                            >
                                Cancel
                            </button>

                            <button
                                type="button"
                                onClick={handleDelete}
                                disabled={deleting}
                                className="inline-flex items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
                            >
                                {deleting && (
                                    <Loader2
                                        size={16}
                                        className="animate-spin"
                                    />
                                )}

                                Delete
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
