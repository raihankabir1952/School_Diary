"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
    AlertCircle,
    ArrowLeft,
    Award,
    CheckCircle2,
    FileEdit,
    Info,
    Loader2,
    Lock,
    Send,
} from "lucide-react";
import { toast } from "sonner";
import { SectionCard } from "@/components/dashboard/widgets";

const API_URL =
  typeof window === "undefined" ? process.env.NEXT_PUBLIC_API_URL : "";

const inputClass =
    "w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm text-gray-700 outline-none transition focus:border-[#3730A3] focus:ring-2 focus:ring-indigo-100";

const comboKey = (item) => `${item.classId}_${item.sectionId}`;

export default function MarksEntryClient() {
    const searchParams = useSearchParams();

    const [exams, setExams] = useState([]);
    const [loadingExams, setLoadingExams] = useState(true);

    const [examId, setExamId] = useState(searchParams.get("examId") || "");
    const [comboId, setComboId] = useState("");
    const [subjectId, setSubjectId] = useState(
        searchParams.get("subjectId") || ""
    );
    const [comboFromUrl] = useState(() => {
        const classId = searchParams.get("classId");
        const sectionId = searchParams.get("sectionId");
        return classId && sectionId ? `${classId}_${sectionId}` : "";
    });

    const [entry, setEntry] = useState(null);
    const [loadingEntry, setLoadingEntry] = useState(false);
    const [entryError, setEntryError] = useState(null);

    const [marks, setMarks] = useState({});
    const [submitting, setSubmitting] = useState(false);

    const [requestOpen, setRequestOpen] = useState(false);
    const [requestReason, setRequestReason] = useState("");
    const [submittingRequest, setSubmittingRequest] = useState(false);

    // Load assigned exams once.
    useEffect(() => {
        let cancelled = false;

        const load = async () => {
            try {
                setLoadingExams(true);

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

                const list = result.data || [];
                setExams(list);

                if (!examId && list.length > 0) {
                    setExamId(list[0].examId);
                }
            } catch (err) {
                if (!cancelled) toast.error(err.message);
            } finally {
                if (!cancelled) setLoadingExams(false);
            }
        };

        load();
        return () => {
            cancelled = true;
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const selectedExam = useMemo(
        () => exams.find((exam) => exam.examId === examId) || null,
        [exams, examId]
    );

    const combinations = useMemo(
        () => selectedExam?.assignedCombinations || [],
        [selectedExam]
    );

    const selectedCombo = useMemo(() => {
        if (combinations.length === 0) return null;

        // Explicit choice wins; otherwise fall back to the URL combination,
        // then the first assigned combination — derived during render so no
        // effect needs to set state synchronously.
        if (comboId) {
            return (
                combinations.find((item) => comboKey(item) === comboId) || null
            );
        }

        const fromUrl = combinations.find(
            (item) => comboKey(item) === comboFromUrl
        );

        return fromUrl || combinations[0];
    }, [combinations, comboId, comboFromUrl]);

    // Keep the subject selection valid for the chosen combination.
    const resolvedSubjectId = useMemo(() => {
        if (!selectedCombo) return "";

        if (
            subjectId &&
            selectedCombo.subjects.some(
                (subject) => subject.subjectId === subjectId
            )
        ) {
            return subjectId;
        }

        const firstConfigured =
            selectedCombo.subjects.find((subject) => subject.configured) ||
            selectedCombo.subjects[0];

        return firstConfigured ? firstConfigured.subjectId : "";
    }, [selectedCombo, subjectId]);

    const [reloadKey, setReloadKey] = useState(0);

    // Fetch entry data for the current selection. The loader lives inside
    // the effect so no state is set synchronously during the effect body
    // (react-hooks/set-state-in-effect).
    useEffect(() => {
        if (!examId || !selectedCombo || !resolvedSubjectId) return;

        let cancelled = false;

        const load = async () => {
            try {
                setLoadingEntry(true);
                setEntryError(null);

                const params = new URLSearchParams({
                    examId,
                    classId: selectedCombo.classId,
                    sectionId: selectedCombo.sectionId,
                    subjectId: resolvedSubjectId,
                });

                const response = await fetch(
                    `${API_URL}/api/exams/teacher/marks-entry?${params}`,
                    { credentials: "include" }
                );
                const result = await response.json();

                if (!response.ok || !result.success) {
                    throw new Error(
                        result.message || "Failed to fetch marks entry data."
                    );
                }

                if (cancelled) return;

                setEntry(result.data);

                const initial = {};
                for (const student of result.data.students) {
                    initial[student.studentId] =
                        student.obtainedMarks === null ||
                        student.obtainedMarks === undefined
                            ? ""
                            : String(student.obtainedMarks);
                }
                setMarks(initial);
            } catch (err) {
                if (cancelled) return;
                setEntryError(err.message);
                setEntry(null);
            } finally {
                if (!cancelled) setLoadingEntry(false);
            }
        };

        load();
        return () => {
            cancelled = true;
        };
    }, [examId, selectedCombo, resolvedSubjectId, reloadKey]);

    const handleChange = (studentId, value) => {
        setMarks((prev) => ({ ...prev, [studentId]: value }));
    };

    const alreadySubmitted = useMemo(
        () =>
            Boolean(entry) &&
            entry.students.some(
                (student) => student.obtainedMarks !== null
            ),
        [entry]
    );

    const handleSubmit = async () => {
        if (!entry || !selectedCombo) return;

        const fullMarks = entry.subject.fullMarks;
        const payload = [];
        const errors = [];

        for (const student of entry.students) {
            const raw = (marks[student.studentId] ?? "").trim();

            if (raw === "") continue;

            const value = Number(raw);

            if (!Number.isFinite(value) || value < 0) {
                errors.push(`${student.name}: marks must be 0 or more.`);
                continue;
            }

            if (value > fullMarks) {
                errors.push(
                    `${student.name}: marks cannot exceed ${fullMarks}.`
                );
                continue;
            }

            payload.push({ studentId: student.studentId, obtainedMarks: value });
        }

        if (errors.length > 0) {
            toast.error(errors[0]);
            return;
        }

        if (payload.length === 0) {
            toast.error("Enter marks for at least one student.");
            return;
        }

        setSubmitting(true);

        try {
            const response = await fetch(`${API_URL}/api/exams/teacher/marks`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                credentials: "include",
                body: JSON.stringify({
                    examId: entry.exam.examId,
                    classId: selectedCombo.classId,
                    sectionId: selectedCombo.sectionId,
                    subjectId: entry.subject.subjectId,
                    marks: payload,
                }),
            });

            const result = await response.json();

            if (!response.ok || !result.success) {
                throw new Error(result.message || "Failed to submit marks.");
            }

            toast.success(result.message || "Marks submitted successfully.");
            setReloadKey((key) => key + 1);
        } catch (err) {
            toast.error(err.message);
        } finally {
            setSubmitting(false);
        }
    };

    const handleRequestEdit = async () => {
        if (!entry || !selectedCombo || requestReason.trim().length < 5) {
            toast.error("Provide a reason of at least 5 characters.");
            return;
        }

        setSubmittingRequest(true);

        try {
            const response = await fetch(
                `${API_URL}/api/exams/teacher/edit-requests`,
                {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    credentials: "include",
                    body: JSON.stringify({
                        examId: entry.exam.examId,
                        classId: selectedCombo.classId,
                        sectionId: selectedCombo.sectionId,
                        subjectId: entry.subject.subjectId,
                        reason: requestReason.trim(),
                    }),
                }
            );

            const result = await response.json();

            if (!response.ok || !result.success) {
                throw new Error(
                    result.message || "Failed to create edit request."
                );
            }

            toast.success("Edit request submitted for Admin approval.");
            setRequestOpen(false);
            setRequestReason("");
            setReloadKey((key) => key + 1);
        } catch (err) {
            toast.error(err.message);
        } finally {
            setSubmittingRequest(false);
        }
    };

    if (loadingExams) {
        return (
            <div className="flex items-center justify-center gap-2 py-24 text-sm text-gray-500">
                <Loader2 className="h-6 w-6 animate-spin text-[#3730A3]" />
                Loading assigned exams...
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                    <Link
                        href="/teacher-dashboard/results"
                        className="mb-3 inline-flex items-center gap-2 text-sm font-medium text-gray-500 transition hover:text-indigo-600"
                    >
                        <ArrowLeft size={17} />
                        Back to My Results
                    </Link>
                    <div className="flex items-center gap-3">
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-indigo-100 text-indigo-600">
                            <Award size={24} />
                        </div>
                        <div>
                            <h2 className="text-2xl font-bold text-gray-900">
                                Marks Entry
                            </h2>
                            <p className="mt-1 text-sm text-gray-500">
                                Enter obtained marks for your assigned subject.
                            </p>
                        </div>
                    </div>
                </div>

                <Link
                    href="/teacher-dashboard/results/edit-requests"
                    className="flex items-center gap-2 rounded-xl border border-gray-300 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-indigo-50"
                >
                    <FileEdit size={15} />
                    Edit Requests
                </Link>
            </div>

            {exams.length === 0 ? (
                <div className="flex flex-col items-center px-4 py-16 text-center">
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-indigo-100 text-[#3730A3]">
                        <Award size={22} />
                    </div>
                    <h4 className="mt-4 text-sm font-semibold text-gray-800">
                        No assigned exams
                    </h4>
                    <p className="mt-1 max-w-md text-sm text-gray-500">
                        Exams covering your assigned classes and sections will
                        appear here.
                    </p>
                </div>
            ) : (
                <>
                    <SectionCard
                        title="Selection"
                        subtitle="Choose an exam, class/section and subject."
                    >
                        <div className="grid gap-4 sm:grid-cols-3">
                            <div>
                                <label className="mb-2 block text-sm font-semibold text-gray-700">
                                    Exam
                                </label>
                                <select
                                    value={examId}
                                    onChange={(event) => {
                                        setExamId(event.target.value);
                                        setComboId("");
                                    }}
                                    className={inputClass}
                                >
                                    {exams.map((exam) => (
                                        <option
                                            key={exam.examId}
                                            value={exam.examId}
                                        >
                                            {exam.name}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label className="mb-2 block text-sm font-semibold text-gray-700">
                                    Class / Section
                                </label>
                                <select
                                    value={
                                        selectedCombo
                                            ? comboKey(selectedCombo)
                                            : ""
                                    }
                                    onChange={(event) =>
                                        setComboId(event.target.value)
                                    }
                                    className={inputClass}
                                >
                                    {combinations.map((item) => (
                                        <option
                                            key={comboKey(item)}
                                            value={comboKey(item)}
                                        >
                                            {item.className} —{" "}
                                            {item.sectionName}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label className="mb-2 block text-sm font-semibold text-gray-700">
                                    Subject
                                </label>
                                <select
                                    value={resolvedSubjectId}
                                    onChange={(event) =>
                                        setSubjectId(event.target.value)
                                    }
                                    className={inputClass}
                                >
                                    {(selectedCombo?.subjects || []).map(
                                        (subject) => (
                                            <option
                                                key={subject.subjectId}
                                                value={subject.subjectId}
                                            >
                                                {subject.subjectName}
                                                {subject.configured
                                                    ? ""
                                                    : " (not configured)"}
                                            </option>
                                        )
                                    )}
                                </select>
                            </div>
                        </div>
                    </SectionCard>

                    {entryError ? (
                        <div className="flex flex-col items-center px-4 py-10 text-center">
                            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-red-100 text-red-600">
                                <AlertCircle size={22} />
                            </div>
                            <h4 className="mt-4 text-sm font-semibold text-gray-800">
                                Cannot open marks entry
                            </h4>
                            <p className="mt-1 max-w-md text-sm text-gray-500">
                                {entryError}
                            </p>
                            <button
                                onClick={() =>
                                    setReloadKey((key) => key + 1)
                                }
                                className="mt-4 rounded-lg border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-700 transition hover:bg-gray-50"
                            >
                                Try again
                            </button>
                        </div>
                    ) : loadingEntry ? (
                        <div className="flex items-center justify-center gap-2 py-10 text-sm text-gray-500">
                            <Loader2 className="h-5 w-5 animate-spin text-[#3730A3]" />
                            Loading students...
                        </div>
                    ) : entry ? (
                        <SectionCard
                            title={`${entry.subject.subjectName} — ${entry.classSection.className} / ${entry.classSection.sectionName}`}
                            subtitle={`Full marks: ${entry.subject.fullMarks} · Pass marks: ${entry.subject.passMarks}`}
                        >
                            {/* Status banner */}
                            <div className="mb-5 flex flex-wrap items-center gap-3 rounded-xl bg-[#F8F7FF] p-4 text-sm">
                                {entry.locked ? (
                                    <span className="inline-flex items-center gap-2 font-semibold text-red-600">
                                        <Lock size={15} />
                                        Published — marks are locked.
                                    </span>
                                ) : alreadySubmitted ? (
                                    <span className="inline-flex items-center gap-2 font-semibold text-emerald-700">
                                        <CheckCircle2 size={15} />
                                        Marks already submitted.
                                    </span>
                                ) : (
                                    <span className="inline-flex items-center gap-2 font-semibold text-gray-600">
                                        <Info size={15} />
                                        Fill the marks below and submit.
                                    </span>
                                )}

                                {entry.canEdit && !entry.locked && (
                                    <span className="inline-flex items-center gap-2 rounded-lg bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-700">
                                        <CheckCircle2 size={13} />
                                        Admin approved — you can correct marks
                                    </span>
                                )}

                                {entry.pendingRequestId && (
                                    <span className="inline-flex items-center gap-2 rounded-lg bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-700">
                                        Edit request {entry.pendingRequestId}{" "}
                                        pending
                                    </span>
                                )}

                                {alreadySubmitted &&
                                    !entry.canEdit &&
                                    !entry.pendingRequestId &&
                                    !entry.locked && (
                                        <button
                                            type="button"
                                            onClick={() => setRequestOpen(true)}
                                            className="ml-auto inline-flex items-center gap-2 rounded-xl bg-[#3730A3] px-4 py-2 text-xs font-semibold text-white transition hover:bg-indigo-800"
                                        >
                                            <FileEdit size={14} />
                                            Request Edit Permission
                                        </button>
                                    )}
                            </div>

                            <div className="overflow-x-auto">
                                <table className="w-full min-w-[560px] text-left">
                                    <thead>
                                        <tr className="border-b border-indigo-50 text-xs font-semibold uppercase tracking-wide text-gray-400">
                                            <th className="pb-3 pr-4">Roll</th>
                                            <th className="pb-3 pr-4">
                                                Student
                                            </th>
                                            <th className="pb-3 pr-4 text-right">
                                                Full Marks
                                            </th>
                                            <th className="pb-3 text-right">
                                                Obtained Marks
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {entry.students.map((student) => (
                                            <tr
                                                key={student.studentId}
                                                className="border-b border-indigo-50 last:border-b-0"
                                            >
                                                <td className="py-3 pr-4 text-sm text-gray-600">
                                                    {student.rollNumber || "—"}
                                                </td>
                                                <td className="py-3 pr-4 text-sm font-semibold text-gray-800">
                                                    {student.name}
                                                </td>
                                                <td className="py-3 pr-4 text-right text-sm text-gray-600">
                                                    {entry.subject.fullMarks}
                                                </td>
                                                <td className="py-3 text-right">
                                                    <input
                                                        type="number"
                                                        min="0"
                                                        max={
                                                            entry.subject
                                                                .fullMarks
                                                        }
                                                        step="0.5"
                                                        value={
                                                            marks[
                                                                student
                                                                    .studentId
                                                            ] ?? ""
                                                        }
                                                        onChange={(event) =>
                                                            handleChange(
                                                                student.studentId,
                                                                event.target.value
                                                            )
                                                        }
                                                        disabled={entry.locked}
                                                        placeholder="—"
                                                        className={`${inputClass} ml-auto w-28 text-right disabled:bg-gray-100`}
                                                    />
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>

                            {entry.students.length === 0 && (
                                <p className="py-6 text-center text-sm text-gray-500">
                                    No active students found in this class and
                                    section.
                                </p>
                            )}

                            {entry.students.length > 0 && (
                                <div className="mt-5 flex justify-end">
                                    <button
                                        type="button"
                                        onClick={handleSubmit}
                                        disabled={submitting || entry.locked}
                                        className="inline-flex items-center gap-2 rounded-xl bg-[#3730A3] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-800 disabled:cursor-not-allowed disabled:opacity-60"
                                    >
                                        {submitting ? (
                                            <Loader2
                                                size={16}
                                                className="animate-spin"
                                            />
                                        ) : (
                                            <Send size={16} />
                                        )}
                                        {submitting
                                            ? "Submitting..."
                                            : entry.canEdit
                                              ? "Save Corrections"
                                              : "Submit Marks"}
                                    </button>
                                </div>
                            )}
                        </SectionCard>
                    ) : null}
                </>
            )}

            {/* Edit request modal */}
            {requestOpen && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
                    onClick={() =>
                        !submittingRequest && setRequestOpen(false)
                    }
                >
                    <div
                        className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl"
                        onClick={(event) => event.stopPropagation()}
                    >
                        <h3 className="text-lg font-bold text-gray-900">
                            Request Mark Edit
                        </h3>
                        <p className="mt-2 text-sm text-gray-500">
                            {entry?.subject.subjectName} ·{" "}
                            {entry?.classSection.className} /{" "}
                            {entry?.classSection.sectionName} — explain why the
                            submitted marks need correction. The Admin must
                            approve your request before you can edit.
                        </p>

                        <div className="mt-4">
                            <label className="mb-2 block text-sm font-semibold text-gray-700">
                                Reason * (min 5 characters)
                            </label>
                            <textarea
                                value={requestReason}
                                onChange={(event) =>
                                    setRequestReason(event.target.value)
                                }
                                rows={4}
                                placeholder="e.g. Two marks were entered for the wrong students during entry."
                                className={`${inputClass} resize-y`}
                            />
                        </div>

                        <div className="mt-6 flex justify-end gap-3">
                            <button
                                onClick={() => setRequestOpen(false)}
                                disabled={submittingRequest}
                                className="rounded-xl border border-gray-300 px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 disabled:opacity-50"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={handleRequestEdit}
                                disabled={submittingRequest}
                                className="inline-flex items-center gap-2 rounded-xl bg-[#3730A3] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-800 disabled:opacity-50"
                            >
                                {submittingRequest && (
                                    <Loader2 size={15} className="animate-spin" />
                                )}
                                {submittingRequest
                                    ? "Submitting..."
                                    : "Submit Request"}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
