
"use client";

import { useCallback, useEffect, useState } from "react";
import {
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

const API_URL = process.env.NEXT_PUBLIC_API_URL;

const initialForm = {
  title: "",
  description: "",
  classId: "",
  sectionId: "",
  subjectId: "",
  dueDate: "",
};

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
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">
          Homework Management
        </h1>
        <p className="mt-1 text-sm text-gray-500">
          Create and manage homework for your assigned classes.
        </p>
      </div>

      {/* Create / Edit Homework */}
      <section className="rounded-2xl border border-indigo-100 bg-white p-6 shadow-sm">
        <div className="mb-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-indigo-100 p-3 text-[#3730A3]">
              {editingId ? <Pencil size={22} /> : <Plus size={22} />}
            </div>

            <div>
              <h2 className="text-lg font-bold text-gray-900">
                {editingId ? "Edit Homework" : "Create Homework"}
              </h2>
              <p className="text-sm text-gray-500">
                Fill in the homework details below.
              </p>
            </div>
          </div>

          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="flex items-center gap-1 rounded-lg px-3 py-2 text-sm font-medium text-gray-500 hover:bg-gray-100"
            >
              <X size={16} />
              Cancel
            </button>
          )}
        </div>

        {loading && !teacher ? (
          <div className="flex justify-center py-8">
            <Loader2
              size={28}
              className="animate-spin text-[#3730A3]"
            />
          </div>
        ) : !teacher ? (
          <p className="rounded-xl bg-red-50 p-5 text-center text-sm text-red-600">
            Teacher profile could not be loaded. Please refresh the page.
          </p>
        ) : assignments.length === 0 ? (
          <div className="rounded-xl bg-amber-50 p-5 text-center">
            <p className="font-semibold text-amber-800">
              No Assigned Classes Found
            </p>
            <p className="mt-1 text-sm text-amber-700">
              Please contact the administrator to assign your classes,
              sections and subjects.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="mb-2 block text-sm font-semibold text-gray-700">
                Homework Title
              </label>

              <input
                type="text"
                name="title"
                value={form.title}
                onChange={handleChange}
                placeholder="e.g. Chapter 5 Exercise"
                required
                maxLength={150}
                className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-[#3730A3] focus:ring-2 focus:ring-indigo-100"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-gray-700">
                Description / Instructions
              </label>

              <textarea
                name="description"
                value={form.description}
                onChange={handleChange}
                placeholder="Write homework instructions..."
                rows={4}
                required
                maxLength={3000}
                className="w-full resize-none rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-[#3730A3] focus:ring-2 focus:ring-indigo-100"
              />
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-semibold text-gray-700">
                  Class & Section
                </label>

                <select
                  value={selectedAssignment}
                  onChange={(event) =>
                    handleAssignmentChange(event.target.value)
                  }
                  required
                  className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm outline-none focus:border-[#3730A3] focus:ring-2 focus:ring-indigo-100"
                >
                  <option value="">Select Class & Section</option>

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
                <label className="mb-2 block text-sm font-semibold text-gray-700">
                  Subject
                </label>

                <select
                  name="subjectId"
                  value={form.subjectId}
                  onChange={handleChange}
                  required
                  disabled={!selectedAssignmentData}
                  className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm outline-none focus:border-[#3730A3] focus:ring-2 focus:ring-indigo-100 disabled:bg-gray-50"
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
              <label className="mb-2 block text-sm font-semibold text-gray-700">
                Due Date
              </label>

              <input
                type="date"
                name="dueDate"
                value={form.dueDate}
                onChange={handleChange}
                min={getDateInputValue(new Date())}
                required
                className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-[#3730A3] focus:ring-2 focus:ring-indigo-100 sm:max-w-md"
              />
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={submitting}
                className="flex items-center gap-2 rounded-xl bg-[#3730A3] px-6 py-3 text-sm font-semibold text-white transition hover:bg-indigo-800 disabled:cursor-not-allowed disabled:opacity-60"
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
      <section className="rounded-2xl border border-indigo-100 bg-white p-6 shadow-sm">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-gray-900">
              My Homework
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              View, edit and delete your homework.
            </p>
          </div>

          <button
            type="button"
            onClick={fetchData}
            disabled={loading}
            className="flex items-center gap-2 rounded-lg border border-indigo-100 px-4 py-2 text-sm font-medium text-[#3730A3] hover:bg-indigo-50 disabled:opacity-50"
          >
            <RefreshCw
              size={16}
              className={loading ? "animate-spin" : ""}
            />
            Refresh
          </button>
        </div>

        {loading ? (
          <div className="flex justify-center py-12">
            <Loader2
              className="animate-spin text-[#3730A3]"
              size={28}
            />
          </div>
        ) : homework.length === 0 ? (
          <div className="py-12 text-center">
            <FileText
              size={38}
              className="mx-auto text-indigo-200"
            />
            <h3 className="mt-3 font-semibold text-gray-700">
              No Homework Yet
            </h3>
            <p className="mt-1 text-sm text-gray-500">
              Your created homework will appear here.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {homework.map((item) => (
              <div
                key={item.homeworkId}
                className="rounded-xl border border-gray-100 p-5 transition hover:border-indigo-100"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="font-bold text-gray-800">
                      {item.title}
                    </h3>
                    <p className="mt-1 text-xs text-gray-400">
                      Homework ID: {item.homeworkId}
                    </p>
                  </div>

                  <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-700">
                    {item.status}
                  </span>
                </div>

                <div className="mt-4 flex flex-wrap gap-4 text-sm text-gray-600">
                  <span className="flex items-center gap-2">
                    <BookOpen size={16} className="text-[#3730A3]" />
                    Class: {item.className || item.classId}
                  </span>

                  <span className="flex items-center gap-2">
                    <FileText size={16} className="text-[#3730A3]" />
                    Section: {item.sectionName || item.sectionId}
                  </span>

                  <span className="flex items-center gap-2">
                    <BookOpen size={16} className="text-[#3730A3]" />
                    Subject: {item.subjectName || item.subjectId}
                  </span>
                </div>

                <div className="mt-4 rounded-lg bg-[#F8F7FF] p-4">
                  <p className="text-xs font-semibold text-gray-500">
                    Instructions
                  </p>
                  <p className="mt-1 whitespace-pre-wrap text-sm text-gray-700">
                    {item.description}
                  </p>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-sm text-gray-500">
                    <CalendarDays
                      size={16}
                      className="text-[#3730A3]"
                    />
                    Due: {formatDate(item.dueDate)}
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleEdit(item)}
                      className="flex items-center gap-1 rounded-lg border border-indigo-100 px-3 py-2 text-sm font-medium text-[#3730A3] hover:bg-indigo-50"
                    >
                      <Pencil size={15} />
                      Edit
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDelete(item.homeworkId)}
                      className="flex items-center gap-1 rounded-lg border border-red-100 px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50"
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
