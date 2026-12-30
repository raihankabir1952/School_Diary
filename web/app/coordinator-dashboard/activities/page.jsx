
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Plus,
  Trophy,
  CalendarDays,
  MapPin,
  Clock,
  Loader2,
  Search,
  Pencil,
  Send,
  XCircle,
  Trash2,
  Save,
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

const statusStyles = {
  DRAFT: "bg-gray-100 text-gray-700",
  PUBLISHED: "bg-indigo-100 text-indigo-700",
  CANCELLED: "bg-red-100 text-red-700",
};

const ActivitiesPage = () => {
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");

  const [selectedActivity, setSelectedActivity] = useState(null);
  const [form, setForm] = useState(initialForm);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  // Fetch Activities
  const fetchActivities = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(`${API_URL}/api/activities`, {
        credentials: "include",
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Failed to load activities.");
      }

      setActivities(result.data || []);
    } catch (error) {
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchActivities();
  }, []);

  // Edit Activity
  const handleEdit = (activity) => {
    setSelectedActivity(activity);

    setForm({
      title: activity.title || "",
      category: activity.category || "SPORTS",
      description: activity.description || "",
      activityDate: String(activity.activityDate || "").slice(0, 10),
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
        body: JSON.stringify({ status: "PUBLISHED" }),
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

  const filteredActivities = activities.filter((activity) =>
    activity.title.toLowerCase().includes(search.toLowerCase())
  );

  const formatDate = (date) =>
    new Date(date).toLocaleDateString("en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });

  return (
    <div className="space-y-6">
      {/* Page Heading */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            School Activities
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Create and manage school events and activities.
          </p>
        </div>

        <Link
          href="/coordinator-dashboard/activities/create"
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700"
        >
          <Plus size={18} />
          Create Activity
        </Link>
      </div>

      {/* Edit Form */}
      {selectedActivity && (
        <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm sm:p-7">
          <div className="mb-6 flex items-center justify-between border-b border-gray-100 pb-5">
            <div>
              <h2 className="text-lg font-bold text-gray-900">
                Edit Activity
              </h2>
              <p className="mt-1 text-sm text-gray-500">
                Update the activity information.
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                setSelectedActivity(null);
                setForm(initialForm);
              }}
              className="rounded-lg p-2 text-gray-500 transition hover:bg-gray-100"
            >
              <XCircle size={20} />
            </button>
          </div>

          <form onSubmit={handleUpdate} className="space-y-5">
            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-semibold text-gray-700">
                  Activity Title *
                </label>
                <input
                  name="title"
                  value={form.title}
                  onChange={handleChange}
                  required
                  className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none transition focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-gray-700">
                  Category *
                </label>
                <select
                  name="category"
                  value={form.category}
                  onChange={handleChange}
                  required
                  className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
                >
                  <option value="SPORTS">Sports</option>
                  <option value="CULTURAL">Cultural</option>
                  <option value="ACADEMIC">Academic</option>
                  <option value="OTHERS">Others</option>
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-gray-700">
                  Activity Date *
                </label>
                <input
                  type="date"
                  name="activityDate"
                  value={form.activityDate}
                  onChange={handleChange}
                  required
                  className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-gray-700">
                  Venue *
                </label>
                <input
                  name="venue"
                  value={form.venue}
                  onChange={handleChange}
                  required
                  className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-gray-700">
                  Start Time *
                </label>
                <input
                  type="time"
                  name="startTime"
                  value={form.startTime}
                  onChange={handleChange}
                  required
                  className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-gray-700">
                  End Time *
                </label>
                <input
                  type="time"
                  name="endTime"
                  value={form.endTime}
                  onChange={handleChange}
                  required
                  className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
                />
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-gray-700">
                Description *
              </label>
              <textarea
                name="description"
                value={form.description}
                onChange={handleChange}
                rows={4}
                required
                className="w-full resize-y rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
              />
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-60"
              >
                {saving ? (
                  <Loader2 size={17} className="animate-spin" />
                ) : (
                  <Save size={17} />
                )}
                {saving ? "Updating..." : "Update Activity"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Search */}
      <div className="relative max-w-md">
        <Search
          size={18}
          className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
        />
        <input
          type="text"
          placeholder="Search activities..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full rounded-xl border border-gray-200 bg-white py-3 pl-11 pr-4 text-sm outline-none transition focus:border-indigo-400"
        />
      </div>

      {/* Activities */}
      {loading ? (
        <div className="flex justify-center rounded-2xl bg-white py-20">
          <Loader2 className="animate-spin text-indigo-600" size={30} />
        </div>
      ) : error ? (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center text-sm text-red-600">
          {error}
        </div>
      ) : filteredActivities.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-gray-300 bg-white px-6 py-16 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50">
            <Trophy size={26} className="text-indigo-600" />
          </div>

          <h3 className="mt-4 text-lg font-semibold text-gray-800">
            No activities found
          </h3>

          <p className="mt-1 text-sm text-gray-500">
            {search
              ? "Try another search term."
              : "Start by creating your first school activity."}
          </p>

          {!search && (
            <Link
              href="/coordinator-dashboard/activities/create"
              className="mt-5 inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-indigo-700"
            >
              <Plus size={17} />
              Create Activity
            </Link>
          )}
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {filteredActivities.map((activity) => (
            <div
              key={activity._id}
              className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm transition hover:shadow-md"
            >
              {/* Image Placeholder */}
              <div className="flex h-40 items-center justify-center bg-gradient-to-br from-indigo-50 to-purple-50">
                <Trophy size={42} className="text-indigo-300" />
              </div>

              <div className="space-y-4 p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="text-xs font-semibold uppercase tracking-wide text-indigo-600">
                      {activity.category}
                    </span>

                    <h3 className="mt-1 text-lg font-bold text-gray-900">
                      {activity.title}
                    </h3>
                  </div>

                  <span
                    className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${
                      statusStyles[activity.status] ||
                      "bg-gray-100 text-gray-700"
                    }`}
                  >
                    {activity.status}
                  </span>
                </div>

                <p className="line-clamp-2 text-sm text-gray-500">
                  {activity.description}
                </p>

                <div className="space-y-2 border-t border-gray-100 pt-3 text-sm text-gray-500">
                  <p className="flex items-center gap-2">
                    <CalendarDays size={16} />
                    {formatDate(activity.activityDate)}
                  </p>

                  <p className="flex items-center gap-2">
                    <Clock size={16} />
                    {activity.startTime} - {activity.endTime}
                  </p>

                  <p className="flex items-center gap-2">
                    <MapPin size={16} />
                    {activity.venue}
                  </p>
                </div>

                {/* Actions */}
                <div className="flex flex-wrap gap-2 border-t border-gray-100 pt-4">
                  {activity.status !== "CANCELLED" && (
                    <button
                      onClick={() => handleEdit(activity)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 px-3 py-2 text-xs font-medium text-gray-700 transition hover:bg-gray-50"
                    >
                      <Pencil size={14} />
                      Edit
                    </button>
                  )}

                  {activity.status === "DRAFT" && (
                    <button
                      onClick={() => handlePublish(activity._id)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-green-600 px-3 py-2 text-xs font-medium text-white transition hover:bg-green-700"
                    >
                      <Send size={14} />
                      Publish
                    </button>
                  )}

                  {activity.status !== "CANCELLED" && (
                    <button
                      onClick={() => handleCancel(activity._id)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-700 transition hover:bg-red-100"
                    >
                      <XCircle size={14} />
                      Cancel
                    </button>
                  )}

                  <button
                    onClick={() => handleDelete(activity)}
                    disabled={deletingId === activity._id}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3 py-2 text-xs font-medium text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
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
};

export default ActivitiesPage;
