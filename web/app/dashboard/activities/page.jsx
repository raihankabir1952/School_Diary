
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
        fetchActivities();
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
        if (status === "PUBLISHED") return "bg-green-100 text-green-700";
        if (status === "CANCELLED") return "bg-red-100 text-red-700";
        return "bg-yellow-100 text-yellow-700";
    };

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-gray-800">
                        Activities Management
                    </h1>
                    <p className="mt-1 text-sm text-gray-500">
                        View and manage all school activities.
                    </p>
                </div>

                <Link
                    href="/dashboard/activities/create"
                    className="rounded-lg bg-red-700 px-5 py-3 text-center text-sm font-medium text-white hover:bg-red-800"
                >
                    + Create Activity
                </Link>
            </div>

            {/* Edit Form */}
            {selectedActivity && (
                <div className="rounded-xl border bg-white p-5 shadow-sm">
                    <div className="mb-5 flex items-center justify-between">
                        <h2 className="text-lg font-semibold text-gray-800">
                            Edit Activity
                        </h2>

                        <button
                            type="button"
                            onClick={resetForm}
                            className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"
                        >
                            <XCircle size={20} />
                        </button>
                    </div>

                    <form onSubmit={handleUpdate} className="space-y-4">
                        <div className="grid gap-4 md:grid-cols-2">
                            <div>
                                <label className="mb-1 block text-sm font-medium">
                                    Activity Title
                                </label>
                                <input
                                    name="title"
                                    value={form.title}
                                    onChange={handleChange}
                                    required
                                    className="w-full rounded-lg border px-3 py-2"
                                />
                            </div>

                            <div>
                                <label className="mb-1 block text-sm font-medium">
                                    Category
                                </label>
                                <select
                                    name="category"
                                    value={form.category}
                                    onChange={handleChange}
                                    className="w-full rounded-lg border px-3 py-2"
                                >
                                    <option value="SPORTS">Sports</option>
                                    <option value="CULTURAL">Cultural</option>
                                    <option value="ACADEMIC">Academic</option>
                                    <option value="OTHERS">Others</option>
                                </select>
                            </div>

                            <div>
                                <label className="mb-1 block text-sm font-medium">
                                    Activity Date
                                </label>
                                <input
                                    type="date"
                                    name="activityDate"
                                    value={form.activityDate}
                                    onChange={handleChange}
                                    required
                                    className="w-full rounded-lg border px-3 py-2"
                                />
                            </div>

                            <div>
                                <label className="mb-1 block text-sm font-medium">
                                    Venue
                                </label>
                                <input
                                    name="venue"
                                    value={form.venue}
                                    onChange={handleChange}
                                    required
                                    className="w-full rounded-lg border px-3 py-2"
                                />
                            </div>

                            <div>
                                <label className="mb-1 block text-sm font-medium">
                                    Start Time
                                </label>
                                <input
                                    type="time"
                                    name="startTime"
                                    value={form.startTime}
                                    onChange={handleChange}
                                    required
                                    className="w-full rounded-lg border px-3 py-2"
                                />
                            </div>

                            <div>
                                <label className="mb-1 block text-sm font-medium">
                                    End Time
                                </label>
                                <input
                                    type="time"
                                    name="endTime"
                                    value={form.endTime}
                                    onChange={handleChange}
                                    required
                                    className="w-full rounded-lg border px-3 py-2"
                                />
                            </div>
                        </div>

                        {/* Activity Image */}
                        <div>
                            <label className="mb-2 block text-sm font-medium text-gray-700">
                                Activity Image
                            </label>

                            {imagePreview ? (
                                <div className="relative w-full max-w-md overflow-hidden rounded-xl border bg-gray-50">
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
                                <label className="flex h-44 w-full max-w-md cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-gray-300 bg-gray-50 transition hover:border-red-400 hover:bg-red-50">
                                    {uploading ? (
                                        <Loader2 className="mb-2 animate-spin text-red-600" size={30} />
                                    ) : (
                                        <ImagePlus className="mb-2 text-gray-400" size={32} />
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
                                <label className="mt-3 inline-flex cursor-pointer items-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50">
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
                            <label className="mb-1 block text-sm font-medium">
                                Description
                            </label>
                            <textarea
                                name="description"
                                value={form.description}
                                onChange={handleChange}
                                rows={4}
                                required
                                className="w-full rounded-lg border px-3 py-2"
                            />
                        </div>

                        <button
                            type="submit"
                            disabled={saving || uploading}
                            className="rounded-lg bg-red-700 px-5 py-2.5 text-sm font-medium text-white disabled:opacity-60"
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
                <div className="flex justify-center py-16">
                    <Loader2 className="animate-spin text-red-700" size={32} />
                </div>
            ) : activities.length === 0 ? (
                <div className="rounded-xl border border-dashed bg-white py-16 text-center">
                    <Trophy className="mx-auto mb-3 text-gray-400" size={40} />
                    <h2 className="font-semibold text-gray-700">
                        No Activities Found
                    </h2>
                    <p className="mt-1 text-sm text-gray-500">
                        No school activities have been created yet.
                    </p>
                </div>
            ) : (
                <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
                    {activities.map((activity) => (
                        <div
                            key={activity._id}
                            className="overflow-hidden rounded-xl border bg-white shadow-sm"
                        >
                            <div className="flex h-40 items-center justify-center overflow-hidden bg-red-50">
                                {activity.image ? (
                                    <img
                                        src={activity.image}
                                        alt={activity.title}
                                        className="h-full w-full object-cover"
                                    />
                                ) : (
                                    <Trophy size={42} className="text-red-700" />
                                )}
                            </div>

                            <div className="space-y-3 p-5">
                                <div className="flex items-start justify-between gap-3">
                                    <h2 className="font-semibold text-gray-800">
                                        {activity.title}
                                    </h2>

                                    <span
                                        className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium ${getStatusStyle(
                                            activity.status
                                        )}`}
                                    >
                                        {activity.status}
                                    </span>
                                </div>

                                <p className="text-sm text-gray-500">
                                    {activity.description}
                                </p>

                                <div className="space-y-2 text-sm text-gray-600">
                                    <p className="flex items-center gap-2">
                                        <CalendarDays size={16} className="text-red-600" />
                                        {getDateValue(activity.activityDate)}
                                    </p>

                                    <p className="flex items-center gap-2">
                                        <Clock size={16} className="text-red-600" />
                                        {activity.startTime} - {activity.endTime}
                                    </p>

                                    <p className="flex items-center gap-2">
                                        <MapPin size={16} className="text-red-600" />
                                        {activity.venue}
                                    </p>

                                    <p className="text-xs text-gray-400">
                                        Created by: {activity.coordinatorName || "Admin"}
                                    </p>
                                </div>

                                <div className="flex flex-wrap gap-2 border-t pt-4">
                                    {activity.status !== "CANCELLED" && (
                                        <button
                                            onClick={() => handleEdit(activity)}
                                            className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50"
                                        >
                                            <Pencil size={14} />
                                            Edit
                                        </button>
                                    )}

                                    {activity.status === "DRAFT" && (
                                        <button
                                            onClick={() => handlePublish(activity._id)}
                                            className="inline-flex items-center gap-1.5 rounded-lg bg-green-600 px-3 py-2 text-xs font-medium text-white hover:bg-green-700"
                                        >
                                            <Send size={14} />
                                            Publish
                                        </button>
                                    )}

                                    {activity.status !== "CANCELLED" && (
                                        <button
                                            onClick={() => handleCancel(activity._id)}
                                            className="inline-flex items-center gap-1.5 rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-700 hover:bg-red-100"
                                        >
                                            <XCircle size={14} />
                                            Cancel
                                        </button>
                                    )}

                                    <button
                                        onClick={() => handleDelete(activity)}
                                        disabled={deletingId === activity._id}
                                        className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3 py-2 text-xs font-medium text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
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
