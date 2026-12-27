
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
  X,
  Upload,
} from "lucide-react";
import { toast } from "sonner";
import { uploadImage } from "@/lib/uploadImage";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

const initialForm = {
  title: "",
  category: "",
  description: "",
  activityDate: "",
  startTime: "",
  endTime: "",
  venue: "",
  image: "",
};

const CreateActivityPage = () => {
  const router = useRouter();

  const [form, setForm] = useState(initialForm);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [imagePreview, setImagePreview] = useState("");

  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleImageChange = async (e) => {
    const file = e.target.files?.[0];

    if (!file) return;

    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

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
    setUploading(true);

    try {
      const imageUrl = await uploadImage(file);

      setForm((prev) => ({
        ...prev,
        image: imageUrl,
      }));

      toast.success("Image uploaded successfully!");
    } catch (error) {
      setImagePreview("");
      setForm((prev) => ({
        ...prev,
        image: "",
      }));

      toast.error(error.message || "Image upload failed.");
    } finally {
      URL.revokeObjectURL(previewUrl);
      setUploading(false);
      e.target.value = "";
    }
  };

  const handleRemoveImage = () => {
    setImagePreview("");

    setForm((prev) => ({
      ...prev,
      image: "",
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (uploading) {
      toast.error("Please wait until the image upload finishes.");
      return;
    }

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

          {imagePreview ? (
            <div className="relative overflow-hidden rounded-xl border border-gray-200">
              <img
                src={imagePreview}
                alt="Activity preview"
                className="h-64 w-full object-cover"
              />

              <button
                type="button"
                onClick={handleRemoveImage}
                disabled={uploading}
                className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-white text-red-500 shadow-md transition hover:bg-red-50 disabled:opacity-50"
                aria-label="Remove image"
              >
                <X size={18} />
              </button>

              <div className="absolute bottom-0 left-0 right-0 bg-black/60 px-4 py-3 text-sm text-white">
                {uploading ? (
                  <span className="inline-flex items-center gap-2">
                    <Loader2 size={16} className="animate-spin" />
                    Uploading image...
                  </span>
                ) : (
                  "Image uploaded successfully"
                )}
              </div>
            </div>
          ) : (
            <label className="flex min-h-44 cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-gray-200 bg-gray-50 px-4 py-7 text-center transition hover:border-indigo-300 hover:bg-indigo-50/50">
              <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-indigo-100 text-indigo-600">
                <Upload size={23} />
              </div>

              <p className="text-sm font-semibold text-gray-700">
                Click to upload an image
              </p>
              <p className="mt-1 text-xs text-gray-400">
                JPG, PNG or WEBP (Maximum 5 MB)
              </p>

              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleImageChange}
                className="hidden"
                disabled={uploading}
              />
            </label>
          )}

          {imagePreview && !uploading && (
            <label className="mt-3 inline-flex cursor-pointer items-center gap-2 text-sm font-semibold text-indigo-600 hover:text-indigo-700">
              <ImagePlus size={16} />
              Change image
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleImageChange}
                className="hidden"
              />
            </label>
          )}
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
            disabled={loading || uploading}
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
