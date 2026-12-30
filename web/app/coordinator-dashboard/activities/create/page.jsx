
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, CalendarPlus, Loader2, Save } from "lucide-react";
import { toast } from "sonner";

const API_URL =
  typeof window === "undefined" ? process.env.NEXT_PUBLIC_API_URL : "";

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
      router.push("/coordinator-dashboard/activities");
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
    <div className="mx-auto max-w-4xl space-y-6">
      {/* Header */}
      <div>
        <Link
          href="/coordinator-dashboard/activities"
          className="mb-4 inline-flex items-center gap-2 text-sm font-medium text-gray-500 transition hover:text-indigo-600"
        >
          <ArrowLeft size={17} />
          Back to Activities
        </Link>

        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-100 text-indigo-600">
            <CalendarPlus size={24} />
          </div>

          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              Create Activity
            </h1>
            <p className="mt-1 text-sm text-gray-500">
              Add a new event or activity to your school.
            </p>
          </div>
        </div>
      </div>

      {/* Form */}
      <form
        onSubmit={handleSubmit}
        className="space-y-6 rounded-2xl border border-gray-100 bg-white p-5 shadow-sm sm:p-8"
      >
        {/* Basic Information */}
        <div>
          <h2 className="text-lg font-bold text-gray-900">
            Basic Information
          </h2>
          <p className="mt-1 text-sm text-gray-500">
            Provide the activity details.
          </p>
        </div>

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
            <option value="">Select category</option>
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
            placeholder="Describe the activity..."
            rows={4}
            className={inputClass}
            required
          />
        </div>

        {/* Schedule */}
        <div className="border-t border-gray-100 pt-6">
          <h2 className="text-lg font-bold text-gray-900">
            Date & Schedule
          </h2>
          <p className="mt-1 text-sm text-gray-500">
            Set the activity date and time.
          </p>
        </div>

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
            <label className={labelClass}>Start Time *</label>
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
            <label className={labelClass}>End Time *</label>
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

        {/* Venue */}
        <div className="border-t border-gray-100 pt-6">
          <h2 className="text-lg font-bold text-gray-900">
            Location
          </h2>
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

        {/* Image Placeholder */}
        <div className="border-t border-gray-100 pt-6">
          <h2 className="text-lg font-bold text-gray-900">
            Activity Image
          </h2>
          <p className="mt-1 text-sm text-gray-500">
            Image upload will be available later.
          </p>

          <div className="mt-3 flex h-32 items-center justify-center rounded-xl border-2 border-dashed border-gray-200 bg-gray-50 text-sm text-gray-400">
            Image upload coming soon
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-col-reverse gap-3 border-t border-gray-100 pt-6 sm:flex-row sm:justify-end">
          <Link
            href="/coordinator-dashboard/activities"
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
