"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  BookOpen,
  CalendarDays,
  Clock,
  FileText,
  Loader2,
  Plus,
  RefreshCw,
  Pencil,
  Trash2,
  X,
  Save,
} from "lucide-react";
import { toast } from "sonner";

const API_URL =
  typeof window === "undefined" ? process.env.NEXT_PUBLIC_API_URL : "";

const initialForm = {
  title: "",
  description: "",
  classId: "",
  sectionId: "",
  subjectId: "",
  dueDate: "",
};

const inputClassName =
  "w-full rounded-xl border border-indigo-100 bg-[#F8F7FF]/60 px-4 py-2.5 text-sm text-gray-800 outline-none transition placeholder:text-gray-400 focus:border-[#3730A3] focus:bg-white focus:ring-2 focus:ring-indigo-100 disabled:cursor-not-allowed disabled:opacity-60";

const labelClassName = "mb-2 block text-sm font-medium text-gray-700";

const readResponse = async (response) => {
  const text = await response.text();

  let result;

  try {
    result = text ? JSON.parse(text) : {};
  } catch {
    throw new Error(
      `Server returned an invalid response (${response.status}). Check the API server and route configuration.`
    );
  }

  if (!response.ok) {
    throw new Error(
      result.message || `Request failed (${response.status}).`
    );
  }

  return result;
};

const formatDate = (date) => {
  if (!date) return "Not set";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) return "Invalid date";

  return parsedDate.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const getDateInputValue = (date) => {
  if (!date) return "";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) return "";

  return [
    parsedDate.getFullYear(),
    String(parsedDate.getMonth() + 1).padStart(2, "0"),
    String(parsedDate.getDate()).padStart(2, "0"),
  ].join("-");
};

export default function TeacherHomeworkPage() {
  const [teacher, setTeacher] = useState(null);
  const [homework, setHomework] = useState([]);
  const [assignmentOptions, setAssignmentOptions] = useState([]);
  const [form, setForm] = useState(initialForm);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [selectedAssignment, setSelectedAssignment] = useState("");

  const assignments = assignmentOptions;

  const selectedAssignmentData = assignments.find(
    (item) =>
      `${item.classId}|${item.sectionId}` === selectedAssignment
  );

  const availableSubjects =
    selectedAssignmentData?.subjects || [];

  const fetchData = useCallback(async () => {
    if (!API_URL) {
      toast.error("NEXT_PUBLIC_API_URL is not configured.");
      setLoading(false);
      return;
    }

    try {
      const [profileResponse, homeworkResponse] =
        await Promise.all([
          fetch(`${API_URL}/api/teachers/my-profile`, {
            credentials: "include",
            cache: "no-store",
          }),
          fetch(`${API_URL}/api/homework/my`, {
            credentials: "include",
            cache: "no-store",
          }),
        ]);

      const profileResult = await readResponse(profileResponse);
      const homeworkResult = await readResponse(homeworkResponse);

      setTeacher(profileResult.data);
      setHomework(homeworkResult.data || []);
      setAssignmentOptions(homeworkResult.assignments || []);
    } catch (error) {
      console.error("Teacher Homework Fetch Error:", error);
      toast.error(error.message || "Failed to load homework.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const resetForm = () => {
    setForm(initialForm);
    setSelectedAssignment("");
    setEditingId(null);
  };

  const handleAssignmentChange = (value) => {
    setSelectedAssignment(value);

    const assignment = assignments.find(
      (item) =>
        `${item.classId}|${item.sectionId}` === value
    );

    setForm((previous) => ({
      ...previous,
      classId: assignment?.classId || "",
      sectionId: assignment?.sectionId || "",
      subjectId: "",
    }));
  };

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!form.classId || !form.sectionId || !form.subjectId) {
      toast.error("Please select class, section and subject.");
      return;
    }

    if (!form.dueDate) {
      toast.error("Please select a due date.");
      return;
    }

    try {
      setSubmitting(true);

      const url = editingId
        ? `${API_URL}/api/homework/${editingId}`
        : `${API_URL}/api/homework`;

      const response = await fetch(url, {
        method: editingId ? "PATCH" : "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify(form),
      });

      await readResponse(response);

      toast.success(
        editingId
          ? "Homework updated successfully."
          : "Homework created successfully."
      );

      resetForm();
      await fetchData();
    } catch (error) {
      console.error("Save Homework Error:", error);
      toast.error(error.message || "Failed to save homework.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = (item) => {
    const assignment = assignments.find(
      (entry) =>
        entry.classId === item.classId &&
        entry.sectionId === item.sectionId &&
        entry.subjects?.some(
          (subject) => subject.subjectId === item.subjectId
        )
    );

    if (!assignment) {
      toast.error(
        "This homework assignment is no longer assigned to you."
      );
      return;
    }

    setSelectedAssignment(
      `${assignment.classId}|${assignment.sectionId}`
    );

    setForm({
      title: item.title || "",
      description: item.description || "",
      classId: item.classId || "",
      sectionId: item.sectionId || "",
      subjectId: item.subjectId || "",
      dueDate: getDateInputValue(item.dueDate),
    });

    setEditingId(item.homeworkId);

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  const handleDelete = async (homeworkId) => {
    if (!window.confirm("Are you sure you want to delete this homework?")) {
      return;
    }

    try {
      const response = await fetch(
        `${API_URL}/api/homework/${homeworkId}`,
        {
          method: "DELETE",
          credentials: "include",
        }
      );

      await readResponse(response);

      toast.success("Homework deleted successfully.");

      if (editingId === homeworkId) {
        resetForm();
      }

      await fetchData();
    } catch (error) {
      console.error("Delete Homework Error:", error);
      toast.error(error.message || "Failed to delete homework.");
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#1F2937] sm:text-3xl">
          Homework Management
        </h1>
        <p className="mt-1.5 text-sm leading-relaxed text-gray-500 sm:text-base">
          Create and manage homework for your assigned classes.
        </p>
      </div>

      {/* Create / Edit Homework */}
      <section className="rounded-2xl border border-indigo-100/70 bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="rounded-xl bg-indigo-100 p-3 text-[#3730A3]">
              {editingId ? <Pencil size={22} /> : <Plus size={22} />}
            </div>

            <div className="min-w-0">
              <h2 className="text-lg font-bold tracking-tight text-[#1F2937]">
                {editingId ? "Edit Homework" : "Create Homework"}
              </h2>
              <p className="mt-0.5 text-sm leading-relaxed text-gray-500">
                Fill in the homework details below.
              </p>
            </div>
          </div>

          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-indigo-100 bg-white px-4 py-2.5 text-sm font-semibold text-[#3730A3] transition hover:bg-indigo-50"
            >
              <X size={16} />
              Cancel
            </button>
          )}
        </div>

        {loading && !teacher ? (
          <div className="flex min-h-40 flex-col items-center justify-center gap-3 rounded-xl border border-indigo-50 bg-[#F8F7FF] px-4 py-8">
            <Loader2 className="h-7 w-7 animate-spin text-[#3730A3]" />
            <p className="text-sm text-gray-500">Loading your profile...</p>
          </div>
        ) : !teacher ? (
          <div className="flex flex-col items-center rounded-2xl border border-red-200 bg-red-50 p-5 text-center sm:p-6">
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-red-100 text-red-600">
              <AlertCircle size={22} />
            </div>
            <p className="mt-3 text-sm text-red-700">
              Teacher profile could not be loaded. Please refresh the page.
            </p>
          </div>
        ) : assignments.length === 0 ? (
          <div className="flex flex-col items-center rounded-2xl border border-dashed border-indigo-200 bg-white/70 px-5 py-10 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-amber-100 text-amber-600">
              <BookOpen size={22} />
            </div>
            <p className="mt-4 text-sm font-semibold text-gray-800">
              No Assigned Classes Found
            </p>
            <p className="mt-1 max-w-md text-sm leading-relaxed text-gray-500">
              Please contact the administrator to assign your classes,
              sections and subjects.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label htmlFor="homework-title" className={labelClassName}>
                Homework Title
              </label>

              <input
                id="homework-title"
                type="text"
                name="title"
                value={form.title}
                onChange={handleChange}
                placeholder="e.g. Chapter 5 Exercise"
                required
                maxLength={150}
                className={inputClassName}
              />
            </div>

            <div>
              <label htmlFor="homework-description" className={labelClassName}>
                Description / Instructions
              </label>

              <textarea
                id="homework-description"
                name="description"
                value={form.description}
                onChange={handleChange}
                placeholder="Write homework instructions..."
                rows={4}
                required
                maxLength={3000}
                className={`${inputClassName} resize-none`}
              />
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="homework-assignment"
                  className={labelClassName}
                >
                  Class &amp; Section
                </label>

                <select
                  id="homework-assignment"
                  value={selectedAssignment}
                  onChange={(event) =>
                    handleAssignmentChange(event.target.value)
                  }
                  required
                  className={inputClassName}
                >
                  <option value="">Select Class &amp; Section</option>

                  {assignments.map((assignment) => (
                    <option
                      key={`${assignment.classId}-${assignment.sectionId}`}
                      value={`${assignment.classId}|${assignment.sectionId}`}
                    >
                      {assignment.className} / {assignment.sectionName}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="homework-subject" className={labelClassName}>
                  Subject
                </label>

                <select
                  id="homework-subject"
                  name="subjectId"
                  value={form.subjectId}
                  onChange={handleChange}
                  required
                  disabled={!selectedAssignmentData}
                  className={inputClassName}
                >
                  <option value="">Select Subject</option>

                  {availableSubjects.map((subject) => (
                    <option
                      key={subject.subjectId}
                      value={subject.subjectId}
                    >
                      {subject.subjectName}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="homework-due-date" className={labelClassName}>
                Due Date
              </label>

              <input
                id="homework-due-date"
                type="date"
                name="dueDate"
                value={form.dueDate}
                onChange={handleChange}
                min={getDateInputValue(new Date())}
                required
                className={`${inputClassName} sm:max-w-md`}
              />
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#3730A3] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-800 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
              >
                {submitting ? (
                  <Loader2 size={18} className="animate-spin" />
                ) : editingId ? (
                  <Save size={18} />
                ) : (
                  <Plus size={18} />
                )}

                {submitting
                  ? "Saving..."
                  : editingId
                    ? "Update Homework"
                    : "Create Homework"}
              </button>
            </div>
          </form>
        )}
      </section>

      {/* My Homework */}
      <section className="rounded-2xl border border-indigo-100/70 bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-start sm:justify-between">
          <div className="min-w-0">
            <h2 className="text-lg font-bold tracking-tight text-[#1F2937]">
              My Homework
            </h2>
            <p className="mt-0.5 text-sm leading-relaxed text-gray-500">
              View, edit and delete your homework.
            </p>
          </div>

          <button
            type="button"
            onClick={fetchData}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-indigo-100 bg-white px-4 py-2.5 text-sm font-semibold text-[#3730A3] shadow-sm transition hover:bg-indigo-50 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <RefreshCw
              size={16}
              className={loading ? "animate-spin" : ""}
            />
            Refresh
          </button>
        </div>

        {loading ? (
          <div className="flex min-h-40 flex-col items-center justify-center gap-3 rounded-xl border border-indigo-50 bg-[#F8F7FF] px-4 py-8">
            <Loader2 className="h-7 w-7 animate-spin text-[#3730A3]" />
            <p className="text-sm text-gray-500">Loading homework...</p>
          </div>
        ) : homework.length === 0 ? (
          <div className="flex flex-col items-center rounded-2xl border border-dashed border-indigo-200 bg-white/70 px-5 py-10 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-indigo-100 text-[#3730A3]">
              <FileText size={22} />
            </div>
            <h3 className="mt-4 text-sm font-semibold text-gray-800">
              No Homework Yet
            </h3>
            <p className="mt-1 max-w-xs text-sm leading-relaxed text-gray-500">
              Your created homework will appear here.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {homework.map((item) => (
              <div
                key={item.homeworkId}
                className="rounded-xl border border-indigo-50 bg-[#F8F7FF] p-4 transition hover:border-indigo-100 sm:p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="break-words font-bold text-[#1F2937]">
                      {item.title}
                    </h3>
                    <p className="mt-1 break-all text-xs text-gray-400">
                      Homework ID: {item.homeworkId}
                    </p>
                  </div>

                  <span className="shrink-0 rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                    {item.status}
                  </span>
                </div>

                <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-sm text-gray-600">
                  <span className="flex items-center gap-2">
                    <BookOpen size={16} className="shrink-0 text-[#3730A3]" />
                    Class: {item.className || item.classId}
                  </span>

                  <span className="flex items-center gap-2">
                    <FileText size={16} className="shrink-0 text-[#3730A3]" />
                    Section: {item.sectionName || item.sectionId}
                  </span>

                  <span className="flex items-center gap-2">
                    <BookOpen size={16} className="shrink-0 text-[#3730A3]" />
                    Subject: {item.subjectName || item.subjectId}
                  </span>
                </div>

                <div className="mt-4 rounded-xl border border-indigo-100/70 bg-white p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                    Instructions
                  </p>
                  <p className="mt-1 whitespace-pre-wrap break-words text-sm leading-relaxed text-gray-700">
                    {item.description}
                  </p>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-sm text-gray-500">
                    <CalendarDays
                      size={16}
                      className="shrink-0 text-[#3730A3]"
                    />
                    Due: {formatDate(item.dueDate)}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleEdit(item)}
                      className="inline-flex items-center gap-2 rounded-xl border border-indigo-100 bg-white px-4 py-2 text-sm font-semibold text-[#3730A3] transition hover:bg-indigo-50"
                    >
                      <Pencil size={15} />
                      Edit
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDelete(item.homeworkId)}
                      className="inline-flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-2 text-sm font-semibold text-red-700 transition hover:bg-red-100"
                    >
                      <Trash2 size={15} />
                      Delete
                    </button>
                  </div>
                </div>

                <p className="mt-3 flex items-center gap-1 text-xs text-gray-400">
                  <Clock size={13} />
                  Created: {formatDate(item.createdAt)}
                </p>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
