"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
    ArrowLeft,
    BookOpen,
    Briefcase,
    CalendarDays,
    Droplets,
    GraduationCap,
    Image as ImageIcon,
    Loader2,
    Lock,
    MapPin,
    Phone,
    Save,
    School,
    User,
    Users,
    X,
} from "lucide-react";
import { toast } from "sonner";
import { SectionCard } from "@/components/dashboard/widgets";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

const inputClassName =
    "w-full rounded-lg border border-gray-300 px-4 py-3 text-sm text-gray-700 outline-none transition focus:border-[#3730A3] focus:ring-2 focus:ring-indigo-100";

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

// Parse a comma-separated list input into a string array
const parseListInput = (value) =>
    value
        .split(",")
        .map((entry) => entry.trim())
        .filter(Boolean);

// Form Field Wrapper
function FormField({ icon: Icon, label, required = false, className = "", children }) {
    return (
        <div className={className}>
            <label className="mb-2 flex items-center gap-2 text-sm font-medium text-gray-700">
                <Icon className="h-4 w-4 shrink-0 text-[#3730A3]" />
                {label}
                {required && <span className="text-red-600">*</span>}
            </label>
            {children}
        </div>
    );
}

export default function EditTeacherClient() {
    const params = useParams();
    const router = useRouter();
    const teacherId = params?.teacherId;

    const [teacher, setTeacher] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [isSaving, setIsSaving] = useState(false);
    const [form, setForm] = useState(null);

    useEffect(() => {
        if (!teacherId) return;

        let cancelled = false;

        const fetchTeacher = async () => {
            try {
                setLoading(true);
                setError(null);

                const response = await fetch(`${API_URL}/api/teachers/${teacherId}`, {
                    credentials: "include",
                });

                const result = await response.json();

                if (!response.ok) {
                    throw new Error(result.message || "Failed to fetch teacher details.");
                }

                if (cancelled) return;

                const data = result.data;
                setTeacher(data);
                setForm({
                    name: data.name || "",
                    dateOfBirth: toDateInputValue(data.dateOfBirth),
                    gender: data.gender || "",
                    bloodGroup: data.bloodGroup || "",
                    phone: data.phone || "",
                    address: data.address || "",
                    image: data.image || "",
                    qualification: data.qualification || "",
                    designation: data.designation || "",
                    joiningDate: toDateInputValue(data.joiningDate),
                    employmentType: data.employmentType || "",
                    assignedSubjects: (data.assignedSubjects || []).join(", "),
                    assignedClasses: (data.assignedClasses || []).join(", "),
                    assignedSections: (data.assignedSections || []).join(", "),
                });
            } catch (err) {
                if (cancelled) return;
                setError(err.message);
                toast.error(err.message);
            } finally {
                if (!cancelled) setLoading(false);
            }
        };

        fetchTeacher();

        return () => {
            cancelled = true;
        };
    }, [teacherId]);

    const handleChange = (field) => (e) => {
        setForm((prev) => ({ ...prev, [field]: e.target.value }));
    };

    // Save Teacher Changes
    const handleSubmit = async (e) => {
        e.preventDefault();

        try {
            setIsSaving(true);

            const response = await fetch(`${API_URL}/api/teachers/${teacherId}`, {
                method: "PATCH",
                credentials: "include",
                headers: {
                    "Content-Type": "application/json",
                },
                // Only approved editable fields are sent. Teacher ID,
                // login email, credentials, userRole, and account
                // status cannot be changed through this endpoint.
                body: JSON.stringify({
                    name: form.name,
                    dateOfBirth: form.dateOfBirth,
                    gender: form.gender,
                    bloodGroup: form.bloodGroup,
                    phone: form.phone,
                    address: form.address,
                    image: form.image,
                    qualification: form.qualification,
                    designation: form.designation,
                    joiningDate: form.joiningDate,
                    employmentType: form.employmentType,
                    assignedSubjects: parseListInput(form.assignedSubjects),
                    assignedClasses: parseListInput(form.assignedClasses),
                    assignedSections: parseListInput(form.assignedSections),
                }),
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.message || "Failed to update teacher.");
            }

            toast.success("Teacher updated successfully.");
            router.push(`/dashboard/teachers/${teacherId}`);
        } catch (err) {
            toast.error(err.message);
        } finally {
            setIsSaving(false);
        }
    };

    if (loading) {
        return (
            <div className="flex min-h-[50vh] items-center justify-center gap-2 text-sm text-gray-500">
                <Loader2 className="h-6 w-6 animate-spin text-[#3730A3]" />
                Loading teacher details...
            </div>
        );
    }

    if (error || !teacher || !form) {
        return (
            <div className="space-y-6">
                <Link
                    href="/dashboard/teachers"
                    className="inline-flex items-center gap-2 text-sm font-semibold text-[#3730A3] hover:underline"
                >
                    <ArrowLeft size={16} />
                    Back to Teachers
                </Link>
                <div className="flex flex-col items-center px-4 py-12 text-center">
                    <div className="flex h-14 w-14 items-center justify-center rounded-full bg-red-100 text-red-600">
                        <User className="h-7 w-7" />
                    </div>
                    <h2 className="mt-4 text-xl font-semibold text-gray-800">
                        Teacher Not Available
                    </h2>
                    <p className="mt-1 max-w-md text-sm text-gray-500">
                        {error || "Teacher not found."}
                    </p>
                </div>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            {/* Page Header */}
            <div>
                <Link
                    href={`/dashboard/teachers/${teacherId}`}
                    className="inline-flex items-center gap-2 text-sm font-semibold text-[#3730A3] hover:underline"
                >
                    <ArrowLeft size={16} />
                    Back to Teacher Details
                </Link>
                <h2 className="mt-4 text-2xl font-bold text-gray-900 sm:text-3xl">
                    Edit Teacher
                </h2>
                <p className="mt-2 text-sm text-gray-500 sm:text-base">
                    Update {teacher.name}&apos;s information. Account status is managed from
                    the teacher details page.
                </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
                {/* Personal Information */}
                <SectionCard title="Personal Information" subtitle="Teacher's personal details.">
                    <div className="grid gap-5 sm:grid-cols-2">
                        <FormField icon={User} label="Full Name" required>
                            <input
                                type="text"
                                value={form.name}
                                onChange={handleChange("name")}
                                placeholder="Enter full name"
                                autoComplete="name"
                                required
                                className={inputClassName}
                            />
                        </FormField>

                        <FormField icon={CalendarDays} label="Date of Birth" required>
                            <input
                                type="date"
                                value={form.dateOfBirth}
                                onChange={handleChange("dateOfBirth")}
                                required
                                className={inputClassName}
                            />
                        </FormField>

                        <FormField icon={Users} label="Gender" required>
                            <select
                                value={form.gender}
                                onChange={handleChange("gender")}
                                required
                                className={inputClassName}
                            >
                                <option value="" disabled>
                                    Select gender
                                </option>
                                <option value="Male">Male</option>
                                <option value="Female">Female</option>
                                <option value="Other">Other</option>
                            </select>
                        </FormField>

                        <FormField icon={Droplets} label="Blood Group">
                            <input
                                type="text"
                                value={form.bloodGroup}
                                onChange={handleChange("bloodGroup")}
                                placeholder="Example: A+, B+, AB+"
                                className={inputClassName}
                            />
                        </FormField>

                        <FormField icon={Phone} label="Phone Number" required>
                            <input
                                type="tel"
                                value={form.phone}
                                onChange={handleChange("phone")}
                                placeholder="Enter phone number"
                                autoComplete="tel"
                                required
                                className={inputClassName}
                            />
                        </FormField>

                        <FormField icon={ImageIcon} label="Profile Image URL">
                            <input
                                type="text"
                                value={form.image}
                                onChange={handleChange("image")}
                                placeholder="Enter profile image URL (optional)"
                                className={inputClassName}
                            />
                        </FormField>

                        <FormField icon={MapPin} label="Address" required className="sm:col-span-2">
                            <textarea
                                value={form.address}
                                onChange={handleChange("address")}
                                placeholder="Enter teacher address"
                                autoComplete="street-address"
                                required
                                rows={3}
                                className={`${inputClassName} resize-none`}
                            />
                        </FormField>
                    </div>
                </SectionCard>

                {/* Professional Information */}
                <SectionCard title="Professional Information" subtitle="Qualification and assignments.">
                    <div className="grid gap-5 sm:grid-cols-2">
                        <FormField icon={GraduationCap} label="Qualification" required>
                            <input
                                type="text"
                                value={form.qualification}
                                onChange={handleChange("qualification")}
                                placeholder="Example: MSc in Mathematics"
                                required
                                className={inputClassName}
                            />
                        </FormField>

                        <FormField icon={Briefcase} label="Designation" required>
                            <input
                                type="text"
                                value={form.designation}
                                onChange={handleChange("designation")}
                                placeholder="Example: Assistant Teacher"
                                required
                                className={inputClassName}
                            />
                        </FormField>

                        <FormField icon={CalendarDays} label="Joining Date" required>
                            <input
                                type="date"
                                value={form.joiningDate}
                                onChange={handleChange("joiningDate")}
                                required
                                className={inputClassName}
                            />
                        </FormField>

                        <FormField icon={Briefcase} label="Employment Type">
                            <select
                                value={form.employmentType}
                                onChange={handleChange("employmentType")}
                                className={inputClassName}
                            >
                                <option value="">Select employment type (optional)</option>
                                <option value="Full-time">Full-time</option>
                                <option value="Part-time">Part-time</option>
                                <option value="Contract">Contract</option>
                            </select>
                        </FormField>

                        <FormField icon={BookOpen} label="Assigned Subjects">
                            <input
                                type="text"
                                value={form.assignedSubjects}
                                onChange={handleChange("assignedSubjects")}
                                placeholder="Example: Mathematics, English"
                                className={inputClassName}
                            />
                            <p className="mt-1 text-xs text-gray-500">
                                Separate multiple subjects with commas.
                            </p>
                        </FormField>

                        <FormField icon={School} label="Assigned Classes">
                            <input
                                type="text"
                                value={form.assignedClasses}
                                onChange={handleChange("assignedClasses")}
                                placeholder="Example: 8, 9"
                                className={inputClassName}
                            />
                            <p className="mt-1 text-xs text-gray-500">
                                Separate multiple classes with commas.
                            </p>
                        </FormField>

                        <FormField icon={Users} label="Assigned Sections">
                            <input
                                type="text"
                                value={form.assignedSections}
                                onChange={handleChange("assignedSections")}
                                placeholder="Example: A, B"
                                className={inputClassName}
                            />
                            <p className="mt-1 text-xs text-gray-500">
                                Separate multiple sections with commas.
                            </p>
                        </FormField>

                        <FormField icon={Lock} label="Teacher ID (cannot be changed)">
                            <input
                                type="text"
                                value={teacher.teacherId || ""}
                                readOnly
                                aria-readonly="true"
                                className={`${inputClassName} bg-gray-50 text-gray-600`}
                            />
                        </FormField>

                        <FormField icon={Lock} label="Login Email (cannot be changed)">
                            <input
                                type="text"
                                value={teacher.loginEmail || "Not provided"}
                                readOnly
                                aria-readonly="true"
                                className={`${inputClassName} bg-gray-50 text-gray-600`}
                            />
                        </FormField>

                        <FormField icon={CalendarDays} label="Account Created Date">
                            <input
                                type="text"
                                value={formatDate(teacher.createdAt)}
                                readOnly
                                aria-readonly="true"
                                className={`${inputClassName} bg-gray-50 text-gray-600`}
                            />
                        </FormField>
                    </div>
                    <p className="mt-4 text-xs text-gray-400">
                        Account status (ACTIVE / INACTIVE) is managed from the teacher
                        details page, not this form.
                    </p>
                </SectionCard>

                {/* Form Actions */}
                <div className="flex flex-col-reverse justify-end gap-3 sm:flex-row">
                    <Link
                        href={`/dashboard/teachers/${teacherId}`}
                        className="flex items-center justify-center gap-2 rounded-lg border border-gray-300 px-5 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50"
                    >
                        <X className="h-4 w-4" />
                        Cancel
                    </Link>

                    <button
                        type="submit"
                        disabled={isSaving}
                        className="flex items-center justify-center gap-2 rounded-lg bg-[#3730A3] px-5 py-2.5 text-sm font-medium text-white transition hover:bg-indigo-800 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                        {isSaving ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                            <Save className="h-4 w-4" />
                        )}
                        {isSaving ? "Saving..." : "Save Changes"}
                    </button>
                </div>
            </form>
        </div>
    );
}
