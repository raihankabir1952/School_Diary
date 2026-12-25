"use client";

import { useState } from "react";
import {
    BookOpen,
    Briefcase,
    CalendarDays,
    CircleCheck,
    Droplets,
    Eye,
    EyeOff,
    GraduationCap,
    Image as ImageIcon,
    Loader2,
    LockKeyhole,
    MapPin,
    Phone,
    RotateCcw,
    School,
    ShieldCheck,
    User,
    Users,
} from "lucide-react";
import { toast } from "sonner";
import { SectionCard } from "@/components/dashboard/widgets";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

const initialForm = {
    // Personal Information
    name: "",
    dateOfBirth: "",
    gender: "",
    bloodGroup: "",
    phone: "",
    address: "",
    image: "",
    // Professional Information
    qualification: "",
    designation: "",
    joiningDate: "",
    employmentType: "",
    assignedSubjects: "",
    assignedClasses: "",
    assignedSections: "",
    // Account Information
    temporaryPassword: "",
};

const inputClassName =
    "w-full rounded-lg border border-gray-300 px-4 py-3 text-sm text-gray-700 outline-none transition focus:border-[#3730A3] focus:ring-2 focus:ring-indigo-100";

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

export default function TeacherRegistrationPage() {
    const [form, setForm] = useState(initialForm);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const [successInfo, setSuccessInfo] = useState(null);

    // Handle Form Input Changes (editing after a success starts a new registration)
    const handleChange = (field) => (e) => {
        setForm((prev) => ({ ...prev, [field]: e.target.value }));
        if (successInfo) setSuccessInfo(null);
    };

    // Reset Form
    const handleReset = () => {
        setForm(initialForm);
        setSuccessInfo(null);
    };

    // Register Teacher
    const handleSubmit = async (e) => {
        e.preventDefault();

        if (form.temporaryPassword.length < 8) {
            return toast.error("Temporary password must be at least 8 characters.");
        }

        try {
            setIsSubmitting(true);

            const response = await fetch(`${API_URL}/api/teachers`, {
                method: "POST",
                credentials: "include",
                headers: {
                    "Content-Type": "application/json",
                },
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
                    temporaryPassword: form.temporaryPassword,
                }),
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.message || "Failed to register teacher.");
            }

            // Keep the login credentials visible until the admin starts
            // another registration or leaves the page. The password is
            // the one entered above — it is never fetched from the backend.
            setSuccessInfo({
                teacherId: result.data?.teacherId,
                loginEmail: result.data?.loginEmail,
                temporaryPassword: form.temporaryPassword,
            });

            setForm(initialForm);
            toast.success("Teacher registered successfully.");
        } catch (error) {
            toast.error(error.message);
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="space-y-6">
            {/* Page Header */}
            <div>
                <h2 className="text-2xl font-bold text-gray-900 sm:text-3xl">
                    Register New Teacher
                </h2>
                <p className="mt-2 text-sm text-gray-500 sm:text-base">
                    Create a teacher login account with professional and assignment details.
                </p>
            </div>

            {/* Registration Success */}
            {successInfo && (
                <div className="rounded-2xl border border-emerald-100 bg-emerald-50 p-6 shadow-sm">
                    <h3 className="flex items-center gap-2 text-lg font-bold text-emerald-800">
                        <CircleCheck className="h-5 w-5" />
                        Teacher Registered Successfully
                    </h3>
                    <p className="mt-1 text-sm text-emerald-700">
                        Share these login credentials with the teacher.
                    </p>
                    <div className="mt-5 grid gap-4 sm:grid-cols-3">
                        <div>
                            <p className="text-xs font-medium text-emerald-600">Teacher ID</p>
                            <p className="mt-1 break-all text-sm font-semibold text-emerald-900">
                                {successInfo.teacherId || "Not provided"}
                            </p>
                        </div>
                        <div>
                            <p className="text-xs font-medium text-emerald-600">Login Email</p>
                            <p className="mt-1 break-all text-sm font-semibold text-emerald-900">
                                {successInfo.loginEmail || "Not provided"}
                            </p>
                        </div>
                        <div>
                            <p className="text-xs font-medium text-emerald-600">Temporary Password</p>
                            <p className="mt-1 break-all text-sm font-semibold text-emerald-900">
                                {successInfo.temporaryPassword}
                            </p>
                        </div>
                    </div>
                </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-6">
                {/* Personal Information */}
                <SectionCard
                    title="Personal Information"
                    subtitle="Teacher's personal details."
                >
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
                <SectionCard
                    title="Professional Information"
                    subtitle="Qualification, designation, and assignments."
                >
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

                        <FormField icon={Users} label="Assigned Sections" className="sm:col-span-2">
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
                    </div>
                </SectionCard>

                {/* Account Information */}
                <SectionCard
                    title="Account Information"
                    subtitle="Login credentials for the teacher account."
                >
                    <div className="grid gap-5 sm:grid-cols-2">
                        <FormField icon={LockKeyhole} label="Temporary Password" required>
                            <div className="relative">
                                <input
                                    type={showPassword ? "text" : "password"}
                                    value={form.temporaryPassword}
                                    onChange={handleChange("temporaryPassword")}
                                    placeholder="Enter temporary password"
                                    autoComplete="new-password"
                                    required
                                    minLength={8}
                                    className={`${inputClassName} pr-12`}
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPassword(!showPassword)}
                                    className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 transition hover:text-[#3730A3]"
                                    aria-label={showPassword ? "Hide password" : "Show password"}
                                >
                                    {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                                </button>
                            </div>
                            <p className="mt-1 text-xs text-gray-500">
                                Password must be at least 8 characters. This will be the teacher&apos;s login password.
                            </p>
                        </FormField>

                        <FormField icon={ShieldCheck} label="Account Status">
                            <input
                                type="text"
                                value="ACTIVE"
                                readOnly
                                aria-readonly="true"
                                className={`${inputClassName} bg-gray-50 text-gray-600`}
                            />
                            <p className="mt-1 text-xs text-gray-500">
                                New teacher accounts start as ACTIVE. Teacher ID and login
                                email are generated automatically.
                            </p>
                        </FormField>
                    </div>
                </SectionCard>

                {/* Form Actions */}
                <div className="flex flex-col-reverse justify-end gap-3 sm:flex-row">
                    <button
                        type="button"
                        onClick={handleReset}
                        disabled={isSubmitting}
                        className="flex items-center justify-center gap-2 rounded-lg border border-gray-300 px-5 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                        <RotateCcw className="h-4 w-4" />
                        Reset
                    </button>

                    <button
                        type="submit"
                        disabled={isSubmitting}
                        className="flex items-center justify-center gap-2 rounded-lg bg-[#3730A3] px-5 py-2.5 text-sm font-medium text-white transition hover:bg-indigo-800 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                        {isSubmitting ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                            <User className="h-4 w-4" />
                        )}
                        {isSubmitting ? "Registering..." : "Register Teacher"}
                    </button>
                </div>
            </form>
        </div>
    );
}
