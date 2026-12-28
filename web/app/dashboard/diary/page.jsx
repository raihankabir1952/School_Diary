
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  BookOpen,
  Search,
  Filter,
  CalendarDays,
  GraduationCap,
  User,
  Eye,
  Pencil,
  Trash2,
  Loader2,
  RefreshCw,
  X,
  AlertCircle,
  FileText,
  ChevronDown,
} from "lucide-react";
import { toast } from "sonner";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

export default function AdminDiaryPage() {
  const [diaries, setDiaries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [classFilter, setClassFilter] = useState("ALL");
  const [sectionFilter, setSectionFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const [selectedDiary, setSelectedDiary] = useState(null);
  const [editingDiary, setEditingDiary] = useState(null);
  const [deletingDiary, setDeletingDiary] = useState(null);

  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const fetchDiaries = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(`${API_URL}/api/diary/admin`, {
        credentials: "include",
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Failed to load diaries.");
      }

      setDiaries(result.data || []);
    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDiaries();
  }, [fetchDiaries]);

  const classes = useMemo(
    () =>
      [...new Set(diaries.map((item) => item.className).filter(Boolean))],
    [diaries]
  );

  const sections = useMemo(() => {
    return [
      ...new Set(
        diaries
          .filter(
            (item) =>
              classFilter === "ALL" ||
              item.className === classFilter
          )
          .map((item) => item.sectionName)
          .filter(Boolean)
      ),
    ];
  }, [diaries, classFilter]);

  const filteredDiaries = useMemo(() => {
    const keyword = search.toLowerCase().trim();

    return diaries.filter((item) => {
      const matchesSearch =
        !keyword ||
        [
          item.title,
          item.description,
          item.teacherName,
          item.subjectName,
          item.diaryId,
        ].some((value) =>
          String(value || "").toLowerCase().includes(keyword)
        );

      const matchesClass =
        classFilter === "ALL" ||
        item.className === classFilter;

      const matchesSection =
        sectionFilter === "ALL" ||
        item.sectionName === sectionFilter;

      const matchesStatus =
        statusFilter === "ALL" ||
        item.status === statusFilter;

      return (
        matchesSearch &&
        matchesClass &&
        matchesSection &&
        matchesStatus
      );
    });
  }, [
    diaries,
    search,
    classFilter,
    sectionFilter,
    statusFilter,
  ]);

  const formatDate = (date) => {
    if (!date) return "N/A";

    return new Date(date).toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const resetFilters = () => {
    setSearch("");
    setClassFilter("ALL");
    setSectionFilter("ALL");
    setStatusFilter("ALL");
  };

  const handleUpdate = async (e) => {
    e.preventDefault();

    try {
      setSaving(true);

      const response = await fetch(
        `${API_URL}/api/diary/admin/${editingDiary.diaryId}`,
        {
          method: "PATCH",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            title: editingDiary.title,
            description: editingDiary.description,
            classId: editingDiary.classId,
            sectionId: editingDiary.sectionId,
            subjectId: editingDiary.subjectId,
            date: editingDiary.date,
            status: editingDiary.status,
          }),
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Failed to update diary.");
      }

      toast.success("Diary updated successfully.");
      setEditingDiary(null);
      setSelectedDiary(null);
      await fetchDiaries();
    } catch (err) {
      toast.error(err.message || "Failed to update diary.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deletingDiary) return;

    try {
      setDeleting(true);

      const response = await fetch(
        `${API_URL}/api/diary/admin/${deletingDiary.diaryId}`,
        {
          method: "DELETE",
          credentials: "include",
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Failed to delete diary.");
      }

      toast.success("Diary deleted successfully.");

      setDiaries((prev) =>
        prev.filter(
          (item) => item.diaryId !== deletingDiary.diaryId
        )
      );

      setDeletingDiary(null);
      setSelectedDiary(null);
    } catch (err) {
      toast.error(err.message || "Failed to delete diary.");
    } finally {
      setDeleting(false);
    }
  };

  const stats = [
    {
      label: "Total Diaries",
      value: diaries.length,
      icon: BookOpen,
      color: "bg-indigo-50 text-indigo-700",
    },
    {
      label: "Published",
      value: diaries.filter((item) => item.status === "PUBLISHED").length,
      icon: FileText,
      color: "bg-green-50 text-green-700",
    },
    {
      label: "Drafts",
      value: diaries.filter((item) => item.status === "DRAFT").length,
      icon: Pencil,
      color: "bg-amber-50 text-amber-700",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:flex-wrap sm:items-start">
        <div className="min-w-0">
          <div className="flex items-start gap-3">
            <div className="shrink-0 rounded-xl bg-indigo-100 p-3 text-[#3730A3]">
              <BookOpen size={24} />
            </div>
            <div className="min-w-0">
              <h1 className="text-2xl font-bold tracking-tight text-[#1F2937] sm:text-3xl">
                Diary Management
              </h1>
              <p className="mt-1.5 text-sm leading-relaxed text-gray-500 sm:text-base">
                Manage and monitor daily class diary entries.
              </p>
            </div>
          </div>
        </div>

        <button
          onClick={fetchDiaries}
          disabled={loading}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-indigo-100 bg-white px-4 py-2.5 text-sm font-semibold text-[#3730A3] shadow-sm transition hover:bg-indigo-50 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
        >
          <RefreshCw
            size={16}
            className={loading ? "animate-spin" : ""}
          />
          Refresh
        </button>
      </div>

      {/* Statistics */}
      <div className="grid gap-4 sm:grid-cols-3">
        {stats.map((stat) => {
          const Icon = stat.icon;

          return (
            <div
              key={stat.label}
              className="rounded-2xl border border-indigo-100/70 bg-white p-5 shadow-sm sm:p-6"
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

                <div className={`shrink-0 rounded-xl p-3 ${stat.color}`}>
                  <Icon size={22} />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Filters */}
      <div className="rounded-2xl border border-indigo-100/70 bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-5 flex items-center gap-2">
          <Filter size={18} className="text-[#3730A3]" />
          <h2 className="text-base font-bold tracking-tight text-[#1F2937] sm:text-lg">
            Search & Filters
          </h2>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div className="relative">
            <Search
              size={16}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search diary..."
              className="w-full rounded-xl border border-indigo-100 bg-[#F8F7FF]/60 py-2.5 pl-10 pr-4 text-sm text-gray-800 outline-none transition placeholder:text-gray-400 focus:border-[#3730A3] focus:bg-white focus:ring-2 focus:ring-indigo-100"
            />
          </div>

          <select
            value={classFilter}
            onChange={(e) => {
              setClassFilter(e.target.value);
              setSectionFilter("ALL");
            }}
            className="w-full rounded-xl border border-indigo-100 bg-[#F8F7FF]/60 px-4 py-2.5 text-sm text-gray-800 outline-none transition focus:border-[#3730A3] focus:bg-white focus:ring-2 focus:ring-indigo-100"
          >
            <option value="ALL">All Classes</option>
            {classes.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>

          <select
            value={sectionFilter}
            onChange={(e) => setSectionFilter(e.target.value)}
            className="w-full rounded-xl border border-indigo-100 bg-[#F8F7FF]/60 px-4 py-2.5 text-sm text-gray-800 outline-none transition focus:border-[#3730A3] focus:bg-white focus:ring-2 focus:ring-indigo-100"
          >
            <option value="ALL">All Sections</option>
            {sections.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full rounded-xl border border-indigo-100 bg-[#F8F7FF]/60 px-4 py-2.5 text-sm text-gray-800 outline-none transition focus:border-[#3730A3] focus:bg-white focus:ring-2 focus:ring-indigo-100"
          >
            <option value="ALL">All Status</option>
            <option value="PUBLISHED">Published</option>
            <option value="DRAFT">Draft</option>
          </select>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-gray-500">
            Showing {filteredDiaries.length} of {diaries.length} diaries
          </p>

          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-100 bg-white px-3 py-2 text-xs font-semibold text-[#3730A3] transition hover:bg-indigo-50"
          >
            <X size={14} />
            Clear Filters
          </button>
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-700 sm:p-6">
          <AlertCircle size={19} className="shrink-0" />
          <span className="min-w-0 flex-1 break-words">{error}</span>
          <button
            onClick={fetchDiaries}
            className="ml-auto shrink-0 font-semibold underline underline-offset-2"
          >
            Retry
          </button>
        </div>
      )}

      {/* Diary List */}
      <div className="rounded-2xl border border-indigo-100/70 bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-5">
          <h2 className="text-base font-bold tracking-tight text-[#1F2937] sm:text-lg">
            All Diary Entries
          </h2>
        </div>

        {loading ? (
          <div className="flex min-h-[250px] flex-col items-center justify-center gap-3 rounded-2xl border border-indigo-50 bg-[#F8F7FF] text-sm text-gray-500">
            <Loader2 className="h-7 w-7 animate-spin text-[#3730A3]" />
            Loading diary entries...
          </div>
        ) : filteredDiaries.length === 0 ? (
          <div className="flex min-h-[250px] flex-col items-center justify-center rounded-2xl border border-dashed border-indigo-200 bg-white/70 px-5 py-10 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-indigo-100 text-[#3730A3]">
              <BookOpen size={22} />
            </div>
            <h3 className="mt-4 text-sm font-semibold text-[#1F2937]">
              No Diary Found
            </h3>
            <p className="mt-1 max-w-md text-sm leading-relaxed text-gray-500">
              No diary entries match your search or filters.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-indigo-100/70">
            <table className="w-full min-w-[950px] text-left text-sm">
              <thead className="bg-[#F8F7FF] text-xs uppercase tracking-wide text-gray-500">
                <tr>
                  <th className="px-4 py-3 font-semibold">Diary</th>
                  <th className="px-4 py-3 font-semibold">Class</th>
                  <th className="px-4 py-3 font-semibold">Subject</th>
                  <th className="px-4 py-3 font-semibold">Teacher</th>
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
                      <p className="font-semibold text-gray-800">
                        {item.title}
                      </p>
                      <p className="mt-1 text-xs text-gray-400">
                        {item.diaryId}
                      </p>
                    </td>

                    <td className="px-4 py-3 align-middle">
                      <p className="whitespace-nowrap text-sm font-medium text-gray-700">
                        {item.className}
                      </p>
                      <p className="whitespace-nowrap text-xs text-gray-400">
                        Section {item.sectionName}
                      </p>
                    </td>

                    <td className="px-4 py-3 align-middle text-gray-700">
                      {item.subjectName}
                    </td>

                    <td className="px-4 py-3 align-middle text-gray-700">
                      {item.teacherName || "N/A"}
                    </td>

                    <td className="whitespace-nowrap px-4 py-3 align-middle text-gray-600">
                      <span className="flex items-center gap-2">
                        <CalendarDays size={15} className="text-gray-400" />
                        {formatDate(item.date)}
                      </span>
                    </td>

                    <td className="px-4 py-3 align-middle">
                      <span
                        className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${
                          item.status === "PUBLISHED"
                            ? "bg-emerald-100 text-emerald-700"
                            : "bg-amber-100 text-amber-700"
                        }`}
                      >
                        {item.status}
                      </span>
                    </td>

                    <td className="px-4 py-3 align-middle">
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setSelectedDiary(item)}
                          title="View"
                          aria-label={`View ${item.title}`}
                          className="rounded-xl bg-indigo-50 p-2 text-[#3730A3] transition hover:bg-indigo-100"
                        >
                          <Eye size={16} />
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            setEditingDiary({
                              ...item,
                              date: item.date
                                ? new Date(item.date)
                                    .toISOString()
                                    .slice(0, 10)
                                : "",
                            })
                          }
                          title="Edit"
                          aria-label={`Edit ${item.title}`}
                          className="rounded-xl bg-amber-50 p-2 text-amber-700 transition hover:bg-amber-100"
                        >
                          <Pencil size={16} />
                        </button>

                        <button
                          type="button"
                          onClick={() => setDeletingDiary(item)}
                          title="Delete"
                          aria-label={`Delete ${item.title}`}
                          className="rounded-xl bg-red-50 p-2 text-red-600 transition hover:bg-red-100"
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

      {/* View Modal */}
      {selectedDiary && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
          onClick={() => setSelectedDiary(null)}
        >
          <div
            className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-5 shadow-xl sm:p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[#3730A3]">
                  {selectedDiary.diaryId}
                </p>
                <h2 className="mt-1 break-words text-xl font-bold tracking-tight text-[#1F2937]">
                  {selectedDiary.title}
                </h2>
              </div>

              <button
                type="button"
                onClick={() => setSelectedDiary(null)}
                aria-label="Close diary details"
                className="rounded-xl p-2 text-gray-500 transition hover:bg-indigo-50 hover:text-[#3730A3]"
              >
                <X size={20} />
              </button>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-3 rounded-xl border border-indigo-50 bg-[#F8F7FF] p-4 text-sm sm:grid-cols-2">
              <div>
                <p className="text-xs text-gray-500">Class</p>
                <p className="mt-1 break-words font-semibold text-gray-800">
                  {selectedDiary.className} - {selectedDiary.sectionName}
                </p>
              </div>

              <div>
                <p className="text-xs text-gray-500">Subject</p>
                <p className="mt-1 break-words font-semibold text-gray-800">
                  {selectedDiary.subjectName}
                </p>
              </div>

              <div>
                <p className="text-xs text-gray-500">Teacher</p>
                <p className="mt-1 break-words font-semibold text-gray-800">
                  {selectedDiary.teacherName}
                </p>
              </div>

              <div>
                <p className="text-xs text-gray-500">Date</p>
                <p className="mt-1 font-semibold text-gray-800">
                  {formatDate(selectedDiary.date)}
                </p>
              </div>
            </div>

            <div className="mt-5">
              <h3 className="mb-2 text-sm font-semibold text-gray-800">
                Lesson Description
              </h3>
              <p className="whitespace-pre-wrap break-words rounded-xl border border-indigo-50 bg-[#F8F7FF] p-4 text-sm leading-relaxed text-gray-600">
                {selectedDiary.description}
              </p>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
              <span className="inline-flex rounded-full bg-indigo-100 px-3 py-1 text-xs font-semibold text-[#3730A3]">
                {selectedDiary.status}
              </span>

              <button
                type="button"
                onClick={() => {
                  setEditingDiary({
                    ...selectedDiary,
                    date: selectedDiary.date
                      ? new Date(selectedDiary.date)
                          .toISOString()
                          .slice(0, 10)
                      : "",
                  });
                  setSelectedDiary(null);
                }}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#3730A3] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-800"
              >
                <Pencil size={15} />
                Edit Diary
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Modal */}
      {editingDiary && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <form
            onSubmit={handleUpdate}
            className="max-h-[90vh] w-full max-w-xl space-y-4 overflow-y-auto rounded-2xl bg-white p-5 shadow-xl sm:p-6"
          >
            <div className="flex items-center justify-between gap-4">
              <h2 className="text-xl font-bold tracking-tight text-[#1F2937]">
                Edit Diary
              </h2>

              <button
                type="button"
                onClick={() => setEditingDiary(null)}
                aria-label="Close edit diary"
                className="rounded-xl p-2 text-gray-500 transition hover:bg-indigo-50 hover:text-[#3730A3]"
              >
                <X size={20} />
              </button>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">
                Title
              </label>
              <input
                required
                value={editingDiary.title}
                onChange={(e) =>
                  setEditingDiary({
                    ...editingDiary,
                    title: e.target.value,
                  })
                }
                className="w-full rounded-xl border border-indigo-100 bg-[#F8F7FF]/60 px-4 py-2.5 text-sm text-gray-800 outline-none transition placeholder:text-gray-400 focus:border-[#3730A3] focus:bg-white focus:ring-2 focus:ring-indigo-100"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">
                Description
              </label>
              <textarea
                required
                rows={5}
                value={editingDiary.description}
                onChange={(e) =>
                  setEditingDiary({
                    ...editingDiary,
                    description: e.target.value,
                  })
                }
                className="w-full resize-y rounded-xl border border-indigo-100 bg-[#F8F7FF]/60 px-4 py-2.5 text-sm text-gray-800 outline-none transition placeholder:text-gray-400 focus:border-[#3730A3] focus:bg-white focus:ring-2 focus:ring-indigo-100"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  Date
                </label>
                <input
                  type="date"
                  required
                  value={editingDiary.date}
                  onChange={(e) =>
                    setEditingDiary({
                      ...editingDiary,
                      date: e.target.value,
                    })
                  }
                  className="w-full rounded-xl border border-indigo-100 bg-[#F8F7FF]/60 px-4 py-2.5 text-sm text-gray-800 outline-none transition focus:border-[#3730A3] focus:bg-white focus:ring-2 focus:ring-indigo-100"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  Status
                </label>
                <select
                  value={editingDiary.status}
                  onChange={(e) =>
                    setEditingDiary({
                      ...editingDiary,
                      status: e.target.value,
                    })
                  }
                  className="w-full rounded-xl border border-indigo-100 bg-[#F8F7FF]/60 px-4 py-2.5 text-sm text-gray-800 outline-none transition focus:border-[#3730A3] focus:bg-white focus:ring-2 focus:ring-indigo-100"
                >
                  <option value="DRAFT">Draft</option>
                  <option value="PUBLISHED">Published</option>
                </select>
              </div>
            </div>

            <div className="flex flex-col-reverse justify-end gap-3 pt-2 sm:flex-row">
              <button
                type="button"
                onClick={() => setEditingDiary(null)}
                disabled={saving}
                className="inline-flex items-center justify-center rounded-xl border border-indigo-100 bg-white px-4 py-2.5 text-sm font-semibold text-[#3730A3] transition hover:bg-indigo-50 disabled:cursor-not-allowed disabled:opacity-60"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#3730A3] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {saving && (
                  <Loader2 size={16} className="animate-spin" />
                )}
                Save Changes
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Delete Confirmation */}
      {deletingDiary && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl bg-white p-5 shadow-xl sm:p-6">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-600">
              <Trash2 size={23} />
            </div>

            <h2 className="mt-4 text-center text-lg font-bold tracking-tight text-[#1F2937]">
              Delete Diary?
            </h2>

            <p className="mt-2 break-words text-center text-sm leading-relaxed text-gray-500">
              Are you sure you want to delete{" "}
              <strong className="break-words text-gray-700">
                {deletingDiary.title}
              </strong>
              ? This action cannot be undone.
            </p>

            <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-center">
              <button
                type="button"
                onClick={() => setDeletingDiary(null)}
                disabled={deleting}
                className="inline-flex items-center justify-center rounded-xl border border-indigo-100 bg-white px-4 py-2.5 text-sm font-semibold text-[#3730A3] transition hover:bg-indigo-50 disabled:cursor-not-allowed disabled:opacity-60"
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
                  <Loader2 size={16} className="animate-spin" />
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
