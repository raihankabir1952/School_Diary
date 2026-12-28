"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
    AlertCircle,
    ArrowLeft,
    Award,
    CalendarDays,
    CheckCircle2,
    ClipboardList,
    Loader2,
    Save,
    Settings2,
} from "lucide-react";
import { toast } from "sonner";
import { Badge, SectionCard } from "@/components/dashboard/widgets";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

const inputClass =
    "w-full rounded-xl border border-indigo-100 bg-[#F8F7FF]/60 px-4 py-2.5 text-sm text-gray-800 outline-none transition placeholder:text-gray-400 focus:border-[#3730A3] focus:bg-white focus:ring-2 focus:ring-indigo-100 disabled:cursor-not-allowed disabled:opacity-60";

const labelClass = "mb-2 block text-sm font-medium text-gray-700";

const primaryButtonClassName =
    "inline-flex items-center justify-center gap-2 rounded-xl bg-[#3730A3] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-800 disabled:cursor-not-allowed disabled:opacity-60";

const secondaryButtonClassName =
    "inline-flex items-center justify-center gap-2 rounded-xl border border-indigo-100 bg-white px-4 py-2.5 text-sm font-semibold text-[#3730A3] transition hover:bg-indigo-50 disabled:cursor-not-allowed disabled:opacity-60";

const examStatusStyles = {
    DRAFT: "bg-gray-100 text-gray-600",
    ACTIVE: "bg-emerald-100 text-emerald-700",
    COMPLETED: "bg-indigo-100 text-[#3730A3]",
    ARCHIVED: "bg-red-100 text-red-700",
};

const resultStatusStyles = {
    PENDING: "bg-gray-100 text-gray-600",
    SUBMITTED: "bg-sky-100 text-sky-700",
    UNDER_REVIEW: "bg-amber-100 text-amber-700",
    FINALIZED: "bg-indigo-100 text-[#3730A3]",
    PUBLISHED: "bg-emerald-100 text-emerald-700",
    REOPENED: "bg-red-100 text-red-700",
};

export default function ExamDetailsClient() {
    const params = useParams();
    const examId = params?.examId;

    const [exam, setExam] = useState(null);
    const [configurations, setConfigurations] = useState([]);
    const [overview, setOverview] = useState(null);

    const [form, setForm] = useState({
        name: "",
        startDate: "",
        endDate: "",
        description: "",
        status: "DRAFT",
    });

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [savingDetails, setSavingDetails] = useState(false);

    // Marks configuration state
    const [activeComboKey, setActiveComboKey] = useState(null);
    const [classSubjects, setClassSubjects] = useState([]);
    const [configRows, setConfigRows] = useState({});
    const [configLoading, setConfigLoading] = useState(false);
    const [savingConfig, setSavingConfig] = useState(false);

    const comboKey = (item) => `${item.classId}_${item.sectionId}`;

    const [reloadKey, setReloadKey] = useState(0);

    useEffect(() => {
        if (!examId) return;

        let cancelled = false;

        // Loader lives inside the effect so no state is set synchronously
        // during the effect body (react-hooks/set-state-in-effect).
        const load = async () => {
            try {
                setLoading(true);
                setError(null);

                const [detailResponse, overviewResponse] = await Promise.all([
                    fetch(`${API_URL}/api/exams/${examId}`, {
                        credentials: "include",
                    }),
                    fetch(`${API_URL}/api/exams/marks-overview/${examId}`, {
                        credentials: "include",
                    }),
                ]);

                const detail = await detailResponse.json();

                if (!detailResponse.ok || !detail.success) {
                    throw new Error(detail.message || "Failed to fetch exam.");
                }

                if (cancelled) return;

                setExam(detail.data.exam);
                setConfigurations(detail.data.configurations || []);
                setForm({
                    name: detail.data.exam.name || "",
                    startDate: detail.data.exam.startDate || "",
                    endDate: detail.data.exam.endDate || "",
                    description: detail.data.exam.description || "",
                    status: detail.data.exam.status || "DRAFT",
                });

                if (overviewResponse.ok) {
                    const overviewResult = await overviewResponse.json();

                    if (overviewResult.success) {
                        setOverview(overviewResult.data);
                    }
                }
            } catch (err) {
                if (!cancelled) setError(err.message);
            } finally {
                if (!cancelled) setLoading(false);
            }
        };

        load();
        return () => {
            cancelled = true;
        };
    }, [examId, reloadKey]);

    // Load configuration rows whenever the active combination changes.
    useEffect(() => {
        if (!exam || !activeComboKey) return;

        const combination = exam.classSections.find(
            (item) => comboKey(item) === activeComboKey
        );

        if (!combination) return;

        let cancelled = false;

        const loadSubjects = async () => {
            try {
                setConfigLoading(true);

                const response = await fetch(
                    `${API_URL}/api/academics/classes/${combination.classId}/subjects`,
                    { credentials: "include" }
                );
                const result = await response.json();

                if (!response.ok || !result.success) {
                    throw new Error(
                        result.message || "Failed to fetch class subjects."
                    );
                }

                if (cancelled) return;

                const assignments = (result.data.assignments || []).filter(
                    (item) =>
                        item.status !== "INACTIVE" &&
                        item.subjectStatus !== "INACTIVE"
                );

                setClassSubjects(assignments);

                const existing = configurations.filter(
                    (config) =>
                        config.classId === combination.classId &&
                        config.sectionId === combination.sectionId
                );
                const existingBySubject = new Map(
                    existing.map((config) => [config.subjectId, config])
                );

                const rows = {};
                for (const assignment of assignments) {
                    const saved = existingBySubject.get(assignment.subjectId);
                    rows[assignment.subjectId] = {
                        subjectId: assignment.subjectId,
                        subjectName: assignment.subjectName || "",
                        fullMarks: saved ? String(saved.fullMarks) : "100",
                        passMarks: saved ? String(saved.passMarks) : "33",
                    };
                }

                setConfigRows(rows);
            } catch (err) {
                if (!cancelled) toast.error(err.message);
            } finally {
                if (!cancelled) setConfigLoading(false);
            }
        };

        loadSubjects();
        return () => {
            cancelled = true;
        };
    }, [exam, activeComboKey, configurations]);

    const handleChange = (event) => {
        const { name, value } = event.target;
        setForm((prev) => ({ ...prev, [name]: value }));
    };

    const handleSaveDetails = async (event) => {
        event.preventDefault();
        setSavingDetails(true);

        try {
            const response = await fetch(`${API_URL}/api/exams/${examId}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                credentials: "include",
                body: JSON.stringify({
                    name: form.name,
                    startDate: form.startDate,
                    endDate: form.endDate,
                    description: form.description,
                    status: form.status,
                }),
            });

            const result = await response.json();

            if (!response.ok || !result.success) {
                throw new Error(result.message || "Failed to update exam.");
            }

            toast.success("Exam updated successfully.");
            setReloadKey((key) => key + 1);
        } catch (err) {
            toast.error(err.message);
        } finally {
            setSavingDetails(false);
        }
    };

    const handleConfigChange = (subjectId, field, value) => {
        setConfigRows((prev) => ({
            ...prev,
            [subjectId]: { ...prev[subjectId], [field]: value },
        }));
    };

    const handleSaveConfiguration = async () => {
        if (!activeComboKey || !exam) return;

        const combination = exam.classSections.find(
            (item) => comboKey(item) === activeComboKey
        );

        if (!combination) return;

        const subjects = Object.values(configRows).map((row) => ({
            subjectId: row.subjectId,
            fullMarks: Number(row.fullMarks),
            passMarks: Number(row.passMarks),
        }));

        for (const row of Object.values(configRows)) {
            const full = Number(row.fullMarks);
            const pass = Number(row.passMarks);

            if (!Number.isFinite(full) || full <= 0) {
                toast.error(
                    `Full marks for ${row.subjectName} must be greater than 0.`
                );
                return;
            }

            if (!Number.isFinite(pass) || pass <= 0) {
                toast.error(
                    `Pass marks for ${row.subjectName} must be greater than 0.`
                );
                return;
            }

            if (pass > full) {
                toast.error(
                    `Pass marks for ${row.subjectName} cannot exceed full marks.`
                );
                return;
            }
        }

        setSavingConfig(true);

        try {
            const response = await fetch(
                `${API_URL}/api/exams/${examId}/configuration`,
                {
                    method: "PUT",
                    headers: { "Content-Type": "application/json" },
                    credentials: "include",
                    body: JSON.stringify({
                        classId: combination.classId,
                        sectionId: combination.sectionId,
                        subjects,
                    }),
                }
            );

            const result = await response.json();

            if (!response.ok || !result.success) {
                throw new Error(
                    result.message || "Failed to save configuration."
                );
            }

            toast.success("Subject marks configuration saved.");
            setReloadKey((key) => key + 1);
        } catch (err) {
            toast.error(err.message);
        } finally {
            setSavingConfig(false);
        }
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center gap-2 py-24 text-sm text-gray-500">
                <Loader2 className="h-6 w-6 animate-spin text-[#3730A3]" />
                Loading exam details...
            </div>
        );
    }

    if (error) {
        return (
            <div className="flex flex-col items-center px-4 py-24 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-red-100 text-red-600">
                    <AlertCircle size={22} />
                </div>
                <h4 className="mt-4 text-sm font-semibold text-gray-800">
                    Failed to load exam
                </h4>
                <p className="mt-1 max-w-md text-sm text-gray-500">{error}</p>
                <button
                    onClick={() => setReloadKey((key) => key + 1)}
                    className="mt-4 rounded-lg border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-700 transition hover:bg-gray-50"
                >
                    Try again
                </button>
            </div>
        );
    }

    if (!exam) return null;

    const combinations = exam.classSections || [];
    const activeCombo =
        combinations.find((item) => comboKey(item) === activeComboKey) ||
        null;
    const overviewCombo = overview?.combinations?.find(
        (item) => comboKey(item) === activeComboKey
    );

    if (loading) {
        return (
            <div className="flex min-h-[50vh] flex-col items-center justify-center gap-3 text-sm text-gray-500">
                <Loader2 className="h-6 w-6 animate-spin text-[#3730A3]" />
                <span>Loading exam details...</span>
            </div>
        );
    }

    if (error) {
        return (
            <div className="flex flex-col items-start gap-4 rounded-2xl border border-red-200 bg-red-50 p-5 text-red-700 sm:flex-row sm:items-center sm:p-6">
                <AlertCircle className="h-5 w-5 shrink-0" />
                <div className="min-w-0 flex-1">
                    <h4 className="text-sm font-semibold text-red-800">
                        Failed to load exam
                    </h4>
                    <p className="mt-1 break-words text-sm leading-relaxed">{error}</p>
                </div>
                <button
                    onClick={() => setReloadKey((key) => key + 1)}
                    className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-red-200 bg-white px-4 py-2.5 text-sm font-semibold text-red-700 transition hover:bg-red-100"
                >
                    Try again
                </button>
            </div>
        );
    }

    if (!exam) return null;

    const combinations = exam.classSections || [];
    const activeCombo =
        combinations.find((item) => comboKey(item) === activeComboKey) ||
        null;
    const overviewCombo = overview?.combinations?.find(
        (item) => comboKey(item) === activeComboKey
    );

    return (
        <div className="space-y-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-start sm:justify-between">
                <div className="min-w-0">
                    <Link
                        href="/dashboard/exams"
                        className="mb-3 inline-flex items-center gap-2 text-sm font-medium text-gray-500 transition hover:text-[#3730A3]"
                    >
                        <ArrowLeft size={17} />
                        Back to Exams
                    </Link>
                    <div className="flex items-start gap-3">
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-indigo-100 text-[#3730A3]">
                            <ClipboardList size={24} />
                        </div>
                        <div className="min-w-0">
                            <h2 className="break-words text-2xl font-bold tracking-tight text-[#1F2937] sm:text-3xl">
                                {exam.name}
                            </h2>
                            <p className="mt-1.5 break-words text-sm leading-relaxed text-gray-500">
                                {exam.examId} · {exam.examTypeName} ·{" "}
                                {exam.academicYearName}
                            </p>
                        </div>
                    </div>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                    <Badge className={examStatusStyles[exam.status]}>
                        {exam.status}
                    </Badge>
                    <Link
                        href={`/dashboard/results/${exam.examId}`}
                        className={`${primaryButtonClassName} w-full sm:w-auto`}
                    >
                        <Award size={16} />
                        Manage Results
                    </Link>
                </div>
            </div>

            {/* Exam details */}
            <SectionCard
                title="Exam Details"
                subtitle="Edit basic information and exam status."
            >
                <form onSubmit={handleSaveDetails} className="space-y-5">
                    <div className="grid gap-5 sm:grid-cols-2">
                        <div>
                            <label className={labelClass}>Exam Name *</label>
                            <input
                                type="text"
                                name="name"
                                value={form.name}
                                onChange={handleChange}
                                className={inputClass}
                                required
                            />
                        </div>
                        <div>
                            <label className={labelClass}>Status *</label>
                            <select
                                name="status"
                                value={form.status}
                                onChange={handleChange}
                                className={inputClass}
                            >
                                <option value="DRAFT">Draft</option>
                                <option value="ACTIVE">Active</option>
                                <option value="COMPLETED">Completed</option>
                                <option value="ARCHIVED">Archived</option>
                            </select>
                            <p className="mt-1.5 text-xs text-gray-400">
                                Marks can only be entered while the exam is
                                Active.
                            </p>
                        </div>
                    </div>

                    <div className="grid gap-5 sm:grid-cols-2">
                        <div>
                            <label className={labelClass}>Start Date *</label>
                            <input
                                type="date"
                                name="startDate"
                                value={form.startDate}
                                onChange={handleChange}
                                className={inputClass}
                                required
                            />
                        </div>
                        <div>
                            <label className={labelClass}>End Date *</label>
                            <input
                                type="date"
                                name="endDate"
                                value={form.endDate}
                                onChange={handleChange}
                                className={inputClass}
                                required
                            />
                        </div>
                    </div>

                    <div>
                        <label className={labelClass}>
                            Description (optional)
                        </label>
                        <textarea
                            name="description"
                            value={form.description}
                            onChange={handleChange}
                            rows={3}
                            className={`${inputClass} resize-y`}
                        />
                    </div>

                    <div className="flex justify-end">
                        <button
                            type="submit"
                            disabled={savingDetails}
                            className={`${primaryButtonClassName} w-full sm:w-auto`}
                        >
                            {savingDetails ? (
                                <Loader2 size={16} className="animate-spin" />
                            ) : (
                                <Save size={16} />
                            )}
                            {savingDetails ? "Saving..." : "Save Changes"}
                        </button>
                    </div>
                </form>
            </SectionCard>

            {/* Subject marks configuration */}
            <SectionCard
                title="Subject Marks Configuration"
                subtitle="Set Full Marks and Pass Marks for each subject per Class/Section. Teachers cannot modify this."
            >
                <div className="mb-5 flex flex-wrap gap-2">
                    {combinations.map((item) => {
                        const key = comboKey(item);
                        const active = key === activeComboKey;

                        return (
                            <button
                                key={key}
                                type="button"
                                onClick={() => setActiveComboKey(key)}
                                className={`rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
                                    active
                                        ? "bg-[#3730A3] text-white shadow-sm"
                                        : "border border-indigo-100 bg-white text-[#3730A3] hover:bg-indigo-50"
                                }`}
                            >
                                {item.className} — {item.sectionName}
                            </button>
                        );
                    })}
                </div>

                {!activeCombo ? (
                    <div className="rounded-2xl border border-dashed border-indigo-200 bg-white/70 px-5 py-10 text-center text-sm leading-relaxed text-gray-500">
                        Select a Class and Section to configure subjects.
                    </div>
                ) : configLoading ? (
                    <div className="flex flex-col items-center justify-center gap-3 py-10 text-sm text-gray-500">
                        <Loader2 className="h-5 w-5 animate-spin text-[#3730A3]" />
                        <span>Loading subjects...</span>
                    </div>
                ) : classSubjects.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-indigo-200 bg-white/70 px-5 py-8 text-center text-sm leading-relaxed text-gray-500">
                        No subjects assigned to this class in the Class Subjects
                        module.
                    </div>
                ) : (
                    <div>
                        <div className="overflow-x-auto rounded-xl border border-indigo-100/70">
                            <table className="w-full min-w-[560px] text-left text-sm">
                                <thead className="bg-[#F8F7FF] text-xs uppercase tracking-wide text-gray-500">
                                    <tr>
                                        <th className="px-4 py-3 font-semibold">
                                            Subject
                                        </th>
                                        <th className="px-4 py-3 font-semibold">
                                            Full Marks
                                        </th>
                                        <th className="px-4 py-3 font-semibold">Pass Marks</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-indigo-50">
                                    {classSubjects.map((assignment) => {
                                        const row =
                                            configRows[
                                                assignment.subjectId
                                            ];

                                        if (!row) return null;

                                        return (
                                            <tr
                                                key={assignment.subjectId}
                                                className="transition hover:bg-indigo-50/30"
                                            >
                                                <td className="px-4 py-3 align-middle font-semibold text-gray-800">
                                                    {row.subjectName ||
                                                        assignment.subjectName}
                                                </td>
                                                <td className="px-4 py-3 align-middle">
                                                    <input
                                                        type="number"
                                                        min="1"
                                                        value={row.fullMarks}
                                                        onChange={(event) =>
                                                            handleConfigChange(
                                                                assignment.subjectId,
                                                                "fullMarks",
                                                                event.target
                                                                    .value
                                                            )
                                                        }
                                                        className={`${inputClass} w-28`}
                                                    />
                                                </td>
                                                <td className="px-4 py-3 align-middle">
                                                    <input
                                                        type="number"
                                                        min="1"
                                                        value={row.passMarks}
                                                        onChange={(event) =>
                                                            handleConfigChange(
                                                                assignment.subjectId,
                                                                "passMarks",
                                                                event.target
                                                                    .value
                                                            )
                                                        }
                                                        className={`${inputClass} w-28`}
                                                    />
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>

                        <div className="mt-5 flex justify-end">
                            <button
                                type="button"
                                onClick={handleSaveConfiguration}
                                disabled={savingConfig}
                                className={`${primaryButtonClassName} w-full sm:w-auto`}
                            >
                                {savingConfig ? (
                                    <Loader2 size={16} className="animate-spin" />
                                ) : (
                                    <Settings2 size={16} />
                                )}
                                {savingConfig
                                    ? "Saving..."
                                    : "Save Configuration"}
                            </button>
                        </div>
                    </div>
                )}
            </SectionCard>

            {/* Marks submission progress */}
            <SectionCard
                title="Marks Submission Progress"
                subtitle="Monitor how many marks have been submitted per combination."
            >
                {!overview || overview.combinations?.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-indigo-200 bg-white/70 px-5 py-8 text-center text-sm text-gray-500">
                        No combinations found.
                    </div>
                ) : (
                    <div className="overflow-x-auto rounded-xl border border-indigo-100/70">
                        <table className="w-full min-w-[720px] text-left text-sm">
                            <thead className="bg-[#F8F7FF] text-xs uppercase tracking-wide text-gray-500">
                                <tr>
                                    <th className="px-4 py-3 font-semibold">
                                        Class / Section
                                    </th>
                                    <th className="px-4 py-3 font-semibold">Students</th>
                                    <th className="px-4 py-3 font-semibold">Subjects</th>
                                    <th className="px-4 py-3 font-semibold">Submitted</th>
                                    <th className="px-4 py-3 font-semibold">Progress</th>
                                    <th className="px-4 py-3 font-semibold">Result Status</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-indigo-50">
                                {overview.combinations.map((item) => {
                                    const progress =
                                        item.expectedCount > 0
                                            ? Math.round(
                                                  (item.submittedCount /
                                                      item.expectedCount) *
                                                      100
                                              )
                                            : 0;

                                    return (
                                        <tr
                                            key={comboKey(item)}
                                            className="transition hover:bg-indigo-50/30"
                                        >
                                            <td className="px-4 py-3 align-middle font-semibold text-gray-800">
                                                {item.className} —{" "}
                                                {item.sectionName}
                                            </td>
                                            <td className="px-4 py-3 align-middle text-gray-600">
                                                {item.studentCount}
                                            </td>
                                            <td className="px-4 py-3 align-middle text-gray-600">
                                                {item.configuredSubjectCount}
                                            </td>
                                            <td className="px-4 py-3 align-middle text-gray-600">
                                                {item.submittedCount} /{" "}
                                                {item.expectedCount}
                                            </td>
                                            <td className="px-4 py-3 align-middle">
                                                <div className="flex items-center gap-2">
                                                    <div className="h-2 w-28 overflow-hidden rounded-full bg-indigo-50">
                                                        <div
                                                            className={`h-full rounded-full ${
                                                                item.complete
                                                                    ? "bg-emerald-500"
                                                                    : "bg-[#3730A3]"
                                                            }`}
                                                            style={{
                                                                width: `${progress}%`,
                                                            }}
                                                        />
                                                    </div>
                                                    <span className="text-xs font-semibold text-gray-500">
                                                        {progress}%
                                                    </span>
                                                </div>
                                            </td>
                                            <td className="px-4 py-3 align-middle">
                                                <Badge
                                                    className={
                                                        resultStatusStyles[
                                                            item.resultStatus
                                                        ] ||
                                                        resultStatusStyles.PENDING
                                                    }
                                                >
                                                    {item.resultStatus}
                                                </Badge>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}

                {activeCombo && overviewCombo && (
                    <div className="mt-6 rounded-xl border border-indigo-50 bg-[#F8F7FF] p-4">
                        <p className="mb-3 flex items-center gap-2 text-sm font-semibold text-gray-800">
                            <CheckCircle2 size={16} className="text-emerald-600" />
                            {activeCombo.className} — {activeCombo.sectionName}{" "}
                            · subject breakdown
                        </p>

                        {overviewCombo.subjects.length === 0 ? (
                            <p className="text-sm text-gray-500">
                                No subjects configured yet.
                            </p>
                        ) : (
                            <div className="flex flex-wrap gap-3">
                                {overviewCombo.subjects.map((subject) => (
                                    <span
                                        key={subject.subjectId}
                                        className="rounded-lg bg-white px-3 py-1.5 text-xs font-medium text-gray-600 shadow-sm"
                                    >
                                        {subject.subjectName}:{" "}
                                        <span
                                            className={
                                                subject.missing === 0
                                                    ? "text-emerald-600"
                                                    : "text-amber-600"
                                            }
                                        >
                                            {subject.submitted}/
                                            {subject.expected}
                                        </span>
                                    </span>
                                ))}
                            </div>
                        )}
                    </div>
                )}
            </SectionCard>

            <p className="flex items-center gap-2 text-xs text-gray-400">
                <CalendarDays size={14} />
                Exam period: {exam.startDate} → {exam.endDate}
            </p>
        </div>
    );
}
