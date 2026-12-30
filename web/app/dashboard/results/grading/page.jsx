"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
    AlertCircle,
    ArrowLeft,
    Award,
    Loader2,
    Plus,
    Save,
    Trash2,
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

const emptyGrade = () => ({
    grade: "",
    minMarks: "",
    maxMarks: "",
    gradePoint: "",
});

// Client-side preview of range continuity so admins get instant feedback.
// The server performs the authoritative validation on save.
const validateRanges = (grades) => {
    const issues = [];
    const rows = [];

    for (const row of grades) {
        const min = Number(row.minMarks);
        const max = Number(row.maxMarks);

        if (!row.grade.trim()) {
            issues.push("Every range needs a grade label.");
        }

        if (!Number.isInteger(min) || !Number.isInteger(max)) {
            issues.push("Ranges must use whole numbers.");
            continue;
        }

        if (min < 0 || max > 100) {
            issues.push("Ranges must be within 0–100.");
        }

        if (min > max) {
            issues.push(`Minimum cannot exceed maximum for "${row.grade}".`);
        }

        rows.push({ grade: row.grade.trim(), min, max });
    }

    const sorted = [...rows].sort((a, b) => a.min - b.min);

    if (sorted.length > 0 && sorted[0].min !== 0) {
        issues.push("The lowest range must start at 0.");
    }

    if (
        sorted.length > 0 &&
        sorted[sorted.length - 1].max !== 100
    ) {
        issues.push("The highest range must end at 100.");
    }

    for (let i = 1; i < sorted.length; i++) {
        const previous = sorted[i - 1];
        const current = sorted[i];

        if (current.min <= previous.max) {
            issues.push(
                `"${previous.grade}" and "${current.grade}" overlap.`
            );
        } else if (current.min !== previous.max + 1) {
            issues.push(
                `Gap between "${previous.grade}" (ends ${previous.max}) and "${current.grade}" (starts ${current.min}).`
            );
        }
    }

    return issues;
};

export default function GradingConfigurationPage() {
    const [years, setYears] = useState([]);
    const [selectedYearId, setSelectedYearId] = useState("");
    const [existingConfigs, setExistingConfigs] = useState([]);

    const [grades, setGrades] = useState([]);
    const [meta, setMeta] = useState(null);

    const [loading, setLoading] = useState(true);
    const [yearLoading, setYearLoading] = useState(false);
    const [error, setError] = useState(null);
    const [saving, setSaving] = useState(false);

    const [reloadKey, setReloadKey] = useState(0);

    useEffect(() => {
        let cancelled = false;

        const fetchYears = async () => {
            try {
                const response = await fetch(`${API_URL}/api/exams/result-years`, {
                    credentials: "include",
                });
                const result = await response.json();

                if (!response.ok || !result.success) {
                    throw new Error(result.message || "Failed to fetch years.");
                }

                if (!cancelled) setYears(result.data || []);
            } catch (err) {
                if (!cancelled) toast.error(err.message);
            }
        };

        fetchYears();

        return () => {
            cancelled = true;
        };
    }, []);

    // Configurations list — reloaded after saves and via the retry button.
    // The loader lives inside the effect so no state is set synchronously
    // during the effect body (react-hooks/set-state-in-effect).
    useEffect(() => {
        let cancelled = false;

        const loadConfigurations = async () => {
            try {
                setLoading(true);
                setError(null);

                const response = await fetch(`${API_URL}/api/exams/grading`, {
                    credentials: "include",
                });
                const result = await response.json();

                if (!response.ok || !result.success) {
                    throw new Error(
                        result.message ||
                            "Failed to fetch grading configurations."
                    );
                }

                if (cancelled) return;

                setExistingConfigs(result.data || []);

                if (!selectedYearId && result.data?.length > 0) {
                    setSelectedYearId(result.data[0].academicYearId);
                }
            } catch (err) {
                if (!cancelled) setError(err.message);
            } finally {
                if (!cancelled) setLoading(false);
            }
        };

        loadConfigurations();
        return () => {
            cancelled = true;
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [reloadKey]);

    // Load the configuration for the selected academic year.
    useEffect(() => {
        if (!selectedYearId) return;

        let cancelled = false;

        const loadYearConfig = async () => {
            try {
                setYearLoading(true);

                const response = await fetch(
                    `${API_URL}/api/exams/grading/${selectedYearId}`,
                    { credentials: "include" }
                );
                const result = await response.json();

                if (cancelled) return;

                if (response.status === 404) {
                    setMeta(null);
                    setGrades([
                        { grade: "A+", minMarks: "80", maxMarks: "100", gradePoint: "5" },
                        { grade: "A", minMarks: "70", maxMarks: "79", gradePoint: "4" },
                        { grade: "A-", minMarks: "60", maxMarks: "69", gradePoint: "3.5" },
                        { grade: "B", minMarks: "50", maxMarks: "59", gradePoint: "3" },
                        { grade: "C", minMarks: "40", maxMarks: "49", gradePoint: "2" },
                        { grade: "D", minMarks: "33", maxMarks: "39", gradePoint: "1" },
                        { grade: "F", minMarks: "0", maxMarks: "32", gradePoint: "0" },
                    ]);
                    return;
                }

                if (!response.ok || !result.success) {
                    throw new Error(
                        result.message || "Failed to fetch configuration."
                    );
                }

                setMeta(result.data);
                setGrades(
                    (result.data.grades || []).map((row) => ({
                        grade: row.grade,
                        minMarks: String(row.minMarks),
                        maxMarks: String(row.maxMarks),
                        gradePoint: String(row.gradePoint),
                    }))
                );
            } catch (err) {
                if (!cancelled) toast.error(err.message);
            } finally {
                if (!cancelled) setYearLoading(false);
            }
        };

        loadYearConfig();
        return () => {
            cancelled = true;
        };
    }, [selectedYearId]);

    const issues = useMemo(() => validateRanges(grades), [grades]);

    const handleChange = (index, field, value) => {
        setGrades((prev) =>
            prev.map((row, rowIndex) =>
                rowIndex === index ? { ...row, [field]: value } : row
            )
        );
    };

    const handleAdd = () => {
        setGrades((prev) => [...prev, emptyGrade()]);
    };

    const handleRemove = (index) => {
        setGrades((prev) => prev.filter((_, rowIndex) => rowIndex !== index));
    };

    const handleSave = async () => {
        if (!selectedYearId) {
            toast.error("Select an academic year first.");
            return;
        }

        if (issues.length > 0) {
            toast.error(issues[0]);
            return;
        }

        setSaving(true);

        try {
            const payload = grades.map((row) => ({
                grade: row.grade.trim(),
                minMarks: Number(row.minMarks),
                maxMarks: Number(row.maxMarks),
                gradePoint: Number(row.gradePoint),
            }));

            const response = await fetch(
                `${API_URL}/api/exams/grading/${selectedYearId}`,
                {
                    method: "PUT",
                    headers: { "Content-Type": "application/json" },
                    credentials: "include",
                    body: JSON.stringify({ grades: payload }),
                }
            );

            const result = await response.json();

            if (!response.ok || !result.success) {
                throw new Error(
                    result.message || "Failed to save grading configuration."
                );
            }

            toast.success("Grading configuration saved.");
            setReloadKey((key) => key + 1);
        } catch (err) {
            toast.error(err.message);
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center gap-2 py-24 text-sm text-gray-500">
                <Loader2 className="h-6 w-6 animate-spin text-[#3730A3]" />
                Loading grading configurations...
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
                    Failed to load grading configurations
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

    return (
        <div className="space-y-6">
            <div>
                <Link
                    href="/dashboard/results"
                    className="mb-4 inline-flex items-center gap-2 text-sm font-medium text-gray-500 transition hover:text-indigo-600"
                >
                    <ArrowLeft size={17} />
                    Back to Results
                </Link>

                <div className="flex items-center gap-4">
                    <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-indigo-100 text-indigo-600">
                        <Award size={27} />
                    </div>
                    <div>
                        <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#5B54B3]">
                            Academics
                        </p>
                        <h2 className="mt-1 text-2xl font-semibold tracking-tight text-[#111827] sm:text-[30px] sm:leading-tight">
                            Grading Configuration
                        </h2>
                        <p className="mt-1 text-sm text-[#6B7280]">
                            Academic-year-wise grade ranges. Published results
                            keep a snapshot of the configuration used at
                            finalization.
                        </p>
                    </div>
                </div>
            </div>

            <SectionCard
                title="Select Academic Year"
                subtitle="Each academic year has its own grading scale."
            >
                <div className="flex flex-wrap items-end gap-4">
                    <div className="min-w-64">
                        <label className="mb-2 block text-sm font-semibold text-gray-700">
                            Academic Year
                        </label>
                        <select
                            value={selectedYearId}
                            onChange={(event) =>
                                setSelectedYearId(event.target.value)
                            }
                            className={inputClassName}
                        >
                            <option value="">Select academic year</option>
                            {years.map((year) => (
                                <option key={year.yearId} value={year.yearId}>
                                    {year.name}
                                    {year.isCurrent ? " (current)" : ""}
                                </option>
                            ))}
                        </select>
                    </div>

                    {meta && (
                        <span className="rounded-full bg-emerald-100 px-3 py-1.5 text-xs font-semibold text-emerald-700">
                            Existing configuration · last updated by{" "}
                            {meta.updatedByName || "admin"}
                        </span>
                    )}
                    {!meta && selectedYearId && !yearLoading && (
                        <span className="rounded-full bg-amber-100 px-3 py-1.5 text-xs font-semibold text-amber-700">
                            No configuration yet — save one below
                        </span>
                    )}
                </div>
            </SectionCard>

            {!selectedYearId ? (
                <p className="py-10 text-center text-sm text-gray-500">
                    Select an academic year to configure grading.
                </p>
            ) : yearLoading ? (
                <div className="flex items-center justify-center gap-2 py-10 text-sm text-gray-500">
                    <Loader2 className="h-5 w-5 animate-spin text-[#3730A3]" />
                    Loading configuration...
                </div>
            ) : (
                <SectionCard
                    title="Grade Ranges"
                    subtitle="Ranges must cover 0–100 with no gaps or overlaps."
                >
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[640px] text-left">
                            <thead>
                                <tr className="border-b border-indigo-50 text-xs font-semibold uppercase tracking-wide text-gray-400">
                                    <th className="pb-3 pr-4">Grade</th>
                                    <th className="pb-3 pr-4">Min Marks</th>
                                    <th className="pb-3 pr-4">Max Marks</th>
                                    <th className="pb-3 pr-4">Grade Point</th>
                                    <th className="pb-3"> </th>
                                </tr>
                            </thead>
                            <tbody>
                                {grades.map((row, index) => (
                                    <tr
                                        key={index}
                                        className="border-b border-indigo-50 last:border-b-0"
                                    >
                                        <td className="py-3 pr-4">
                                            <input
                                                type="text"
                                                value={row.grade}
                                                onChange={(event) =>
                                                    handleChange(
                                                        index,
                                                        "grade",
                                                        event.target.value
                                                    )
                                                }
                                                placeholder="e.g. A+"
                                                className={`${inputClassName} w-28`}
                                            />
                                        </td>
                                        <td className="py-3 pr-4">
                                            <input
                                                type="number"
                                                min="0"
                                                max="100"
                                                value={row.minMarks}
                                                onChange={(event) =>
                                                    handleChange(
                                                        index,
                                                        "minMarks",
                                                        event.target.value
                                                    )
                                                }
                                                className={`${inputClassName} w-24`}
                                            />
                                        </td>
                                        <td className="py-3 pr-4">
                                            <input
                                                type="number"
                                                min="0"
                                                max="100"
                                                value={row.maxMarks}
                                                onChange={(event) =>
                                                    handleChange(
                                                        index,
                                                        "maxMarks",
                                                        event.target.value
                                                    )
                                                }
                                                className={`${inputClassName} w-24`}
                                            />
                                        </td>
                                        <td className="py-3 pr-4">
                                            <input
                                                type="number"
                                                min="0"
                                                step="0.01"
                                                value={row.gradePoint}
                                                onChange={(event) =>
                                                    handleChange(
                                                        index,
                                                        "gradePoint",
                                                        event.target.value
                                                    )
                                                }
                                                className={`${inputClassName} w-24`}
                                            />
                                        </td>
                                        <td className="py-3">
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    handleRemove(index)
                                                }
                                                title="Remove range"
                                                className="rounded-lg border border-gray-200 p-2 text-gray-500 transition hover:bg-red-50 hover:text-red-600"
                                            >
                                                <Trash2 size={15} />
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    {issues.length > 0 && (
                        <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4">
                            <p className="mb-1 text-sm font-semibold text-amber-800">
                                Fix before saving:
                            </p>
                            <ul className="list-inside list-disc space-y-1 text-sm text-amber-700">
                                {issues.map((issue) => (
                                    <li key={issue}>{issue}</li>
                                ))}
                            </ul>
                        </div>
                    )}

                    <div className="mt-5 flex flex-wrap justify-between gap-3">
                        <button
                            type="button"
                            onClick={handleAdd}
                            className="inline-flex items-center gap-2 rounded-xl border border-gray-300 px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-indigo-50"
                        >
                            <Plus size={16} />
                            Add Range
                        </button>

                        <div className="flex items-center gap-2">
                            <Badge className="bg-indigo-100 text-[#3730A3]">
                                {grades.length} ranges
                            </Badge>
                            <button
                                type="button"
                                onClick={handleSave}
                                disabled={saving || issues.length > 0}
                                className="inline-flex items-center gap-2 rounded-xl bg-[#3730A3] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-800 disabled:cursor-not-allowed disabled:opacity-60"
                            >
                                {saving ? (
                                    <Loader2 size={16} className="animate-spin" />
                                ) : (
                                    <Save size={16} />
                                )}
                                {saving ? "Saving..." : "Save Configuration"}
                            </button>
                        </div>
                    </div>
                </SectionCard>
            )}

            {existingConfigs.length > 0 && (
                <SectionCard
                    title="Configured Academic Years"
                    subtitle="Existing grading configurations."
                >
                    <div className="flex flex-wrap gap-3">
                        {existingConfigs.map((config) => (
                            <button
                                key={config.academicYearId}
                                type="button"
                                onClick={() =>
                                    setSelectedYearId(config.academicYearId)
                                }
                                className={`rounded-xl border px-4 py-2.5 text-sm font-semibold transition ${
                                    config.academicYearId === selectedYearId
                                        ? "border-[#3730A3] bg-indigo-50 text-[#3730A3]"
                                        : "border-gray-200 bg-white text-gray-600 hover:bg-indigo-50"
                                }`}
                            >
                                {config.academicYearName}
                                <span className="ml-2 text-xs font-normal text-gray-400">
                                    {config.grades?.length || 0} grades
                                </span>
                            </button>
                        ))}
                    </div>
                </SectionCard>
            )}
        </div>
    );
}
