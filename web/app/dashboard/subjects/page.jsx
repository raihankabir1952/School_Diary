"use client";

import { useEffect, useState } from "react";
import {
    AlertCircle,
    Ban,
    BookOpen,
    CircleCheck,
    Hash,
    Link2,
    Loader2,
    Pencil,
    RotateCcw,
    Save,
    X,
} from "lucide-react";
import { toast } from "sonner";
import { Badge, SectionCard } from "@/components/dashboard/widgets";

const API_URL =
  typeof window === "undefined" ? process.env.NEXT_PUBLIC_API_URL : "";
  
const inputClassName =
    "w-full rounded-xl border border-indigo-100 bg-[#F8F7FF]/60 px-4 py-2.5 text-sm text-gray-800 outline-none transition placeholder:text-gray-400 focus:border-[#3730A3] focus:bg-white focus:ring-2 focus:ring-indigo-100 disabled:cursor-not-allowed disabled:opacity-60";

const primaryButtonClassName =
    "inline-flex items-center justify-center gap-2 rounded-xl bg-[#3730A3] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-800 disabled:cursor-not-allowed disabled:opacity-60";

const secondaryButtonClassName =
    "inline-flex items-center justify-center gap-2 rounded-xl border border-indigo-100 bg-white px-4 py-2.5 text-sm font-semibold text-[#3730A3] transition hover:bg-indigo-50 disabled:cursor-not-allowed disabled:opacity-60";

// Status Badge Colors
const statusStyles = {
    ACTIVE: "bg-emerald-100 text-emerald-700",
    INACTIVE: "bg-red-100 text-red-700",
};

const initialForm = { name: "", code: "" };

export default function SubjectsPage() {
    const [subjects, setSubjects] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const [form, setForm] = useState(initialForm);
    const [editingSubjectId, setEditingSubjectId] = useState(null);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [statusActionId, setStatusActionId] = useState(null);

    // Class assignment state
    const [assignSubject, setAssignSubject] = useState(null);
    const [classes, setClasses] = useState([]);
    const [assignments, setAssignments] = useState({}); // classId -> assignment record
    const [selectedClassIds, setSelectedClassIds] = useState([]);
    const [loadingAssignments, setLoadingAssignments] = useState(false);
    const [isSavingAssignments, setIsSavingAssignments] = useState(false);

    const [reloadKey, setReloadKey] = useState(0);
    const reloadSubjects = () => setReloadKey((k) => k + 1);

    // Fetch subjects (including inactive, for management)
    useEffect(() => {
        let cancelled = false;

        const fetchSubjects = async () => {
            try {
                setLoading(true);
                setError(null);

                const response = await fetch(`${API_URL}/api/academics/subjects?includeInactive=true`, {
                    credentials: "include",
                });

                const result = await response.json();

                if (!response.ok) {
                    throw new Error(result.message || "Failed to fetch subjects.");
                }

                if (!cancelled) setSubjects(result.data || []);
            } catch (err) {
                if (cancelled) return;
                setError(err.message);
                toast.error(err.message);
            } finally {
                if (!cancelled) setLoading(false);
            }
        };

        fetchSubjects();

        return () => {
            cancelled = true;
        };
    }, [reloadKey]);

    const handleChange = (field) => (e) => {
        setForm((prev) => ({ ...prev, [field]: e.target.value }));
    };

    const resetForm = () => {
        setForm(initialForm);
        setEditingSubjectId(null);
    };

    // Create / Update Subject
    const handleSubmit = async (e) => {
        e.preventDefault();

        try {
            setIsSubmitting(true);

            const isEditing = Boolean(editingSubjectId);
            const response = await fetch(
                isEditing
                    ? `${API_URL}/api/academics/subjects/${editingSubjectId}`
                    : `${API_URL}/api/academics/subjects`,
                {
                    method: isEditing ? "PATCH" : "POST",
                    credentials: "include",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        name: form.name.trim(),
                        code: form.code.trim() || null,
                    }),
                }
            );

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.message || "Failed to save subject.");
            }

            toast.success(isEditing ? "Subject updated successfully." : "Subject created successfully.");
            resetForm();
            reloadSubjects();
        } catch (err) {
            toast.error(err.message);
        } finally {
            setIsSubmitting(false);
        }
    };

    // Start Editing A Subject
    const handleEdit = (subject) => {
        setEditingSubjectId(subject.subjectId);
        setForm({ name: subject.name || "", code: subject.code || "" });
    };

    // Activate / Deactivate Subject
    const handleToggleStatus = async (subject) => {
        const nextStatus = subject.status === "ACTIVE" ? "INACTIVE" : "ACTIVE";

        try {
            setStatusActionId(subject.subjectId);

            const response = await fetch(
                `${API_URL}/api/academics/subjects/${subject.subjectId}/status`,
                {
                    method: "PATCH",
                    credentials: "include",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ status: nextStatus }),
                }
            );

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.message || "Failed to update subject status.");
            }

            toast.success(
                nextStatus === "ACTIVE"
                    ? "Subject activated successfully."
                    : "Subject deactivated successfully."
            );
            reloadSubjects();
        } catch (err) {
            toast.error(err.message);
        } finally {
            setStatusActionId(null);
        }
    };

    // Load class assignment state for a subject
    const handleManageAssignments = async (subject) => {
        try {
            setLoadingAssignments(true);
            setAssignSubject(subject);

            const classesResponse = await fetch(`${API_URL}/api/academics/classes?includeInactive=true`, {
                credentials: "include",
            });
            const classesResult = await classesResponse.json();

            if (!classesResponse.ok) {
                throw new Error(classesResult.message || "Failed to fetch classes.");
            }

            const classList = classesResult.data || [];
            setClasses(classList);

            // Resolve this subject's (unscoped) assignment in each class
            const assignmentEntries = await Promise.all(
                classList.map(async (cls) => {
                    const res = await fetch(
                        `${API_URL}/api/academics/classes/${cls.classId}/subjects`,
                        { credentials: "include" }
                    );
                    const data = await res.json();

                    if (!res.ok) return [cls.classId, null];

                    const match = (data.data?.assignments || []).find(
                        (a) => a.subjectId === subject.subjectId && !a.academicYearId
                    );

                    return [cls.classId, match || null];
                })
            );

            const assignmentMap = Object.fromEntries(assignmentEntries);
            setAssignments(assignmentMap);
            setSelectedClassIds(
                Object.entries(assignmentMap)
                    .filter(([, assignment]) => assignment?.status === "ACTIVE")
                    .map(([classId]) => classId)
            );
        } catch (err) {
            toast.error(err.message);
        } finally {
            setLoadingAssignments(false);
        }
    };

    const toggleClassSelection = (classId) => {
        setSelectedClassIds((prev) =>
            prev.includes(classId)
                ? prev.filter((id) => id !== classId)
                : [...prev, classId]
        );
    };

    // Save class assignments (add new, deactivate removed)
    const handleSaveAssignments = async () => {
        if (!assignSubject) return;

        try {
            setIsSavingAssignments(true);

            for (const cls of classes) {
                const assignment = assignments[cls.classId];
                const shouldBeActive = selectedClassIds.includes(cls.classId);

                if (shouldBeActive && !assignment) {
                    const response = await fetch(
                        `${API_URL}/api/academics/classes/${cls.classId}/subjects`,
                        {
                            method: "POST",
                            credentials: "include",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ subjectId: assignSubject.subjectId }),
                        }
                    );
                    const result = await response.json();
                    if (!response.ok) throw new Error(result.message || "Failed to assign subject to class.");
                } else if (shouldBeActive && assignment.status !== "ACTIVE") {
                    const response = await fetch(
                        `${API_URL}/api/academics/class-subjects/${assignment.classSubjectId}/status`,
                        {
                            method: "PATCH",
                            credentials: "include",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ status: "ACTIVE" }),
                        }
                    );
                    const result = await response.json();
                    if (!response.ok) throw new Error(result.message || "Failed to update class assignment.");
                } else if (!shouldBeActive && assignment?.status === "ACTIVE") {
                    const response = await fetch(
                        `${API_URL}/api/academics/class-subjects/${assignment.classSubjectId}/status`,
                        {
                            method: "PATCH",
                            credentials: "include",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ status: "INACTIVE" }),
                        }
                    );
                    const result = await response.json();
                    if (!response.ok) throw new Error(result.message || "Failed to remove class assignment.");
                }
            }

            toast.success("Class assignments saved successfully.");
            setAssignSubject(null);
            setAssignments({});
            setSelectedClassIds([]);
            reloadSubjects();
        } catch (err) {
            toast.error(err.message);
        } finally {
            setIsSavingAssignments(false);
        }
    };

    return (
        <div className="space-y-6">
            {/* Page Header */}
            <div>
                <h2 className="text-2xl font-bold tracking-tight text-[#1F2937] sm:text-3xl">Subjects</h2>
                <p className="mt-1.5 text-sm leading-relaxed text-gray-500 sm:text-base">
                    Manage subjects and assign them to classes.
                </p>
            </div>

            {/* Create / Edit Form */}
            <SectionCard
                title={editingSubjectId ? "Edit Subject" : "Create Subject"}
                subtitle="Subject names must be unique."
            >
                <form onSubmit={handleSubmit} className="grid gap-5 md:grid-cols-3">
                    <div>
                        <label className="mb-2 flex items-center gap-2 text-sm font-medium text-gray-700">
                            <BookOpen className="h-4 w-4 text-[#3730A3]" />
                            Subject Name <span className="text-red-600">*</span>
                        </label>
                        <input
                            type="text"
                            value={form.name}
                            onChange={handleChange("name")}
                            placeholder="Example: Mathematics"
                            required
                            className={inputClassName}
                        />
                    </div>

                    <div>
                        <label className="mb-2 flex items-center gap-2 text-sm font-medium text-gray-700">
                            <Hash className="h-4 w-4 text-[#3730A3]" />
                            Code
                        </label>
                        <input
                            type="text"
                            value={form.code}
                            onChange={handleChange("code")}
                            placeholder="Example: MATH (optional)"
                            className={inputClassName}
                        />
                    </div>

                    <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
                        <button
                            type="submit"
                            disabled={isSubmitting}
                            className={`${primaryButtonClassName} w-full sm:w-auto`}
                        >
                            {isSubmitting ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                            ) : editingSubjectId ? (
                                <Save className="h-4 w-4" />
                            ) : (
                                <BookOpen className="h-4 w-4" />
                            )}
                            {editingSubjectId ? "Save Changes" : "Create Subject"}
                        </button>

                        {editingSubjectId && (
                            <button
                                type="button"
                                onClick={resetForm}
                                className={`${secondaryButtonClassName} w-full sm:w-auto`}
                            >
                                <X className="h-4 w-4" />
                                Cancel Edit
                            </button>
                        )}
                    </div>
                </form>
            </SectionCard>

            {/* Subjects Table */}
            <SectionCard
                title="Subjects"
                subtitle={
                    loading
                        ? "Loading subjects..."
                        : `${subjects.length} subject${subjects.length === 1 ? "" : "s"}`
                }
            >
                {loading ? (
                    <div className="flex flex-col items-center justify-center gap-3 py-12 text-sm text-gray-500">
                        <Loader2 className="h-6 w-6 animate-spin text-[#3730A3]" />
                        <span>Loading subjects...</span>
                    </div>
                ) : error ? (
                    <div className="flex flex-col items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-700 sm:flex-row sm:items-center sm:p-6">
                        <AlertCircle className="h-5 w-5 shrink-0" />
                        <p className="break-words">{error}</p>
                    </div>
                ) : subjects.length === 0 ? (
                    <div className="flex flex-col items-center rounded-2xl border border-dashed border-indigo-200 bg-white/70 px-5 py-10 text-center">
                        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-indigo-100 text-[#3730A3]">
                            <BookOpen size={22} />
                        </div>
                        <h4 className="mt-4 text-sm font-semibold text-[#1F2937]">No subjects yet</h4>
                        <p className="mt-1 max-w-md text-sm leading-relaxed text-gray-500">
                            Create the first subject above to get started.
                        </p>
                    </div>
                ) : (
                    <div className="overflow-x-auto rounded-xl border border-indigo-100/70">
                        <table className="w-full min-w-[760px] text-left text-sm">
                            <thead className="bg-[#F8F7FF] text-xs uppercase tracking-wide text-gray-500">
                                <tr>
                                    <th className="px-4 py-3 font-semibold">Subject</th>
                                    <th className="px-4 py-3 font-semibold">Subject ID</th>
                                    <th className="px-4 py-3 font-semibold">Code</th>
                                    <th className="px-4 py-3 font-semibold">Status</th>
                                    <th className="px-4 py-3 font-semibold">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-indigo-50">
                                {subjects.map((subject) => (
                                    <tr key={subject.subjectId} className="transition hover:bg-indigo-50/30">
                                        <td className="whitespace-nowrap px-4 py-3 align-middle font-semibold text-gray-800">
                                            {subject.name}
                                        </td>
                                        <td className="whitespace-nowrap px-4 py-3 align-middle text-gray-600">
                                            {subject.subjectId}
                                        </td>
                                        <td className="whitespace-nowrap px-4 py-3 align-middle text-gray-600">
                                            {subject.code || "—"}
                                        </td>
                                        <td className="whitespace-nowrap px-4 py-3 align-middle">
                                            <Badge className={statusStyles[subject.status] || "bg-gray-100 text-gray-600"}>
                                                {subject.status || "Not provided"}
                                            </Badge>
                                        </td>
                                        <td className="whitespace-nowrap px-4 py-3 align-middle">
                                            <div className="flex items-center gap-1">
                                                <button
                                                    type="button"
                                                    onClick={() => handleManageAssignments(subject)}
                                                    className="rounded-lg px-3 py-1.5 text-xs font-semibold text-[#3730A3] transition hover:bg-indigo-50"
                                                >
                                                    Assign to Classes
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => handleEdit(subject)}
                                                    aria-label={`Edit ${subject.name}`}
                                                    title="Edit"
                                                    className="rounded-lg p-2 text-[#3730A3] transition hover:bg-indigo-50"
                                                >
                                                    <Pencil size={18} />
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => handleToggleStatus(subject)}
                                                    disabled={statusActionId === subject.subjectId}
                                                    aria-label={`${subject.status === "ACTIVE" ? "Deactivate" : "Activate"} ${subject.name}`}
                                                    title={subject.status === "ACTIVE" ? "Deactivate" : "Activate"}
                                                    className={`rounded-lg p-2 transition disabled:cursor-not-allowed disabled:opacity-40 ${
                                                        subject.status === "ACTIVE"
                                                            ? "text-red-600 hover:bg-red-50"
                                                            : "text-emerald-600 hover:bg-emerald-50"
                                                    }`}
                                                >
                                                    {statusActionId === subject.subjectId ? (
                                                        <Loader2 size={18} className="animate-spin" />
                                                    ) : subject.status === "ACTIVE" ? (
                                                        <Ban size={18} />
                                                    ) : (
                                                        <CircleCheck size={18} />
                                                    )}
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}

                <div className="mt-4 flex justify-end">
                    <button
                        type="button"
                        onClick={reloadSubjects}
                        className={`${secondaryButtonClassName} w-full sm:w-auto`}
                    >
                        <RotateCcw className="h-4 w-4" />
                        Refresh
                    </button>
                </div>
            </SectionCard>

            {/* Class Assignment Panel */}
            {assignSubject && (
                <SectionCard
                    title={`Assign "${assignSubject.name}" to Classes`}
                    subtitle="Tick the classes this subject belongs to."
                >
                    {loadingAssignments ? (
                        <div className="flex flex-col items-center justify-center gap-3 py-10 text-sm text-gray-500">
                            <Loader2 className="h-5 w-5 animate-spin text-[#3730A3]" />
                            <span>Loading classes...</span>
                        </div>
                    ) : classes.length === 0 ? (
                        <div className="rounded-2xl border border-dashed border-indigo-200 bg-white/70 px-5 py-8 text-center text-sm leading-relaxed text-gray-500">
                            No classes exist yet. Create a class on the Classes &amp; Sections
                            page first.
                        </div>
                    ) : (
                        <>
                            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                                {classes.map((cls) => {
                                    const isChecked = selectedClassIds.includes(cls.classId);
                                    const isInactiveClass = cls.status !== "ACTIVE";

                                    return (
                                        <label
                                            key={cls.classId}
                                            className={`flex cursor-pointer items-center gap-3 rounded-xl border p-4 transition ${
                                                isChecked
                                                    ? "border-[#3730A3] bg-indigo-50"
                                                    : "border-indigo-50 bg-[#F8F7FF] hover:border-indigo-200"
                                            } ${isInactiveClass ? "opacity-60" : ""}`}
                                        >
                                            <input
                                                type="checkbox"
                                                checked={isChecked}
                                                onChange={() => toggleClassSelection(cls.classId)}
                                                className="h-4 w-4 shrink-0 accent-[#3730A3]"
                                            />
                                            <span className="min-w-0">
                                                <span className="block truncate text-sm font-semibold text-gray-800">
                                                    {cls.name}
                                                </span>
                                                <span className="block text-xs text-gray-500">
                                                    {cls.classId}
                                                    {isInactiveClass ? " · INACTIVE" : ""}
                                                </span>
                                            </span>
                                        </label>
                                    );
                                })}
                            </div>

                            <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                                <button
                                    type="button"
                                    onClick={() => {
                                        setAssignSubject(null);
                                        setAssignments({});
                                        setSelectedClassIds([]);
                                    }}
                                    className={`${secondaryButtonClassName} w-full sm:w-auto`}
                                >
                                    <X className="h-4 w-4" />
                                    Cancel
                                </button>
                                <button
                                    type="button"
                                    onClick={handleSaveAssignments}
                                    disabled={isSavingAssignments}
                                    className={`${primaryButtonClassName} w-full sm:w-auto`}
                                >
                                    {isSavingAssignments ? (
                                        <Loader2 className="h-4 w-4 animate-spin" />
                                    ) : (
                                        <Link2 className="h-4 w-4" />
                                    )}
                                    {isSavingAssignments ? "Saving..." : "Save Assignments"}
                                </button>
                            </div>
                        </>
                    )}
                </SectionCard>
            )}
        </div>
    );
}
