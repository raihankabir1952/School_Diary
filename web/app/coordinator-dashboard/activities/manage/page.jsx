
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CalendarDays,
  Clock,
  MapPin,
  Pencil,
  Send,
  XCircle,
  Loader2,
  Trophy,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";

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
};

const getDateValue = (date) => {
  if (!date) return "";
  return String(date).slice(0, 10);
};

export default function ManageActivitiesPage() {
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [selectedActivity, setSelectedActivity] = useState(null);
  const [form, setForm] = useState(initialForm);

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

  // Open Edit Form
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
    });

    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Handle Input
  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  // Update Activity
  const handleUpdate = async (e) => {
    e.preventDefault();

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
      setSelectedActivity(null);
      setForm(initialForm);
      fetchActivities();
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
        setSelectedActivity(null);
        setForm(initialForm);
      }

      fetchActivities();
    } catch (error) {
      toast.error(error.message);
    } finally {
      setDeletingId(null);
    }
  };

  const getStatusStyle = (status) => {
    if (status === "PUBLISHED") {
      return "bg-green-100 text-green-700";
    }

    if (status === "CANCELLED") {
      return "bg-red-100 text-red-700";
    }

    return "bg-yellow-100 text-yellow-700";
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Link
            href="/coordinator-dashboard/activities"
            className="mb-3 inline-flex items-center gap-2 text-sm text-gray-500 hover:text-red-700"
          >
            <ArrowLeft size={16} />
            Back to Activities
          </Link>

          <h1 className="text-2xl font-bold text-gray-800">
            Manage Activities
          </h1>

          <p className="mt-1 text-sm text-gray-500">
            Edit, publish and manage your school activities.
          </p>
        </div>

        <Link
          href="/coordinator-dashboard/activities/create"
          className="rounded-lg bg-red-700 px-5 py-3 text-center text-sm font-medium text-white hover:bg-red-800"
        >
          + Create Activity
        </Link>
      </div>

      {/* Edit Form */}
      {selectedActivity && (
        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-gray-800">
              Edit Activity
            </h2>

            <button
              onClick={() => {
                setSelectedActivity(null);
                setForm(initialForm);
              }}
              className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"
            >
              <XCircle size={20} />
            </button>
          </div>

          <form onSubmit={handleUpdate} className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Activity Title
                </label>
                <input
                  name="title"
                  value={form.title}
                  onChange={handleChange}
                  required
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 outline-none focus:border-red-600"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Category
                </label>
                <select
                  name="category"
                  value={form.category}
                  onChange={handleChange}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 outline-none focus:border-red-600"
                >
                  <option value="SPORTS">Sports</option>
                  <option value="CULTURAL">Cultural</option>
                  <option value="ACADEMIC">Academic</option>
                  <option value="OTHERS">Others</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Activity Date
                </label>
                <input
                  type="date"
                  name="activityDate"
                  value={form.activityDate}
                  onChange={handleChange}
                  required
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 outline-none focus:border-red-600"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Venue
                </label>
                <input
                  name="venue"
                  value={form.venue}
                  onChange={handleChange}
                  required
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 outline-none focus:border-red-600"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Start Time
                </label>
                <input
                  type="time"
                  name="startTime"
                  value={form.startTime}
                  onChange={handleChange}
                  required
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 outline-none focus:border-red-600"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  End Time
                </label>
                <input
                  type="time"
                  name="endTime"
                  value={form.endTime}
                  onChange={handleChange}
                  required
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 outline-none focus:border-red-600"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                Description
              </label>
              <textarea
                name="description"
                value={form.description}
                onChange={handleChange}
                rows={4}
                required
                className="w-full rounded-lg border border-gray-300 px-3 py-2 outline-none focus:border-red-600"
              />
            </div>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-lg bg-red-700 px-5 py-2.5 text-sm font-medium text-white hover:bg-red-800 disabled:opacity-60"
            >
              {saving ? (
                <Loader2 size={17} className="animate-spin" />
              ) : (
                <Pencil size={17} />
              )}
              {saving ? "Updating..." : "Update Activity"}
            </button>
          </form>
        </div>
      )}

      {/* Activities */}
      {loading ? (
        <div className="flex justify-center py-16">
          <Loader2 className="animate-spin text-red-700" size={32} />
        </div>
      ) : activities.length === 0 ? (
        <div className="rounded-xl border border-dashed border-gray-300 bg-white py-16 text-center">
          <Trophy className="mx-auto mb-3 text-gray-400" size={40} />
          <h2 className="font-semibold text-gray-700">
            No Activities Found
          </h2>
          <p className="mt-1 text-sm text-gray-500">
            Create your first school activity.
          </p>
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {activities.map((activity) => (
            <div
              key={activity._id}
              className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm"
            >
              <div className="flex h-32 items-center justify-center bg-red-50">
                <Trophy size={42} className="text-red-700" />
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
                </div>

                <div className="flex flex-wrap gap-2 border-t border-gray-100 pt-4">
                  {activity.status !== "CANCELLED" && (
                    <button
                      onClick={() => handleEdit(activity)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 px-3 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50"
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
                    {deletingId === activity._id ? "Deleting..." : "Delete"}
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
