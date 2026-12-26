
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  CalendarPlus,
  Loader2,
  Save,
  CalendarDays,
  Clock,
  MapPin,
  FileText,
  ImagePlus,
} from "lucide-react";
import { toast } from "sonner";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

const initialForm = {
  title: "",
  category: "",
  description: "",
  activityDate: "",
  startTime: "",
  endTime: "",
  venue: "",
};

const CreateActivityPage = () => {
  const router = useRouter();
  const [form, setForm] = useState(initialForm);
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const response = await fetch(`${API_URL}/api/activities`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify(form),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Failed to create activity.");
      }

      toast.success("Activity created successfully!");
      router.push("/dashboard/activities");
      router.refresh();
    } catch (error) {
      toast.error(error.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  const inputClass =
    "w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm text-gray-800 outline-none transition focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100";

  const labelClass = "mb-2 block text-sm font-semibold text-gray-700";

  return (
    <div className="mx-auto max-w-5xl space-y-7">
      {/* Header */}
      <div>
        <Link
          href="/dashboard/activities"
          className="mb-5 inline-flex items-center gap-2 text-sm font-medium text-gray-500 transition hover:text-indigo-600"
        >
          <ArrowLeft size={17} />
          Back to Activities
        </Link>

        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-indigo-100 text-indigo-600">
              <CalendarPlus size={27} />
            </div>

            <div>
              <h1 className="text-2xl font-bold text-gray-900">
                Create Activity
              </h1>
              <p className="mt-1 text-sm text-gray-500">
                Create and organize a new school activity or event.
              </p>
            </div>
          </div>

          <div className="w-fit rounded-full border border-indigo-100 bg-indigo-50 px-4 py-2 text-xs font-semibold text-indigo-600">
            ADMIN PANEL
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Basic Information */}
        <section className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm sm:p-7">
          <div className="mb-6 flex items-center gap-3 border-b border-gray-100 pb-5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <FileText size={20} />
            </div>
            <div>
              <h2 className="font-bold text-gray-900">
                Basic Information
              </h2>
              <p className="text-xs text-gray-500">
                Enter the main details of your activity.
              </p>
            </div>
          </div>

          <div className="space-y-5">
            <div>
              <label className={labelClass}>Activity Title *</label>
              <input
                type="text"
                name="title"
                value={form.title}
                onChange={handleChange}
                placeholder="e.g. Annual Sports Day"
                className={inputClass}
                required
              />
            </div>

            <div>
              <label className={labelClass}>Category *</label>
              <select
                name="category"
                value={form.category}
                onChange={handleChange}
                className={inputClass}
                required
              >
                <option value="">Select activity category</option>
                <option value="SPORTS">Sports</option>
                <option value="CULTURAL">Cultural</option>
                <option value="ACADEMIC">Academic</option>
                <option value="OTHERS">Others</option>
              </select>
            </div>

            <div>
              <label className={labelClass}>Description *</label>
              <textarea
                name="description"
                value={form.description}
                onChange={handleChange}
                placeholder="Describe the activity and provide relevant information..."
                rows={5}
                className={`${inputClass} resize-y`}
                required
              />
            </div>
          </div>
        </section>

        {/* Date and Schedule */}
        <section className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm sm:p-7">
          <div className="mb-6 flex items-center gap-3 border-b border-gray-100 pb-5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <CalendarDays size={20} />
            </div>
            <div>
              <h2 className="font-bold text-gray-900">
                Date & Schedule
              </h2>
              <p className="text-xs text-gray-500">
                Choose when the activity will take place.
              </p>
            </div>
          </div>

          <div className="space-y-5">
            <div>
              <label className={labelClass}>Activity Date *</label>
              <input
                type="date"
                name="activityDate"
                value={form.activityDate}
                onChange={handleChange}
                min={new Date().toISOString().split("T")[0]}
                className={inputClass}
                required
              />
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label className={labelClass}>
                  <span className="inline-flex items-center gap-2">
                    <Clock size={15} />
                    Start Time *
                  </span>
                </label>
                <input
                  type="time"
                  name="startTime"
                  value={form.startTime}
                  onChange={handleChange}
                  className={inputClass}
                  required
                />
              </div>

              <div>
                <label className={labelClass}>
                  <span className="inline-flex items-center gap-2">
                    <Clock size={15} />
                    End Time *
                  </span>
                </label>
                <input
                  type="time"
                  name="endTime"
                  value={form.endTime}
                  onChange={handleChange}
                  min={form.startTime || undefined}
                  className={inputClass}
                  required
                />
              </div>
            </div>
          </div>
        </section>

        {/* Location */}
        <section className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm sm:p-7">
          <div className="mb-6 flex items-center gap-3 border-b border-gray-100 pb-5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <MapPin size={20} />
            </div>
            <div>
              <h2 className="font-bold text-gray-900">Location</h2>
              <p className="text-xs text-gray-500">
                Specify where the activity will be held.
              </p>
            </div>
          </div>

          <div>
            <label className={labelClass}>Venue *</label>
            <input
              type="text"
              name="venue"
              value={form.venue}
              onChange={handleChange}
              placeholder="e.g. School Playground"
              className={inputClass}
              required
            />
          </div>
        </section>

        {/* Image */}
        <section className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm sm:p-7">
          <div className="mb-5 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <ImagePlus size={20} />
            </div>
            <div>
              <h2 className="font-bold text-gray-900">Activity Image</h2>
              <p className="text-xs text-gray-500">
                Add an image to represent this activity.
              </p>
            </div>
          </div>

          <div className="flex min-h-36 flex-col items-center justify-center rounded-xl border-2 border-dashed border-gray-200 bg-gray-50 px-4 py-6 text-center">
            <ImagePlus size={28} className="mb-2 text-gray-400" />
            <p className="text-sm font-medium text-gray-600">
              Image upload coming soon
            </p>
            <p className="mt-1 text-xs text-gray-400">
              You can add an activity image in a future update.
            </p>
          </div>
        </section>

        {/* Actions */}
        <div className="flex flex-col-reverse gap-3 rounded-2xl border border-gray-100 bg-white p-5 shadow-sm sm:flex-row sm:justify-end sm:p-6">
          <Link
            href="/dashboard/activities"
            className="rounded-xl border border-gray-200 px-6 py-3 text-center text-sm font-semibold text-gray-600 transition hover:bg-gray-50"
          >
            Cancel
          </Link>

          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? (
              <Loader2 size={18} className="animate-spin" />
            ) : (
              <Save size={18} />
            )}
            {loading ? "Creating..." : "Create Activity"}
          </button>
        </div>
      </form>
    </div>
  );
};

export default CreateActivityPage;
