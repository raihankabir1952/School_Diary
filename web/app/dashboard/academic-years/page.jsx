"use client";

import { useEffect, useState } from "react";
import {
    AlertCircle,
    Ban,
    CalendarDays,
    CircleCheck,
    Loader2,
    Pencil,
    RotateCcw,
    Save,
    Star,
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

// Format Date For Display (same as Student Profile page)
const formatDate = (date) => {
    if (!date) return "Not provided";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) return "Not provided";

    return parsedDate.toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "long",
        year: "numeric",
        timeZone: "UTC",
    });
};

// Convert a stored date to the value format of <input type="date">
const toDateInputValue = (date) => {
    if (!date) return "";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) return "";

    return parsedDate.toISOString().slice(0, 10);
};

// Status Badge Colors
const statusStyles = {
    ACTIVE: "bg-emerald-100 text-emerald-700",
    INACTIVE: "bg-red-100 text-red-700",
};

const initialForm = { name: "", startDate: "", endDate: "" };

export default function AcademicYearsPage() {
    const [years, setYears] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const [form, setForm] = useState(initialForm);
    const [editingYearId, setEditingYearId] = useState(null);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [actionYearId, setActionYearId] = useState(null);

    const [reloadKey, setReloadKey] = useState(0);
    const reloadYears = () => setReloadKey((k) => k + 1);

    useEffect(() => {
        let cancelled = false;

        const fetchYears = async () => {
            try {
                setLoading(true);
                setError(null);

                const response = await fetch(`${API_URL}/api/academics/years?includeInactive=true`, {
                    credentials: "include",
                });

                const result = await response.json();

                if (!response.ok) {
                    throw new Error(result.message || "Failed to fetch academic years.");
                }

                if (!cancelled) setYears(result.data || []);
            } catch (err) {
                if (cancelled) return;
                setError(err.message);
                toast.error(err.message);
            } finally {
                if (!cancelled) setLoading(false);
            }
        };

        fetchYears();

        return () => {
            cancelled = true;
        };
    }, [reloadKey]);

    const handleChange = (field) => (e) => {
        setForm((prev) => ({ ...prev, [field]: e.target.value }));
    };

    const resetForm = () => {
        setForm(initialForm);
        setEditingYearId(null);
    };

    // Create / Update Academic Year
    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!/^\d{4}-\d{4}$/.test(form.name.trim())) {
            return toast.error("Academic year must be in YYYY-YYYY format.");
        }

        try {
            setIsSubmitting(true);

            const isEditing = Boolean(editingYearId);
            const response = await fetch(
                isEditing
                    ? `${API_URL}/api/academics/years/${editingYearId}`
                    : `${API_URL}/api/academics/years`,
                {
                    method: isEditing ? "PATCH" : "POST",
                    credentials: "include",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        name: form.name.trim(),
                        startDate: form.startDate || null,
                        endDate: form.endDate || null,
                    }),
                }
            );

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.message || "Failed to save academic year.");
            }

            toast.success(
                isEditing
                    ? "Academic year updated successfully."
                    : "Academic year created successfully."
            );
            resetForm();
            reloadYears();
        } catch (err) {
            toast.error(err.message);
        } finally {
            setIsSubmitting(false);
        }
    };

    // Start Editing A Year
    const handleEdit = (year) => {
        setEditingYearId(year.yearId);
        setForm({
            name: year.name || "",
            startDate: toDateInputValue(year.startDate),
            endDate: toDateInputValue(year.endDate),
        });
    };

    // Set As Current Academic Year
    const handleSetCurrent = async (year) => {
        try {
            setActionYearId(year.yearId);

            const response = await fetch(
                `${API_URL}/api/academics/years/${year.yearId}/set-current`,
                { method: "POST", credentials: "include" }
            );

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.message || "Failed to set current academic year.");
            }

            toast.success(`${year.name} is now the current academic year.`);
            reloadYears();
        } catch (err) {
            toast.error(err.message);
        } finally {
            setActionYearId(null);
        }
    };

    // Activate / Deactivate
    const handleToggleStatus = async (year) => {
        const nextStatus = year.status === "ACTIVE" ? "INACTIVE" : "ACTIVE";

        try {
            setActionYearId(year.yearId);

            const response = await fetch(
                `${API_URL}/api/academics/years/${year.yearId}/status`,
                {
                    method: "PATCH",
                    credentials: "include",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ status: nextStatus }),
                }
            );

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.message || "Failed to update academic year status.");
            }

            toast.success(
                nextStatus === "ACTIVE"
                    ? "Academic year activated successfully."
                    : "Academic year deactivated successfully."
            );
            reloadYears();
        } catch (err) {
            toast.error(err.message);
        } finally {
            setActionYearId(null);
        }
    };

    return (
        <div className="space-y-6">
            {/* Page Header */}
            <div>
                <h2 className="text-2xl font-bold tracking-tight text-[#1F2937] sm:text-3xl">
                    Academic Years
                </h2>
                <p className="mt-1.5 text-sm leading-relaxed text-gray-500 sm:text-base">
                    Manage academic years and choose the current year for new registrations.
                </p>
            </div>

            {/* Create / Edit Form */}
            <SectionCard
                title={editingYearId ? "Edit Academic Year" : "Create Academic Year"}
                subtitle="Format must be YYYY-YYYY (for example, 2026-2027)."
            >
                <form onSubmit={handleSubmit} className="grid gap-5 md:grid-cols-3">
                    <div>
                        <label className="mb-2 flex items-center gap-2 text-sm font-medium text-gray-700">
                            <CalendarDays className="h-4 w-4 text-[#3730A3]" />
                            Academic Year <span className="text-red-600">*</span>
                        </label>
                        <input
                            type="text"
                            value={form.name}
                            onChange={handleChange("name")}
                            placeholder="Example: 2026-2027"
                            required
                            pattern="\d{4}-\d{4}"
                            title="Academic year must be in YYYY-YYYY format"
                            className={inputClassName}
                        />
                    </div>

                    <div>
                        <label className="mb-2 block text-sm font-medium text-gray-700">
                            Start Date
                        </label>
                        <input
                            type="date"
                            value={form.startDate}
                            onChange={handleChange("startDate")}
                            className={inputClassName}
                        />
                    </div>

                    <div>
                        <label className="mb-2 block text-sm font-medium text-gray-700">
                            End Date
                        </label>
                        <input
                            type="date"
                            value={form.endDate}
                            onChange={handleChange("endDate")}
                            className={inputClassName}
                        />
                    </div>

                    <div className="flex flex-col gap-3 sm:flex-row md:col-span-3">
                        <button
                            type="submit"
                            disabled={isSubmitting}
                            className={`${primaryButtonClassName} w-full sm:w-auto`}
                        >
                            {isSubmitting ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                            ) : editingYearId ? (
                                <Save className="h-4 w-4" />
                            ) : (
                                <CalendarDays className="h-4 w-4" />
                            )}
                            {editingYearId ? "Save Changes" : "Create Academic Year"}
                        </button>

                        {editingYearId && (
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

            {/* Academic Years Table */}
            <SectionCard
                title="Academic Years"
                subtitle={loading ? "Loading academic years..." : `${years.length} academic year${years.length === 1 ? "" : "s"}`}
            >
                {loading ? (
                    <div className="flex flex-col items-center justify-center gap-3 py-12 text-sm text-gray-500">
                        <Loader2 className="h-6 w-6 animate-spin text-[#3730A3]" />
                        <span>Loading academic years...</span>
                    </div>
                ) : error ? (
                    <div className="flex flex-col items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-700 sm:flex-row sm:items-center sm:p-6">
                        <AlertCircle className="h-5 w-5 shrink-0" />
                        <p className="break-words">{error}</p>
                    </div>
                ) : years.length === 0 ? (
                    <div className="flex flex-col items-center rounded-2xl border border-dashed border-indigo-200 bg-white/70 px-5 py-10 text-center">
                        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-indigo-100 text-[#3730A3]">
                            <CalendarDays size={22} />
                        </div>
                        <h4 className="mt-4 text-sm font-semibold text-[#1F2937]">
                            No academic years yet
                        </h4>
                        <p className="mt-1 max-w-md text-sm leading-relaxed text-gray-500">
                            Create the first academic year above to get started.
                        </p>
                    </div>
                ) : (
                    <div className="overflow-x-auto rounded-xl border border-indigo-100/70">
                        <table className="w-full min-w-[760px] text-left text-sm">
                            <thead className="bg-[#F8F7FF] text-xs uppercase tracking-wide text-gray-500">
                                <tr>
                                    <th className="px-4 py-3 font-semibold">Academic Year</th>
                                    <th className="px-4 py-3 font-semibold">Start Date</th>
                                    <th className="px-4 py-3 font-semibold">End Date</th>
                                    <th className="px-4 py-3 font-semibold">Status</th>
                                    <th className="px-4 py-3 font-semibold">Current</th>
                                    <th className="px-4 py-3 font-semibold">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-indigo-50">
                                {years.map((year) => (
                                    <tr key={year.yearId} className="transition hover:bg-indigo-50/30">
                                        <td className="whitespace-nowrap px-4 py-3 align-middle font-semibold text-gray-800">
                                            {year.name}
                                        </td>
                                        <td className="whitespace-nowrap px-4 py-3 align-middle text-gray-600">
                                            {formatDate(year.startDate)}
                                        </td>
                                        <td className="whitespace-nowrap px-4 py-3 align-middle text-gray-600">
                                            {formatDate(year.endDate)}
                                        </td>
                                        <td className="whitespace-nowrap px-4 py-3 align-middle">
                                            <Badge className={statusStyles[year.status] || "bg-gray-100 text-gray-600"}>
                                                {year.status || "Not provided"}
                                            </Badge>
                                        </td>
                                        <td className="whitespace-nowrap px-4 py-3 align-middle">
                                            {year.isCurrent ? (
                                                <Badge className="bg-indigo-100 text-[#3730A3]">
                                                    <Star size={12} className="mr-1" />
                                                    Current
                                                </Badge>
                                            ) : (
                                                <span className="text-sm text-gray-400">—</span>
                                            )}
                                        </td>
                                        <td className="whitespace-nowrap px-4 py-3 align-middle">
                                            <div className="flex items-center gap-1">
                                                {!year.isCurrent && (
                                                    <button
                                                        type="button"
                                                        onClick={() => handleSetCurrent(year)}
                                                        disabled={actionYearId === year.yearId || year.status !== "ACTIVE"}
                                                        title="Set as Current Year"
                                                        className="rounded-lg p-2 text-[#3730A3] transition hover:bg-indigo-50 disabled:cursor-not-allowed disabled:opacity-40"
                                                    >
                                                        {actionYearId === year.yearId ? (
                                                            <Loader2 size={18} className="animate-spin" />
                                                        ) : (
                                                            <Star size={18} />
                                                        )}
                                                    </button>
                                                )}
                                                <button
                                                    type="button"
                                                    onClick={() => handleEdit(year)}
                                                    aria-label={`Edit ${year.name}`}
                                                    title="Edit"
                                                    className="rounded-lg p-2 text-[#3730A3] transition hover:bg-indigo-50"
                                                >
                                                    <Pencil size={18} />
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => handleToggleStatus(year)}
                                                    disabled={actionYearId === year.yearId}
                                                    aria-label={`${year.status === "ACTIVE" ? "Deactivate" : "Activate"} ${year.name}`}
                                                    title={year.status === "ACTIVE" ? "Deactivate" : "Activate"}
                                                    className={`rounded-lg p-2 transition disabled:cursor-not-allowed disabled:opacity-40 ${
                                                        year.status === "ACTIVE"
                                                            ? "text-red-600 hover:bg-red-50"
                                                            : "text-emerald-600 hover:bg-emerald-50"
                                                    }`}
                                                >
                                                    {actionYearId === year.yearId ? (
                                                        <Loader2 size={18} className="animate-spin" />
                                                    ) : year.status === "ACTIVE" ? (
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
                        onClick={reloadYears}
                        className={`${secondaryButtonClassName} w-full sm:w-auto`}
                    >
                        <RotateCcw className="h-4 w-4" />
                        Refresh
                    </button>
                </div>
            </SectionCard>
        </div>
    );
}
