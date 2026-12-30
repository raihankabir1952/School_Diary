"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
    AlertCircle,
    ArrowLeft,
    Award,
    CheckCircle2,
    ClipboardList,
    History,
    Loader2,
    Lock,
    Rocket,
    Save,
    Eye,
} from "lucide-react";
import { toast } from "sonner";
import { Badge, SectionCard } from "@/components/dashboard/widgets";
import DownloadMarksheetButton from "@/components/dashboard/DownloadMarksheetButton";

const API_URL =
  typeof window === "undefined" ? process.env.NEXT_PUBLIC_API_URL : "";
  
// Mirrors the backend forward-only transition map.
const TRANSITIONS = {
    PENDING: ["SUBMITTED"],
    SUBMITTED: ["UNDER_REVIEW"],
    UNDER_REVIEW: ["FINALIZED"],
    FINALIZED: ["PUBLISHED"],
    PUBLISHED: ["REOPENED"],
    REOPENED: ["UNDER_REVIEW", "FINALIZED"],
};

const TARGET_LABELS = {
    SUBMITTED: "Submit for Review",
    UNDER_REVIEW: "Start Review",
    FINALIZED: "Finalize Result",
    PUBLISHED: "Publish Result",
    REOPENED: "Reopen Result",
};

const resultStatusStyles = {
    PENDING: "bg-gray-100 text-gray-600",
    SUBMITTED: "bg-sky-100 text-sky-700",
    UNDER_REVIEW: "bg-amber-100 text-amber-700",
    FINALIZED: "bg-indigo-100 text-[#3730A3]",
    PUBLISHED: "bg-emerald-100 text-emerald-700",
    REOPENED: "bg-red-100 text-red-700",
};

const comboKey = (item) => `${item.classId}_${item.sectionId}`;

const actionStyle = (targetStatus) => {
    if (targetStatus === "PUBLISHED") {
        return "bg-emerald-600 hover:bg-emerald-700";
    }

    if (targetStatus === "REOPENED") {
        return "bg-red-600 hover:bg-red-700";
    }

    if (targetStatus === "FINALIZED") {
        return "bg-[#3730A3] hover:bg-indigo-800";
    }

    return "bg-indigo-600 hover:bg-indigo-700";
};

export default function ResultReviewClient() {
    const params = useParams();
    const examId = params?.examId;

    const [overview, setOverview] = useState(null);
    const [activeComboKey, setActiveComboKey] = useState(null);
    const [detail, setDetail] = useState(null);

    const [loading, setLoading] = useState(true);
    const [detailLoading, setDetailLoading] = useState(false);
    const [error, setError] = useState(null);

    const [auditLogs, setAuditLogs] = useState([]);
    const [showAudit, setShowAudit] = useState(false);

    const [transitionTarget, setTransitionTarget] = useState(null);
    const [reason, setReason] = useState("");
    const [submitting, setSubmitting] = useState(false);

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

                const response = await fetch(
                    `${API_URL}/api/exams/${examId}/results`,
                    { credentials: "include" }
                );
                const result = await response.json();

                if (!response.ok || !result.success) {
                    throw new Error(
                        result.message || "Failed to fetch result status."
                    );
                }

                if (cancelled) return;

                setOverview(result.data);

                const first = result.data.combinations?.[0];
                setActiveComboKey((prev) => prev || (first ? comboKey(first) : null));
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

    const activeCombo = useMemo(() => {
        if (!overview || !activeComboKey) return null;
        return (
            overview.combinations.find(
                (item) => comboKey(item) === activeComboKey
            ) || null
        );
    }, [overview, activeComboKey]);

    // Load full computed detail for the selected combination.
    useEffect(() => {
        if (!examId || !activeCombo) return;

        let cancelled = false;

        const loadDetail = async () => {
            try {
                setDetailLoading(true);
                setDetail(null);

                const response = await fetch(
                    `${API_URL}/api/exams/${examId}/results/${activeCombo.classId}/${activeCombo.sectionId}`,
                    { credentials: "include" }
                );
                const result = await response.json();

                if (!response.ok || !result.success) {
                    throw new Error(
                        result.message || "Failed to fetch result detail."
                    );
                }

                if (!cancelled) setDetail(result.data);
            } catch (err) {
                if (!cancelled) toast.error(err.message);
            } finally {
                if (!cancelled) setDetailLoading(false);
            }
        };

        loadDetail();
        return () => {
            cancelled = true;
        };
    }, [examId, activeCombo]);

    useEffect(() => {
        if (!showAudit || !examId) return;

        let cancelled = false;

        const load = async () => {
            try {
                const response = await fetch(
                    `${API_URL}/api/exams/${examId}/audit-logs`,
                    { credentials: "include" }
                );
                const result = await response.json();

                if (!response.ok || !result.success) return;

                if (!cancelled) setAuditLogs(result.data || []);
            } catch {
                // Audit trail is informational; ignore load failures.
            }
        };

        load();
        return () => {
            cancelled = true;
        };
    }, [showAudit, examId, reloadKey]);

    const openTransition = (targetStatus) => {
        setTransitionTarget(targetStatus);
        setReason("");
    };

    const handleTransition = async () => {
        if (!transitionTarget || !activeCombo) return;

        if (
            transitionTarget === "REOPENED" &&
            reason.trim().length < 5
        ) {
            toast.error("A reason of at least 5 characters is required.");
            return;
        }

        setSubmitting(true);

        try {
            const response = await fetch(
                `${API_URL}/api/exams/${examId}/results/${activeCombo.classId}/${activeCombo.sectionId}/transition`,
                {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    credentials: "include",
                    body: JSON.stringify({
                        targetStatus: transitionTarget,
                        reason: reason.trim(),
                    }),
                }
            );

            const result = await response.json();

            if (!response.ok || !result.success) {
                throw new Error(
                    result.message || "Failed to change result status."
                );
            }

            toast.success(`Result status changed to ${transitionTarget}.`);
            setTransitionTarget(null);
            setReloadKey((key) => key + 1);
        } catch (err) {
            toast.error(err.message);
        } finally {
            setSubmitting(false);
        }
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center gap-2 py-24 text-sm text-gray-500">
                <Loader2 className="h-6 w-6 animate-spin text-[#3730A3]" />
                Loading results...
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
                    Failed to load results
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

    if (!overview) return null;

    const status = activeCombo?.status || "PENDING";
    const completeness = activeCombo?.completeness;
    const nextStatuses = TRANSITIONS[status] || [];
    const rows = detail?.rows || [];

    return (
        <div className="space-y-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                    <Link
                        href="/dashboard/results"
                        className="mb-3 inline-flex items-center gap-2 text-sm font-medium text-gray-500 transition hover:text-indigo-600"
                    >
                        <ArrowLeft size={17} />
                        Back to Results
                    </Link>
                    <div className="flex items-center gap-3">
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-indigo-100 text-indigo-600">
                            <Award size={24} />
                        </div>
                        <div>
                            <h2 className="break-words text-2xl font-semibold tracking-tight text-[#111827] sm:text-[30px] sm:leading-tight">
                                {overview.exam.name}
                            </h2>
                            <p className="mt-1 text-sm text-gray-500">
                                {overview.exam.examId} ·{" "}
                                {overview.exam.academicYearName}
                            </p>
                        </div>
                    </div>
                </div>

                <button
                    onClick={() => setShowAudit((value) => !value)}
                    className="flex items-center gap-2 rounded-xl border border-gray-300 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-indigo-50"
                >
                    <History size={15} />
                    {showAudit ? "Hide Audit Trail" : "Audit Trail"}
                </button>
            </div>

            {/* Combination selector */}
            <div className="flex flex-wrap gap-2">
                {overview.combinations.map((item) => {
                    const key = comboKey(item);
                    const active = key === activeComboKey;

                    return (
                        <button
                            key={key}
                            type="button"
                            onClick={() => setActiveComboKey(key)}
                            className={`flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition ${
                                active
                                    ? "bg-[#3730A3] text-white"
                                    : "border border-gray-200 bg-white text-gray-600 hover:bg-indigo-50"
                            }`}
                        >
                            {item.className} — {item.sectionName}
                            <Badge
                                className={
                                    active
                                        ? "bg-white/20 text-white"
                                        : resultStatusStyles[item.status] ||
                                            resultStatusStyles.PENDING
                                }
                            >
                                {item.status}
                            </Badge>
                        </button>
                    );
                })}
            </div>

            {showAudit && (
                <SectionCard
                    title="Audit Trail"
                    subtitle="Marks edits, workflow changes, approvals and reopens for this exam."
                >
                    {auditLogs.length === 0 ? (
                        <p className="py-4 text-center text-sm text-gray-500">
                            No audit entries yet.
                        </p>
                    ) : (
                        <div className="max-h-80 space-y-3 overflow-y-auto">
                            {auditLogs.map((log) => (
                                <div
                                    key={log.logId || log._id}
                                    className="rounded-xl border border-indigo-50 bg-[#F8F7FF] p-3 text-sm"
                                >
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        <span className="font-semibold text-gray-800">
                                            {log.action}
                                        </span>
                                        <span className="text-xs text-gray-400">
                                            {log.logId} ·{" "}
                                            {new Date(
                                                log.createdAt
                                            ).toLocaleString()}
                                        </span>
                                    </div>
                                    <p className="mt-1 text-xs text-gray-500">
                                        {log.actorName || log.actorId} (
                                        {log.actorRole})
                                        {log.className
                                            ? ` · ${log.className} — ${log.sectionName}`
                                            : ""}
                                    </p>
                                    {log.reason && (
                                        <p className="mt-1 text-xs text-gray-600">
                                            Reason: {log.reason}
                                        </p>
                                    )}
                                    {Array.isArray(log.details) &&
                                        log.details.length > 0 && (
                                            <p className="mt-1 text-xs text-gray-600">
                                                {log.details
                                                    .map(
                                                        (item) =>
                                                            `${item.studentId}: ${item.previousMarks} → ${item.updatedMarks}`
                                                    )
                                                    .join(", ")}
                                            </p>
                                        )}
                                </div>
                            ))}
                        </div>
                    )}
                </SectionCard>
            )}

            {!activeCombo ? (
                <p className="py-10 text-center text-sm text-gray-500">
                    No class/section combinations found for this exam.
                </p>
            ) : (
                <>
                    {/* Workflow panel */}
                    <SectionCard
                        title={`Result Workflow — ${activeCombo.className} / ${activeCombo.sectionName}`}
                        subtitle="Status moves forward only. Results must be complete and reviewed before publishing."
                    >
                        <div className="flex flex-wrap items-center gap-3">
                            <span
                                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold ${
                                    resultStatusStyles[status] ||
                                    resultStatusStyles.PENDING
                                }`}
                            >
                                {status === "PUBLISHED" ? (
                                    <Lock size={15} />
                                ) : status === "REOPENED" ? (
                                    <AlertCircle size={15} />
                                ) : (
                                    <ClipboardList size={15} />
                                )}
                                {status}
                            </span>

                            <span className="text-sm text-gray-500">
                                {completeness
                                    ? `${completeness.submitted} / ${completeness.expected} marks submitted`
                                    : ""}
                                {completeness && completeness.complete && (
                                    <span className="ml-2 inline-flex items-center gap-1 text-emerald-600">
                                        <CheckCircle2 size={14} /> Complete
                                    </span>
                                )}
                            </span>

                            <div className="ml-auto flex flex-wrap gap-2">
                                {nextStatuses.map((target) => (
                                    <button
                                        key={target}
                                        type="button"
                                        onClick={() => openTransition(target)}
                                        className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-white transition ${actionStyle(
                                            target
                                        )}`}
                                    >
                                        {target === "PUBLISHED" ? (
                                            <Rocket size={15} />
                                        ) : target === "REOPENED" ? (
                                            <AlertCircle size={15} />
                                        ) : target === "FINALIZED" ? (
                                            <Save size={15} />
                                        ) : (
                                            <Eye size={15} />
                                        )}
                                        {TARGET_LABELS[target]}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {completeness && !completeness.complete && (
                            <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
                                <p className="font-semibold">
                                    {completeness.missing.length} mark(s)
                                    missing — results cannot advance past
                                    PENDING until every subject mark is
                                    entered.
                                </p>
                                <div className="mt-2 flex flex-wrap gap-2">
                                    {completeness.missing
                                        .slice(0, 12)
                                        .map((item, index) => (
                                            <span
                                                key={`${item.studentId}_${item.subjectId}_${index}`}
                                                className="rounded-lg bg-white px-2.5 py-1 text-xs"
                                            >
                                                {item.studentName} ·{" "}
                                                {item.subjectName}
                                            </span>
                                        ))}
                                    {completeness.missing.length > 12 && (
                                        <span className="rounded-lg bg-white px-2.5 py-1 text-xs">
                                            +{completeness.missing.length - 12}{" "}
                                            more
                                        </span>
                                    )}
                                </div>
                            </div>
                        )}

                        {detail && !detail.gradingConfigAvailable && (
                            <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                                No grading configuration exists for academic
                                year{" "}
                                {detail.exam.academicYearName}. Finalizing will
                                fail until it is set.{" "}
                                <Link
                                    href="/dashboard/results/grading"
                                    className="font-semibold underline"
                                >
                                    Configure grading
                                </Link>
                                .
                            </div>
                        )}
                    </SectionCard>

                    {/* Computed result table */}
                    <SectionCard
                        title="Result Sheet"
                        subtitle="Marks, grades and GPA computed from the configured grading scale."
                    >
                        {detailLoading ? (
                            <div className="flex items-center justify-center gap-2 py-10 text-sm text-gray-500">
                                <Loader2 className="h-5 w-5 animate-spin text-[#3730A3]" />
                                Loading result sheet...
                            </div>
                        ) : !detail || rows.length === 0 ? (
                            <div className="flex flex-col items-center px-4 py-10 text-center">
                                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-indigo-100 text-[#3730A3]">
                                    <Award size={22} />
                                </div>
                                <h4 className="mt-4 text-sm font-semibold text-gray-800">
                                    No students found
                                </h4>
                                <p className="mt-1 max-w-md text-sm text-gray-500">
                                    This class/section has no active students.
                                </p>
                            </div>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full min-w-[860px] text-left">
                                    <thead>
                                        <tr className="border-b border-indigo-50 text-xs font-semibold uppercase tracking-wide text-gray-400">
                                            <th className="pb-3 pr-4">Roll</th>
                                            <th className="pb-3 pr-4">
                                                Student
                                            </th>
                                            {detail.configurations.map(
                                                (config) => (
                                                    <th
                                                        key={config.subjectId}
                                                        className="pb-3 pr-4 text-right"
                                                        title={`Full ${
                                                            config.fullMarks
                                                        } · Pass ${config.passMarks}`}
                                                    >
                                                        {config.subjectName}
                                                    </th>
                                                )
                                            )}
                                            <th className="pb-3 pr-4 text-right">
                                                Total
                                            </th>
                                            <th className="pb-3 pr-4 text-right">
                                                %
                                            </th>
                                            <th className="pb-3 pr-4 text-right">
                                                GPA
                                            </th>
                                            <th className="pb-3 pr-4">Grade</th>
                                            <th className="pb-3">Result</th>
                                            {status === "PUBLISHED" && (
                                                <th className="pb-3">
                                                    Marksheet
                                                </th>
                                            )}
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {rows.map((row) => (
                                            <tr
                                                key={row.studentId}
                                                className="border-b border-indigo-50 last:border-b-0"
                                            >
                                                <td className="whitespace-nowrap py-3 pr-4 text-sm text-gray-600">
                                                    {row.rollNumber || "—"}
                                                </td>
                                                <td className="whitespace-nowrap py-3 pr-4 text-sm font-semibold text-gray-800">
                                                    {row.name}
                                                </td>
                                                {row.subjects.map(
                                                    (subject) => (
                                                        <td
                                                            key={
                                                                subject.subjectId
                                                            }
                                                            className="whitespace-nowrap py-3 pr-4 text-right text-sm text-gray-600"
                                                        >
                                                            {typeof subject.obtainedMarks ===
                                                            "number" ? (
                                                                <>
                                                                    {
                                                                        subject.obtainedMarks
                                                                    }
                                                                    <span className="text-xs text-gray-400">
                                                                        /
                                                                        {
                                                                            subject.fullMarks
                                                                        }
                                                                    </span>
                                                                    {subject.status ===
                                                                        "FAIL" && (
                                                                        <span className="ml-1 text-xs font-semibold text-red-600">
                                                                            F
                                                                        </span>
                                                                    )}
                                                                </>
                                                            ) : (
                                                                <span className="text-xs font-semibold text-amber-600">
                                                                    missing
                                                                </span>
                                                            )}
                                                        </td>
                                                    )
                                                )}
                                                {row.result ? (
                                                    <>
                                                        <td className="whitespace-nowrap py-3 pr-4 text-right text-sm font-semibold text-gray-800">
                                                            {
                                                                row.result
                                                                    .totalObtainedMarks
                                                            }
                                                            <span className="text-xs font-normal text-gray-400">
                                                                /
                                                                {
                                                                    row.result
                                                                        .totalFullMarks
                                                                }
                                                            </span>
                                                        </td>
                                                        <td className="whitespace-nowrap py-3 pr-4 text-right text-sm text-gray-600">
                                                            {
                                                                row.result
                                                                    .overallPercentage
                                                            }
                                                            %
                                                        </td>
                                                        <td className="whitespace-nowrap py-3 pr-4 text-right text-sm font-semibold text-gray-800">
                                                            {row.result.gpa.toFixed(
                                                                2
                                                            )}
                                                        </td>
                                                        <td className="whitespace-nowrap py-3 pr-4 text-sm text-gray-600">
                                                            {
                                                                row.result
                                                                    .overallGrade
                                                            }
                                                        </td>
                                                        <td className="whitespace-nowrap py-3">
                                                            <Badge
                                                                className={
                                                                    row.result
                                                                        .status ===
                                                                    "PASS"
                                                                        ? "bg-emerald-100 text-emerald-700"
                                                                        : "bg-red-100 text-red-700"
                                                                }
                                                            >
                                                                {
                                                                    row.result
                                                                        .status
                                                                }
                                                            </Badge>
                                                        </td>
                                                    </>
                                                ) : (
                                                    <>
                                                        <td
                                                            colSpan={
                                                                status ===
                                                                "PUBLISHED"
                                                                    ? 6
                                                                    : 5
                                                            }
                                                            className="py-3 text-xs font-semibold text-amber-600"
                                                        >
                                                            Incomplete — marks
                                                            missing
                                                        </td>
                                                    </>
                                                )}

                                                {/* Student-wise marksheet
                                                    download — only while the
                                                    result is PUBLISHED. */}
                                                {status === "PUBLISHED" && (
                                                    <td className="whitespace-nowrap py-3 pr-4">
                                                        <DownloadMarksheetButton
                                                            examId={examId}
                                                            studentId={
                                                                row.studentId
                                                            }
                                                        />
                                                    </td>
                                                )}
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}

                        {detail && (
                            <p className="mt-4 text-xs text-gray-400">
                                GPA = mean of subject grade points (2 decimal
                                places). Overall result is FAIL if any subject
                                is below pass marks or graded F. Published
                                results use the grading snapshot captured at
                                finalization.
                            </p>
                        )}
                    </SectionCard>

                    {/* Summary history */}
                    {detail?.summary?.history?.length > 0 && (
                        <SectionCard
                            title="Status History"
                            subtitle="Every workflow change with actor and reason."
                        >
                            <div className="space-y-3">
                                {detail.summary.history
                                    .slice()
                                    .reverse()
                                    .map((entry, index) => (
                                        <div
                                            key={index}
                                            className="flex flex-wrap items-center gap-3 rounded-xl border border-indigo-50 bg-[#F8F7FF] px-4 py-3 text-sm"
                                        >
                                            <Badge
                                                className={
                                                    resultStatusStyles[
                                                        entry.from
                                                    ] ||
                                                    resultStatusStyles.PENDING
                                                }
                                            >
                                                {entry.from}
                                            </Badge>
                                            <span className="text-gray-400">
                                                →
                                            </span>
                                            <Badge
                                                className={
                                                    resultStatusStyles[
                                                        entry.to
                                                    ] ||
                                                    resultStatusStyles.PENDING
                                                }
                                            >
                                                {entry.to}
                                            </Badge>
                                            <span className="text-gray-600">
                                                {entry.byName || entry.byId}
                                            </span>
                                            <span className="text-xs text-gray-400">
                                                {new Date(
                                                    entry.at
                                                ).toLocaleString()}
                                            </span>
                                            {entry.reason && (
                                                <span className="text-xs text-gray-500">
                                                    “{entry.reason}”
                                                </span>
                                            )}
                                        </div>
                                    ))}
                            </div>
                        </SectionCard>
                    )}

                    {status === "PUBLISHED" && detail?.summary?.publishedAt && (
                        <p className="flex items-center gap-2 text-sm text-emerald-700">
                            <CheckCircle2 size={16} />
                            Published on{" "}
                            {new Date(
                                detail.summary.publishedAt
                            ).toLocaleString()}
                            {detail.summary.publishedByName
                                ? ` by ${detail.summary.publishedByName}`
                                : ""}
                            . Marks are locked until the result is reopened.
                        </p>
                    )}

                    {status === "REOPENED" && detail?.summary?.reopenReason && (
                        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                            <span className="font-semibold">
                                Reopened
                                {detail.summary.reopenedByName
                                    ? ` by ${detail.summary.reopenedByName}`
                                    : ""}
                                :
                            </span>{" "}
                            {detail.summary.reopenReason} — the result is
                            hidden from students and parents until republished.
                        </div>
                    )}
                </>
            )}

            {/* Transition confirmation modal */}
            {transitionTarget && activeCombo && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
                    onClick={() => !submitting && setTransitionTarget(null)}
                >
                    <div
                        className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl"
                        onClick={(event) => event.stopPropagation()}
                    >
                        <h3 className="text-lg font-bold text-gray-900">
                            {TARGET_LABELS[transitionTarget]}?
                        </h3>
                        <p className="mt-2 text-sm text-gray-500">
                            {activeCombo.className} / {activeCombo.sectionName}{" "}
                            —{" "}
                            {transitionTarget === "REOPENED"
                                ? "the result will be hidden from students and parents while reopened, and marks become editable again."
                                : transitionTarget === "PUBLISHED"
                                  ? "students and parents will immediately see this result, and marks will be locked."
                                  : transitionTarget === "FINALIZED"
                                    ? "a snapshot of the current grading configuration will be stored with this result."
                                    : "this moves the result forward in the workflow."}
                        </p>

                        {transitionTarget === "REOPENED" && (
                            <div className="mt-4">
                                <label className="mb-2 block text-sm font-semibold text-gray-700">
                                    Reopen reason * (min 5 characters)
                                </label>
                                <textarea
                                    value={reason}
                                    onChange={(event) =>
                                        setReason(event.target.value)
                                    }
                                    rows={3}
                                    placeholder="e.g. Mark correction needed for 3 students after verification."
                                    className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm text-gray-700 outline-none transition focus:border-[#3730A3] focus:ring-2 focus:ring-indigo-100"
                                />
                            </div>
                        )}

                        <div className="mt-6 flex justify-end gap-3">
                            <button
                                onClick={() => setTransitionTarget(null)}
                                disabled={submitting}
                                className="rounded-xl border border-gray-300 px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 disabled:opacity-50"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={handleTransition}
                                disabled={submitting}
                                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-white transition disabled:opacity-50 ${actionStyle(
                                    transitionTarget
                                )}`}
                            >
                                {submitting && (
                                    <Loader2 size={15} className="animate-spin" />
                                )}
                                {submitting
                                    ? "Working..."
                                    : TARGET_LABELS[transitionTarget]}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
