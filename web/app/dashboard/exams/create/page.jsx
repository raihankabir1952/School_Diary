"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
    AlertCircle,
    ArrowLeft,
    CalendarDays,
    ClipboardList,
    Loader2,
    Save,
} from "lucide-react";
import { toast } from "sonner";

const API_URL =
  typeof window === "undefined" ? process.env.NEXT_PUBLIC_API_URL : "";
  
const inputClass =
    "w-full rounded-xl border border-indigo-100 bg-[#F8F7FF]/60 px-4 py-2.5 text-sm text-gray-800 outline-none transition placeholder:text-gray-400 focus:border-[#3730A3] focus:bg-white focus:ring-2 focus:ring-indigo-100 disabled:cursor-not-allowed disabled:opacity-60";

const labelClass = "mb-2 block text-sm font-medium text-gray-700";

const primaryButtonClassName =
    "inline-flex items-center justify-center gap-2 rounded-xl bg-[#3730A3] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-800 disabled:cursor-not-allowed disabled:opacity-60";

const secondaryButtonClassName =
    "inline-flex items-center justify-center gap-2 rounded-xl border border-indigo-100 bg-white px-4 py-2.5 text-sm font-semibold text-[#3730A3] transition hover:bg-indigo-50 disabled:cursor-not-allowed disabled:opacity-60";

const CreateExamPage = () => {
    const router = useRouter();

    const [examTypes, setExamTypes] = useState([]);
    const [academicYears, setAcademicYears] = useState([]);
    const [classes, setClasses] = useState([]);
    const [sections, setSections] = useState([]);

    const [form, setForm] = useState({
        name: "",
        examTypeId: "",
        academicYearId: "",
        startDate: "",
        endDate: "",
        description: "",
    });
    const [selected, setSelected] = useState({}); // { classId: Set(sectionId) }

    const [referenceLoading, setReferenceLoading] = useState(true);
    const [referenceError, setReferenceError] = useState(null);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        let cancelled = false;

        const fetchReference = async () => {
            try {
                setReferenceLoading(true);
                setReferenceError(null);

                const [referenceResponse, sectionsResponse] = await Promise.all([
                    fetch(`${API_URL}/api/exams/reference`, {
                        credentials: "include",
                    }),
                    fetch(`${API_URL}/api/academics/sections`, {
                        credentials: "include",
                    }),
                ]);

                const reference = await referenceResponse.json();

                if (!referenceResponse.ok || !reference.success) {
                    throw new Error(
                        reference.message || "Failed to load reference data."
                    );
                }

                if (cancelled) return;

                setExamTypes(reference.data.examTypes || []);
                setAcademicYears(reference.data.academicYears || []);
                setClasses(reference.data.classes || []);

                if (sectionsResponse.ok) {
                    const sectionsResult = await sectionsResponse.json();

                    if (sectionsResult.success) {
                        setSections(sectionsResult.data || []);
                    }
                }
            } catch (error) {
                if (cancelled) return;
                setReferenceError(error.message);
            } finally {
                if (!cancelled) setReferenceLoading(false);
            }
        };

        fetchReference();
        return () => {
            cancelled = true;
        };
    }, []);

    const handleChange = (event) => {
        const { name, value } = event.target;
        setForm((prev) => ({ ...prev, [name]: value }));
    };

    const toggleSection = (classId, sectionId) => {
        setSelected((prev) => {
            const next = {};
            for (const key of Object.keys(prev)) next[key] = new Set(prev[key]);

            if (!next[classId]) next[classId] = new Set();

            if (next[classId].has(sectionId)) {
                next[classId].delete(sectionId);
            } else {
                next[classId].add(sectionId);
            }

            return next;
        });
    };

    const sectionsForClass = (classId) =>
        sections.filter((section) => section.classId === classId);

    const selectedCount = Object.values(selected).reduce(
        (sum, set) => sum + set.size,
        0
    );

    const handleSubmit = async (event) => {
        event.preventDefault();

        if (selectedCount === 0) {
            toast.error("Select at least one Class and Section.");
            return;
        }

        const classSections = [];

        for (const [classId, sectionIds] of Object.entries(selected)) {
            for (const sectionId of sectionIds) {
                classSections.push({ classId, sectionId });
            }
        }

        setLoading(true);

        try {
            const response = await fetch(`${API_URL}/api/exams`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                credentials: "include",
                body: JSON.stringify({ ...form, classSections }),
            });

            const result = await response.json();

            if (!response.ok || !result.success) {
                throw new Error(result.message || "Failed to create exam.");
            }

            toast.success("Exam created successfully!");
            router.push(`/dashboard/exams/${result.data.examId}`);
        } catch (error) {
            toast.error(error.message || "Something went wrong.");
        } finally {
            setLoading(false);
        }
    };

    if (referenceLoading) {
        return (
            <div className="flex min-h-[50vh] flex-col items-center justify-center gap-3 text-sm text-gray-500">
                <Loader2 className="h-6 w-6 animate-spin text-[#3730A3]" />
                <span>Loading reference data...</span>
            </div>
        );
    }

    if (referenceError) {
        return (
            <div className="mx-auto max-w-5xl">
                <div className="flex flex-col items-start gap-4 rounded-2xl border border-red-200 bg-red-50 p-5 text-red-700 sm:flex-row sm:items-center sm:p-6">
                    <AlertCircle className="h-5 w-5 shrink-0" />
                    <div className="min-w-0 flex-1">
                        <h4 className="text-sm font-semibold text-red-800">
                            Failed to load reference data
                        </h4>
                        <p className="mt-1 break-words text-sm leading-relaxed">
                            {referenceError}
                        </p>
                    </div>
                    <button
                        onClick={() => window.location.reload()}
                        className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-red-200 bg-white px-4 py-2.5 text-sm font-semibold text-red-700 transition hover:bg-red-100"
                    >
                        Try again
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="mx-auto max-w-5xl space-y-6">
            <div>
                <Link
                    href="/dashboard/exams"
                    className="mb-4 inline-flex items-center gap-2 text-sm font-medium text-gray-500 transition hover:text-[#3730A3]"
                >
                    <ArrowLeft size={17} />
                    Back to Exams
                </Link>

                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-4">
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-indigo-100 text-[#3730A3] sm:h-14 sm:w-14">
                            <ClipboardList size={27} />
                        </div>
                        <div className="min-w-0">
                            <h1 className="text-2xl font-bold tracking-tight text-[#1F2937] sm:text-3xl">
                                Create Exam
                            </h1>
                            <p className="mt-1.5 text-sm leading-relaxed text-gray-500 sm:text-base">
                                Create one exam across multiple classes and
                                sections.
                            </p>
                        </div>
                    </div>

                    <div className="w-fit rounded-full border border-indigo-100 bg-indigo-50 px-4 py-2 text-xs font-semibold text-[#3730A3]">
                        ADMIN PANEL
                    </div>
                </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
                <section className="rounded-2xl border border-indigo-100/70 bg-white p-5 shadow-sm sm:p-6">
                    <div className="mb-6 flex items-center gap-3 border-b border-indigo-50 pb-5">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-[#3730A3]">
                            <ClipboardList size={20} />
                        </div>
                        <div>
                            <h2 className="font-bold text-[#1F2937]">
                                Exam Information
                            </h2>
                            <p className="text-xs text-gray-500">
                                Basic details of the examination.
                            </p>
                        </div>
                    </div>

                    <div className="space-y-5">
                        <div>
                            <label className={labelClass}>Exam Name *</label>
                            <input
                                type="text"
                                name="name"
                                value={form.name}
                                onChange={handleChange}
                                placeholder="e.g. Half Yearly Examination 2026"
                                className={inputClass}
                                required
                            />
                        </div>

                        <div className="grid gap-5 sm:grid-cols-2">
                            <div>
                                <label className={labelClass}>
                                    Exam Type *
                                </label>
                                <select
                                    name="examTypeId"
                                    value={form.examTypeId}
                                    onChange={handleChange}
                                    className={inputClass}
                                    required
                                >
                                    <option value="">
                                        Select exam type
                                    </option>
                                    {examTypes.map((type) => (
                                        <option
                                            key={type.typeId}
                                            value={type.typeId}
                                        >
                                            {type.name}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label className={labelClass}>
                                    Academic Year *
                                </label>
                                <select
                                    name="academicYearId"
                                    value={form.academicYearId}
                                    onChange={handleChange}
                                    className={inputClass}
                                    required
                                >
                                    <option value="">
                                        Select academic year
                                    </option>
                                    {academicYears.map((year) => (
                                        <option
                                            key={year.yearId}
                                            value={year.yearId}
                                        >
                                            {year.name}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </div>

                        <div className="grid gap-5 sm:grid-cols-2">
                            <div>
                                <label className={labelClass}>
                                    Start Date *
                                </label>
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
                                <label className={labelClass}>
                                    End Date *
                                </label>
                                <input
                                    type="date"
                                    name="endDate"
                                    value={form.endDate}
                                    onChange={handleChange}
                                    min={form.startDate || undefined}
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
                                placeholder="Add notes about this exam..."
                                rows={3}
                                className={`${inputClass} resize-y`}
                            />
                        </div>
                    </div>
                </section>

                <section className="rounded-2xl border border-indigo-100/70 bg-white p-5 shadow-sm sm:p-6">
                    <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-indigo-50 pb-5">
                        <div className="flex items-center gap-3">
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-[#3730A3]">
                                <CalendarDays size={20} />
                            </div>
                            <div>
                                <h2 className="font-bold text-[#1F2937]">
                                    Classes & Sections *
                                </h2>
                                <p className="text-xs leading-relaxed text-gray-500">
                                    Each selected combination gets its own
                                    subject configuration and result.
                                </p>
                            </div>
                        </div>
                        <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-[#3730A3]">
                            {selectedCount} selected
                        </span>
                    </div>

                    {classes.length === 0 ? (
                        <div className="rounded-2xl border border-dashed border-indigo-200 bg-white/70 px-5 py-10 text-center text-sm text-gray-500">
                            No active classes found. Create classes first.
                        </div>
                    ) : (
                        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                            {classes.map((cls) => {
                                const classSections = sectionsForClass(
                                    cls.classId
                                );
                                const chosen = selected[cls.classId];

                                return (
                                    <div
                                        key={cls.classId}
                                        className="rounded-xl border border-indigo-50 bg-[#F8F7FF] p-4"
                                    >
                                        <p className="mb-3 text-sm font-semibold text-gray-800">
                                            {cls.name}
                                        </p>

                                        {classSections.length === 0 ? (
                                            <p className="text-xs text-gray-400">
                                                No sections available.
                                            </p>
                                        ) : (
                                            <div className="flex flex-wrap gap-2">
                                                {classSections.map(
                                                    (section) => {
                                                        const active =
                                                            chosen?.has(
                                                                section.sectionId
                                                            );

                                                        return (
                                                            <button
                                                                key={
                                                                    section.sectionId
                                                                }
                                                                type="button"
                                                                onClick={() =>
                                                                    toggleSection(
                                                                        cls.classId,
                                                                        section.sectionId
                                                                    )
                                                                }
                                                                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                                                                    active
                                                                        ? "bg-[#3730A3] text-white shadow-sm"
                                                                        : "border border-indigo-100 bg-white text-[#3730A3] hover:bg-indigo-50"
                                                                }`}
                                                            >
                                                                {section.name}
                                                            </button>
                                                        );
                                                    }
                                                )}
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </section>

                <div className="flex flex-col-reverse gap-3 rounded-2xl border border-indigo-100/70 bg-white p-5 shadow-sm sm:flex-row sm:justify-end sm:p-6">
                    <Link
                        href="/dashboard/exams"
                        className={`${secondaryButtonClassName} w-full sm:w-auto`}
                    >
                        Cancel
                    </Link>

                    <button
                        type="submit"
                        disabled={loading}
                        className={`${primaryButtonClassName} w-full sm:w-auto`}
                    >
                        {loading ? (
                            <Loader2 size={18} className="animate-spin" />
                        ) : (
                            <Save size={18} />
                        )}
                        {loading ? "Creating..." : "Create Exam"}
                    </button>
                </div>
            </form>
        </div>
    );
};

export default CreateExamPage;
