
"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
    ArrowLeft,
    Bell,
    CalendarDays,
    FileText,
    Loader2,
    Send,
} from "lucide-react";
import { toast } from "sonner";

const API_URL =
  typeof window === "undefined" ? process.env.NEXT_PUBLIC_API_URL : "";
  
const inputClassName =
    "w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm text-gray-700 outline-none transition focus:border-[#3730A3] focus:ring-2 focus:ring-indigo-100";

export default function CreateNoticePage() {
    const router = useRouter();

    const [formData, setFormData] = useState({
        title: "",
        description: "",
        category: "GENERAL",
        priority: "NORMAL",
        expiryDate: "",
    });

    const [loading, setLoading] = useState(false);

    const handleChange = (e) => {
        const { name, value } = e.target;

        setFormData((previous) => ({
            ...previous,
            [name]: value,
        }));
    };

    const handleSubmit = async (status) => {
        if (!formData.title.trim()) {
            return toast.error("Please enter notice title.");
        }

        if (!formData.description.trim()) {
            return toast.error("Please enter notice description.");
        }

        try {
            setLoading(true);

            const response = await fetch(`${API_URL}/api/notices`, {
                method: "POST",
                credentials: "include",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    ...formData,
                    title: formData.title.trim(),
                    description: formData.description.trim(),
                    expiryDate: formData.expiryDate || null,
                    status,
                }),
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.message || "Failed to create notice.");
            }

            toast.success(
                status === "PUBLISHED"
                    ? "Notice published successfully."
                    : "Notice saved as draft."
            );

            router.push("/dashboard/notices");
            router.refresh();
        } catch (error) {
            toast.error(error.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="mx-auto max-w-5xl space-y-7">

            {/* Header */}
            <div>
                <Link
                    href="/dashboard/notices"
                    className="inline-flex items-center gap-2 text-sm font-medium text-gray-500 transition hover:text-[#3730A3]"
                >
                    <ArrowLeft size={17} />
                    Back to Notices
                </Link>

                <div className="mt-5 flex items-center gap-3">
                    <div className="rounded-xl bg-indigo-100 p-3 text-[#3730A3]">
                        <Bell size={24} />
                    </div>

                    <div>
                        <h1 className="text-2xl font-bold text-gray-900 sm:text-3xl">
                            Create Notice
                        </h1>

                        <p className="mt-1 text-sm text-gray-500">
                            Write and publish a new school announcement.
                        </p>
                    </div>
                </div>
            </div>

            {/* Form */}
            <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
                <div className="border-b border-gray-100 px-6 py-5">
                    <div className="flex items-center gap-2">
                        <FileText size={19} className="text-[#3730A3]" />
                        <h2 className="font-bold text-gray-900">
                            Notice Information
                        </h2>
                    </div>

                    <p className="mt-1 text-sm text-gray-500">
                        Provide the necessary information for this notice.
                    </p>
                </div>

                <div className="space-y-6 p-6">

                    {/* Title */}
                    <div>
                        <label className="mb-2 block text-sm font-semibold text-gray-700">
                            Notice Title <span className="text-red-500">*</span>
                        </label>

                        <input
                            type="text"
                            name="title"
                            value={formData.title}
                            onChange={handleChange}
                            placeholder="Enter notice title"
                            maxLength={150}
                            className={inputClassName}
                        />

                        <p className="mt-1 text-right text-xs text-gray-400">
                            {formData.title.length}/150
                        </p>
                    </div>

                    {/* Description */}
                    <div>
                        <label className="mb-2 block text-sm font-semibold text-gray-700">
                            Description <span className="text-red-500">*</span>
                        </label>

                        <textarea
                            name="description"
                            value={formData.description}
                            onChange={handleChange}
                            placeholder="Write the full notice details here..."
                            rows={8}
                            className={`${inputClassName} resize-y`}
                        />
                    </div>

                    {/* Category and Priority */}
                    <div className="grid gap-5 md:grid-cols-2">
                        <div>
                            <label className="mb-2 block text-sm font-semibold text-gray-700">
                                Category <span className="text-red-500">*</span>
                            </label>

                            <select
                                name="category"
                                value={formData.category}
                                onChange={handleChange}
                                className={inputClassName}
                            >
                                <option value="GENERAL">General</option>
                                <option value="ACADEMIC">Academic</option>
                                <option value="EXAM">Exam</option>
                                <option value="EVENT">Event</option>
                            </select>
                        </div>

                        <div>
                            <label className="mb-2 block text-sm font-semibold text-gray-700">
                                Priority
                            </label>

                            <select
                                name="priority"
                                value={formData.priority}
                                onChange={handleChange}
                                className={inputClassName}
                            >
                                <option value="NORMAL">Normal</option>
                                <option value="IMPORTANT">Important</option>
                            </select>
                        </div>
                    </div>

                    {/* Expiry Date */}
                    <div>
                        <label className="mb-2 flex items-center gap-2 text-sm font-semibold text-gray-700">
                            <CalendarDays size={17} />
                            Expiry Date (Optional)
                        </label>

                        <input
                            type="date"
                            name="expiryDate"
                            value={formData.expiryDate}
                            onChange={handleChange}
                            min={new Date().toLocaleDateString("en-CA")}
                            className={inputClassName}
                        />

                        <p className="mt-2 text-xs text-gray-400">
                            The notice will automatically stop appearing publicly after this date.
                        </p>
                    </div>

                    {/* Preview */}
                    <div className="rounded-xl border border-indigo-100 bg-[#F8F7FF] p-5">
                        <p className="text-xs font-bold uppercase tracking-wider text-[#3730A3]">
                            Notice Preview
                        </p>

                        <h3 className="mt-3 text-lg font-bold text-gray-900">
                            {formData.title || "Your notice title will appear here"}
                        </h3>

                        <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-gray-600">
                            {formData.description ||
                                "Your notice description will appear here."}
                        </p>

                        <div className="mt-4 flex flex-wrap gap-2">
                            <span className="rounded-full bg-indigo-100 px-3 py-1 text-xs font-semibold text-indigo-700">
                                {formData.category}
                            </span>

                            <span
                                className={`rounded-full px-3 py-1 text-xs font-semibold ${
                                    formData.priority === "IMPORTANT"
                                        ? "bg-amber-100 text-amber-700"
                                        : "bg-gray-100 text-gray-600"
                                }`}
                            >
                                {formData.priority}
                            </span>
                        </div>
                    </div>

                    {/* Actions */}
                    <div className="flex flex-col-reverse justify-end gap-3 border-t border-gray-100 pt-6 sm:flex-row">
                        <Link
                            href="/dashboard/notices"
                            className="rounded-xl border border-gray-300 px-6 py-3 text-center text-sm font-semibold text-gray-600 transition hover:bg-gray-50"
                        >
                            Cancel
                        </Link>

                        <button
                            type="button"
                            onClick={() => handleSubmit("DRAFT")}
                            disabled={loading}
                            className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#3730A3] px-6 py-3 text-sm font-semibold text-[#3730A3] transition hover:bg-indigo-50 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                            {loading && <Loader2 size={17} className="animate-spin" />}
                            Save as Draft
                        </button>

                        <button
                            type="button"
                            onClick={() => handleSubmit("PUBLISHED")}
                            disabled={loading}
                            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#3730A3] px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-800 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                            {loading ? (
                                <Loader2 size={17} className="animate-spin" />
                            ) : (
                                <Send size={17} />
                            )}
                            Publish Notice
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
