
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
    CalendarDays,
    Clock,
    MapPin,
    Pencil,
    Send,
    XCircle,
    Loader2,
    Trophy,
    Trash2,
    ImagePlus,
    Image as ImageIcon,
} from "lucide-react";
import { toast } from "sonner";
import { uploadImage } from "@/lib/uploadImage";
import {
    EmptyState,
    LoadingState,
    PageHeader,
} from "@/components/dashboard/widgets";

const API_URL = 
typeof window === "undefined" ? process.env.NEXT_PUBLIC_API_URL : "";
const initialForm = {
    title: "",
    category: "SPORTS",
    description: "",
    activityDate: "",
    startTime: "",
    endTime: "",
    venue: "",
    image: "",
};

const getDateValue = (date) => {
    if (!date) return "";
    return String(date).slice(0, 10);
};

export default function AdminActivitiesPage() {
    const [activities, setActivities] = useState([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [uploading, setUploading] = useState(false);
    const [deletingId, setDeletingId] = useState(null);
    const [selectedActivity, setSelectedActivity] = useState(null);
    const [form, setForm] = useState(initialForm);
    const [imagePreview, setImagePreview] = useState("");

    // Fetch Activities
    const fetchActivities = async () => {
        try {
            setLoading(true);

            const response = await fetch(`${API_URL}/api/activities`, {
                credentials: "include",
            });

            const result = await response.json();

            if (!response.ok || !result.success) {
                throw new Error(result.message || "Failed to load activities.");
            }

            setActivities(result.data || []);
        } catch (error) {
            toast.error(error.message);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        const timer = setTimeout(fetchActivities, 0);
        return () => clearTimeout(timer);
    }, []);

    // Revoke temporary preview URLs
    useEffect(() => {
        return () => {
            if (imagePreview?.startsWith("blob:")) {
                URL.revokeObjectURL(imagePreview);
            }
        };
    }, [imagePreview]);

    // Reset Edit Form
    const resetForm = () => {
        setSelectedActivity(null);
        setForm(initialForm);
        setImagePreview("");
    };

    // Edit Activity
    const handleEdit = (activity) => {
        setSelectedActivity(activity);

        setForm({
            title: activity.title || "",
            category: activity.category || "SPORTS",
            description: activity.description || "",
            activityDate: getDateValue(activity.activityDate),
            startTime: activity.startTime || "",
            endTime: activity.endTime || "",
            venue: activity.venue || "",
            image: activity.image || "",
        });

        setImagePreview(activity.image || "");

        window.scrollTo({
            top: 0,
            behavior: "smooth",
        });
    };

    // Handle Input
    const handleChange = (e) => {
        const { name, value } = e.target;

        setForm((prev) => ({
            ...prev,
            [name]: value,
        }));
    };

    // Handle Image Upload
    const handleImageChange = async (e) => {
        const file = e.target.files?.[0];

        if (!file) return;

        const allowedTypes = [
            "image/jpeg",
            "image/png",
            "image/webp",
        ];

        if (!allowedTypes.includes(file.type)) {
            toast.error("Only JPG, PNG, and WEBP images are allowed.");
            e.target.value = "";
            return;
        }

        if (file.size > 5 * 1024 * 1024) {
            toast.error("Image size cannot exceed 5 MB.");
            e.target.value = "";
            return;
        }

        const previewUrl = URL.createObjectURL(file);
        setImagePreview(previewUrl);

        try {
            setUploading(true);

            const imageUrl = await uploadImage(file);

            setForm((prev) => ({
                ...prev,
                image: imageUrl,
            }));

            setImagePreview(imageUrl);

            toast.success("Activity image uploaded successfully!");
        } catch (error) {
            toast.error(error.message || "Image upload failed.");

            setImagePreview(form.image || "");
        } finally {
            setUploading(false);
            e.target.value = "";
        }
    };

    // Remove Image
    const handleRemoveImage = () => {
        setForm((prev) => ({
            ...prev,
            image: "",
        }));

        setImagePreview("");
    };

    // Update Activity
    const handleUpdate = async (e) => {
        e.preventDefault();

        if (uploading) {
            toast.error("Please wait until image upload finishes.");
            return;
        }

        try {
            setSaving(true);

            const response = await fetch(
                `${API_URL}/api/activities/${selectedActivity._id}`,
                {
                    method: "PATCH",
                    credentials: "include",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify(form),
                }
            );

            const result = await response.json();

            if (!response.ok || !result.success) {
                throw new Error(result.message || "Failed to update activity.");
            }

            toast.success("Activity updated successfully!");

            resetForm();
            await fetchActivities();
        } catch (error) {
            toast.error(error.message);
        } finally {
            setSaving(false);
        }
    };

    // Publish Activity
    const handlePublish = async (id) => {
        if (!window.confirm("Are you sure you want to publish this activity?")) {
            return;
        }

        try {
            const response = await fetch(`${API_URL}/api/activities/${id}`, {
                method: "PATCH",
                credentials: "include",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    status: "PUBLISHED",
                }),
            });

            const result = await response.json();

            if (!response.ok || !result.success) {
                throw new Error(result.message || "Failed to publish activity.");
            }

            toast.success("Activity published successfully!");
            fetchActivities();
        } catch (error) {
            toast.error(error.message);
        }
    };

    // Cancel Activity
    const handleCancel = async (id) => {
        if (!window.confirm("Are you sure you want to cancel this activity?")) {
            return;
        }

        try {
            const response = await fetch(
                `${API_URL}/api/activities/${id}/cancel`,
                {
                    method: "PATCH",
                    credentials: "include",
                }
            );

            const result = await response.json();

            if (!response.ok || !result.success) {
                throw new Error(result.message || "Failed to cancel activity.");
            }

            toast.success("Activity cancelled successfully!");
            fetchActivities();
        } catch (error) {
            toast.error(error.message);
        }
    };

    // Delete Activity
    const handleDelete = async (activity) => {
        const confirmed = window.confirm(
            `Are you sure you want to permanently delete "${activity.title}"?`
        );

        if (!confirmed) return;

        try {
            setDeletingId(activity._id);

            const response = await fetch(
                `${API_URL}/api/activities/${activity._id}`,
                {
                    method: "DELETE",
                    credentials: "include",
                }
            );

            const result = await response.json();

            if (!response.ok || !result.success) {
                throw new Error(result.message || "Failed to delete activity.");
            }

            toast.success("Activity deleted successfully!");

            if (selectedActivity?._id === activity._id) {
                resetForm();
            }

            await fetchActivities();
        } catch (error) {
            toast.error(error.message);
        } finally {
            setDeletingId(null);
        }
    };

    // Status Style
    const getStatusStyle = (status) => {
        if (status === "PUBLISHED") return "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-100";
        if (status === "CANCELLED") return "bg-red-50 text-red-700 ring-1 ring-inset ring-red-100";
        return "bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-100";
    };

    const fieldClassName =
        "w-full rounded-xl border border-[#E2DEF3] bg-white px-3.5 py-2.5 text-sm text-[#111827] outline-none transition placeholder:text-gray-400 focus:border-[#3730A3] focus:ring-4 focus:ring-indigo-100/70";

    return (
        <div className="space-y-6">
            <PageHeader
                eyebrow="School life"
                title="Activities Management"
                subtitle="View and manage all school activities."
                icon={Trophy}
                actions={
                    <Link
                        href="/dashboard/activities/create"
                        className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#3730A3] px-4 py-2.5 text-sm font-semibold text-white shadow-[0_10px_24px_-14px_rgba(55,48,163,0.65)] transition hover:bg-[#2E2A8B] sm:w-fit"
                    >
                        <ImagePlus size={16} />
                        Create Activity
                    </Link>
                }
            />

            {/* Edit Form */}
            {selectedActivity && (
                <div className="rounded-2xl border border-[#E8E5F6] bg-white p-5 shadow-[0_1px_2px_rgba(17,24,39,0.04),0_24px_50px_-40px_rgba(55,48,163,0.4)] sm:p-6">
                    <div className="mb-5 flex items-center justify-between gap-3">
                        <div>
                            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#5B54B3]">
                                Editing
                            </p>
                            <h2 className="mt-1 text-lg font-semibold tracking-tight text-[#111827]">
                                Edit Activity
                            </h2>
                        </div>

                        <button
                            type="button"
                            onClick={resetForm}
                            className="rounded-lg p-2 text-gray-400 transition hover:bg-[#F8F7FF] hover:text-[#3730A3]"
                            aria-label="Close edit form"
                        >
                            <XCircle size={20} />
                        </button>
                    </div>

                    <form onSubmit={handleUpdate} className="space-y-5">
                        <div className="grid gap-4 md:grid-cols-2">
                            <div>
                                <label className="mb-1.5 block text-xs font-semibold text-gray-600">
                                    Activity Title
                                </label>
                                <input
                                    name="title"
                                    value={form.title}
                                    onChange={handleChange}
                                    required
                                    className={fieldClassName}
                                />
                            </div>

                            <div>
                                <label className="mb-1.5 block text-xs font-semibold text-gray-600">
                                    Category
                                </label>
                                <select
                                    name="category"
                                    value={form.category}
                                    onChange={handleChange}
                                    className={fieldClassName}
                                >
                                    <option value="SPORTS">Sports</option>
                                    <option value="CULTURAL">Cultural</option>
                                    <option value="ACADEMIC">Academic</option>
                                    <option value="OTHERS">Others</option>
                                </select>
                            </div>

                            <div>
                                <label className="mb-1.5 block text-xs font-semibold text-gray-600">
                                    Activity Date
                                </label>
                                <input
                                    type="date"
                                    name="activityDate"
                                    value={form.activityDate}
                                    onChange={handleChange}
                                    required
                                    className={fieldClassName}
                                />
                            </div>

                            <div>
                                <label className="mb-1.5 block text-xs font-semibold text-gray-600">
                                    Venue
                                </label>
                                <input
                                    name="venue"
                                    value={form.venue}
                                    onChange={handleChange}
                                    required
                                    className={fieldClassName}
                                />
                            </div>

                            <div>
                                <label className="mb-1.5 block text-xs font-semibold text-gray-600">
                                    Start Time
                                </label>
                                <input
                                    type="time"
                                    name="startTime"
                                    value={form.startTime}
                                    onChange={handleChange}
                                    required
                                    className={fieldClassName}
                                />
                            </div>

                            <div>
                                <label className="mb-1.5 block text-xs font-semibold text-gray-600">
                                    End Time
                                </label>
                                <input
                                    type="time"
                                    name="endTime"
                                    value={form.endTime}
                                    onChange={handleChange}
                                    required
                                    className={fieldClassName}
                                />
                            </div>
                        </div>

                        {/* Activity Image */}
                        <div>
                            <label className="mb-2 block text-xs font-semibold text-gray-600">
                                Activity Image
                            </label>

                            {imagePreview ? (
                                <div className="relative w-full max-w-md overflow-hidden rounded-xl border border-[#E8E5F6] bg-[#F8F7FF]">
                                    <img
                                        src={imagePreview}
                                        alt="Activity preview"
                                        className="h-52 w-full object-cover"
                                    />

                                    <button
                                        type="button"
                                        onClick={handleRemoveImage}
                                        disabled={uploading}
                                        className="absolute right-3 top-3 rounded-full bg-red-600 p-2 text-white shadow hover:bg-red-700 disabled:opacity-50"
                                        title="Remove image"
                                    >
                                        <XCircle size={18} />
                                    </button>

                                    {uploading && (
                                        <div className="absolute inset-0 flex items-center justify-center bg-black/50 text-white">
                                            <Loader2 className="mr-2 animate-spin" size={22} />
                                            Uploading image...
                                        </div>
                                    )}
                                </div>
                            ) : (
                                <label className="flex h-44 w-full max-w-md cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-[#D8D3EF] bg-[#FCFBFF] transition hover:border-indigo-300 hover:bg-indigo-50/50">
                                    {uploading ? (
                                        <Loader2 className="mb-2 animate-spin text-[#3730A3]" size={30} />
                                    ) : (
                                        <ImagePlus className="mb-2 text-indigo-300" size={32} />
                                    )}

                                    <span className="text-sm font-medium text-gray-600">
                                        {uploading ? "Uploading..." : "Choose Activity Image"}
                                    </span>

                                    <span className="mt-1 text-xs text-gray-400">
                                        JPG, PNG, WEBP (Maximum 5 MB)
                                    </span>

                                    <input
                                        type="file"
                                        accept="image/jpeg,image/png,image/webp"
                                        onChange={handleImageChange}
                                        disabled={uploading}
                                        className="hidden"
                                    />
                                </label>
                            )}

                            {imagePreview && !uploading && (
                                <label className="mt-3 inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#E2DEF3] bg-white px-4 py-2 text-sm font-medium text-gray-700 transition hover:bg-[#F5F3FF]">
                                    <ImageIcon size={16} />
                                    Change Image
                                    <input
                                        type="file"
                                        accept="image/jpeg,image/png,image/webp"
                                        onChange={handleImageChange}
                                        className="hidden"
                                    />
                                </label>
                            )}
                        </div>

                        <div>
                            <label className="mb-1.5 block text-xs font-semibold text-gray-600">
                                Description
                            </label>
                            <textarea
                                name="description"
                                value={form.description}
                                onChange={handleChange}
                                rows={4}
                                required
                                className={fieldClassName}
                            />
                        </div>

                        <button
                            type="submit"
                            disabled={saving || uploading}
                            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#3730A3] px-5 py-2.5 text-sm font-semibold text-white shadow-[0_10px_24px_-14px_rgba(55,48,163,0.65)] transition hover:bg-[#2E2A8B] disabled:cursor-not-allowed disabled:opacity-60"
                        >
                            {saving
                                ? "Updating..."
                                : uploading
                                  ? "Uploading Image..."
                                  : "Update Activity"}
                        </button>
                    </form>
                </div>
            )}

            {/* Activities List */}
            {loading ? (
                <LoadingState label="Loading activities..." />
            ) : activities.length === 0 ? (
                <EmptyState
                    icon={Trophy}
                    title="No Activities Found"
                    description="No school activities have been created yet."
                />
            ) : (
                <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
                    {activities.map((activity) => (
                        <div
                            key={activity._id}
                            className="overflow-hidden rounded-2xl border border-[#E8E5F6] bg-white shadow-[0_1px_2px_rgba(17,24,39,0.04),0_24px_50px_-40px_rgba(55,48,163,0.4)] transition hover:border-[#D7D2EF]"
                        >
                            <div className="flex h-40 items-center justify-center overflow-hidden bg-indigo-50">
                                {activity.image ? (
                                    <img
                                        src={activity.image}
                                        alt={activity.title}
                                        className="h-full w-full object-cover"
                                    />
                                ) : (
                                    <Trophy size={42} className="text-[#3730A3]/50" />
                                )}
                            </div>

                            <div className="space-y-3 p-5">
                                <div className="flex items-start justify-between gap-3">
                                    <h2 className="font-semibold text-[#111827]">
                                        {activity.title}
                                    </h2>

                                    <span
                                        className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold ${getStatusStyle(
                                            activity.status
                                        )}`}
                                    >
                                        {activity.status}
                                    </span>
                                </div>

                                <p className="text-sm leading-relaxed text-[#6B7280]">
                                    {activity.description}
                                </p>

                                <div className="space-y-2 text-sm text-gray-600">
                                    <p className="flex items-center gap-2">
                                        <CalendarDays size={16} className="text-[#3730A3]" />
                                        {getDateValue(activity.activityDate)}
                                    </p>

                                    <p className="flex items-center gap-2">
                                        <Clock size={16} className="text-[#3730A3]" />
                                        {activity.startTime} - {activity.endTime}
                                    </p>

                                    <p className="flex items-center gap-2">
                                        <MapPin size={16} className="text-[#3730A3]" />
                                        {activity.venue}
                                    </p>

                                    <p className="text-xs text-gray-400">
                                        Created by: {activity.coordinatorName || "Admin"}
                                    </p>
                                </div>

                                <div className="flex flex-wrap gap-2 border-t border-[#F0EEF9] pt-4">
                                    {activity.status !== "CANCELLED" && (
                                        <button
                                            onClick={() => handleEdit(activity)}
                                            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2DEF3] bg-white px-3 py-2 text-xs font-semibold text-[#3730A3] transition hover:bg-[#F5F3FF]"
                                        >
                                            <Pencil size={14} />
                                            Edit
                                        </button>
                                    )}

                                    {activity.status === "DRAFT" && (
                                        <button
                                            onClick={() => handlePublish(activity._id)}
                                            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                                        >
                                            <Send size={14} />
                                            Publish
                                        </button>
                                    )}

                                    {activity.status !== "CANCELLED" && (
                                        <button
                                            onClick={() => handleCancel(activity._id)}
                                            className="inline-flex items-center gap-1.5 rounded-lg bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-700 ring-1 ring-inset ring-amber-100 hover:bg-amber-100"
                                        >
                                            <XCircle size={14} />
                                            Cancel
                                        </button>
                                    )}

                                    <button
                                        onClick={() => handleDelete(activity)}
                                        disabled={deletingId === activity._id}
                                        className="inline-flex items-center gap-1.5 rounded-lg bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 ring-1 ring-inset ring-red-100 hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-60"
                                    >
                                        {deletingId === activity._id ? (
                                            <Loader2 size={14} className="animate-spin" />
                                        ) : (
                                            <Trash2 size={14} />
                                        )}

                                        {deletingId === activity._id
                                            ? "Deleting..."
                                            : "Delete"}
                                    </button>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
