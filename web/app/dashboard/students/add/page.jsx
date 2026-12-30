
"use client";

import { useEffect, useMemo, useState } from "react";
import {
    AlertTriangle,
    Banknote,
    BookOpen,
    CalendarDays,
    CircleCheck,
    Calculator,
    Droplets,
    Eye,
    EyeOff,
    GraduationCap,
    Hash,
    Image as ImageIcon,
    Loader2,
    LockKeyhole,
    MapPin,
    Phone,
    RotateCcw,
    School,
    User,
    Users,
} from "lucide-react";
import { toast } from "sonner";
import { Badge, SectionCard } from "@/components/dashboard/widgets";

const API_URL =
  typeof window === "undefined" ? process.env.NEXT_PUBLIC_API_URL : "";
  
const initialForm = {
    // Personal Information
    name: "",
    dateOfBirth: "",
    gender: "",
    bloodGroup: "",
    phone: "",
    image: "",
    address: "",
    temporaryPassword: "",

    // Academic Information
    admissionDate: "",
    academicYear: "",
    classId: "",
    className: "",
    sectionId: "",
    sectionName: "",
    rollNumber: "",

    // Guardian Information
    guardianName: "",
    guardianRelationship: "",
    guardianPhone: "",
    guardianAddress: "",

    // Payment Information
    totalFee: "",
    paidAmount: "",
    paymentDate: "",
};

const inputClassName =
    "w-full rounded-xl border border-indigo-100 bg-[#F8F7FF]/60 px-4 py-2.5 text-sm text-gray-800 outline-none transition placeholder:text-gray-400 focus:border-[#3730A3] focus:bg-white focus:ring-2 focus:ring-indigo-100 disabled:cursor-not-allowed disabled:opacity-60";

const primaryButtonClassName =
    "inline-flex items-center justify-center gap-2 rounded-xl bg-[#3730A3] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-800 disabled:cursor-not-allowed disabled:opacity-60";

const secondaryButtonClassName =
    "inline-flex items-center justify-center gap-2 rounded-xl border border-indigo-100 bg-white px-4 py-2.5 text-sm font-semibold text-[#3730A3] transition hover:bg-indigo-50 disabled:cursor-not-allowed disabled:opacity-60";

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

// Payment Status Badge Colors
const paymentStatusStyles = {
    PAID: "bg-emerald-100 text-emerald-700",
    PARTIAL: "bg-amber-100 text-amber-700",
    UNPAID: "bg-red-100 text-red-700",
};

export default function AdminStudentRegistrationPage() {
    const [form, setForm] = useState(initialForm);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const [successInfo, setSuccessInfo] = useState(null);

    // Academic structure options
    const [academicYears, setAcademicYears] = useState([]);
    const [classes, setClasses] = useState([]);
    const [sections, setSections] = useState([]);

    const [selectedClassId, setSelectedClassId] = useState("");
    const [yearsLoading, setYearsLoading] = useState(true);
    const [classesLoading, setClassesLoading] = useState(true);
    const [sectionsLoading, setSectionsLoading] = useState(false);

    // Load academic years and classes
    useEffect(() => {
        let cancelled = false;

        const loadAcademicOptions = async () => {
            try {
                setYearsLoading(true);
                setClassesLoading(true);

                const [yearsResponse, classesResponse] = await Promise.all([
                    fetch(`${API_URL}/api/academics/years`, {
                        credentials: "include",
                    }),
                    fetch(`${API_URL}/api/academics/classes`, {
                        credentials: "include",
                    }),
                ]);

                const yearsResult = await yearsResponse.json();
                const classesResult = await classesResponse.json();

                if (!yearsResponse.ok) {
                    throw new Error(
                        yearsResult.message || "Failed to fetch academic years."
                    );
                }

                if (!classesResponse.ok) {
                    throw new Error(
                        classesResult.message || "Failed to fetch classes."
                    );
                }

                if (cancelled) return;

                const yearsData = yearsResult.data || [];

                setAcademicYears(yearsData);

                const currentYear = yearsData.find((year) => year.isCurrent);

                if (currentYear) {
                    setForm((prev) =>
                        prev.academicYear
                            ? prev
                            : { ...prev, academicYear: currentYear.name }
                    );
                }

                setClasses(classesResult.data || []);
            } catch (error) {
                if (!cancelled) toast.error(error.message);
            } finally {
                if (!cancelled) {
                    setYearsLoading(false);
                    setClassesLoading(false);
                }
            }
        };

        loadAcademicOptions();

        return () => {
            cancelled = true;
        };
    }, []);

    // Load sections for the selected class
    useEffect(() => {
        if (!selectedClassId) {
            setSections([]);
            return;
        }

        let cancelled = false;

        const loadSections = async () => {
            try {
                setSectionsLoading(true);

                const response = await fetch(
                    `${API_URL}/api/academics/sections?classId=${encodeURIComponent(selectedClassId)}`,
                    { credentials: "include" }
                );

                const result = await response.json();

                if (!response.ok) {
                    throw new Error(
                        result.message || "Failed to fetch sections."
                    );
                }

                if (!cancelled) {
                    setSections(result.data || []);
                }
            } catch (error) {
                if (!cancelled) {
                    setSections([]);
                    toast.error(error.message);
                }
            } finally {
                if (!cancelled) setSectionsLoading(false);
            }
        };

        loadSections();

        return () => {
            cancelled = true;
        };
    }, [selectedClassId]);

    // Payment preview
    const parsedTotalFee =
        form.totalFee.trim() === "" ? NaN : Number(form.totalFee);

    const parsedPaidAmount =
        form.paidAmount.trim() === "" ? 0 : Number(form.paidAmount);

    const exceedsTotalFee =
        Number.isFinite(parsedTotalFee) &&
        Number.isFinite(parsedPaidAmount) &&
        parsedPaidAmount > parsedTotalFee;

    const dueAmountPreview = useMemo(() => {
        if (
            !Number.isFinite(parsedTotalFee) ||
            !Number.isFinite(parsedPaidAmount) ||
            exceedsTotalFee
        ) {
            return "";
        }

        return (parsedTotalFee - parsedPaidAmount).toFixed(2);
    }, [parsedTotalFee, parsedPaidAmount, exceedsTotalFee]);

    const paymentStatusPreview = useMemo(() => {
        if (
            !Number.isFinite(parsedTotalFee) ||
            !Number.isFinite(parsedPaidAmount) ||
            exceedsTotalFee
        ) {
            return "";
        }

        if (parsedTotalFee === 0 || parsedPaidAmount === 0) {
            return "UNPAID";
        }

        if (parsedPaidAmount < parsedTotalFee) {
            return "PARTIAL";
        }

        if (
            parsedPaidAmount === parsedTotalFee &&
            parsedTotalFee > 0
        ) {
            return "PAID";
        }

        return "";
    }, [parsedTotalFee, parsedPaidAmount, exceedsTotalFee]);

    // Handle Form Input Changes
    const handleChange = (field) => (e) => {
        setForm((prev) => ({
            ...prev,
            [field]: e.target.value,
        }));

        if (successInfo) setSuccessInfo(null);
    };

    // Handle Class Selection
    const handleClassSelect = (e) => {
        const classId = e.target.value;

        const selectedClass = classes.find(
            (cls) => cls.classId === classId
        );

        setSelectedClassId(classId);
        setSections([]);

        setForm((prev) => ({
            ...prev,
            classId,
            className: selectedClass?.name || "",
            sectionId: "",
            sectionName: "",
        }));

        if (successInfo) setSuccessInfo(null);
    };

    // Handle Section Selection
    const handleSectionSelect = (e) => {
        const sectionId = e.target.value;

        const selectedSection = sections.find(
            (section) => section.sectionId === sectionId
        );

        setForm((prev) => ({
            ...prev,
            sectionId,
            sectionName: selectedSection?.name || "",
        }));

        if (successInfo) setSuccessInfo(null);
    };

    // Reset Form
    const handleReset = () => {
        const currentYear = academicYears.find(
            (year) => year.isCurrent
        );

        setForm({
            ...initialForm,
            academicYear: currentYear?.name || "",
        });

        setSelectedClassId("");
        setSections([]);
        setSuccessInfo(null);
    };

    // Register Student
    const handleSubmit = async (e) => {
        e.preventDefault();

        if (
            !form.academicYear ||
            !form.classId ||
            !form.className ||
            !form.sectionId ||
            !form.sectionName
        ) {
            return toast.error(
                "Please select the academic year, class, and section."
            );
        }

        if (form.temporaryPassword.length < 8) {
            return toast.error(
                "Temporary password must be at least 8 characters."
            );
        }

        if (!/^\d{4}-\d{4}$/.test(form.academicYear.trim())) {
            return toast.error(
                "Academic year must be in YYYY-YYYY format."
            );
        }

        if (!Number.isFinite(parsedTotalFee)) {
            return toast.error(
                "Total fee is required and must be a number greater than or equal to 0."
            );
        }

        if (exceedsTotalFee) {
            return toast.error(
                "Paid amount cannot exceed total fee."
            );
        }

        try {
            setIsSubmitting(true);

            const response = await fetch(`${API_URL}/api/students`, {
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
                    image: form.image,
                    phone: form.phone,
                    address: form.address,

                    admissionDate: form.admissionDate,
                    academicYear: form.academicYear,

                    // Academic IDs and names
                    classId: form.classId,
                    className: form.className,
                    sectionId: form.sectionId,
                    sectionName: form.sectionName,

                    rollNumber: form.rollNumber,

                    guardianName: form.guardianName,
                    guardianRelationship: form.guardianRelationship,
                    guardianPhone: form.guardianPhone,
                    guardianAddress: form.guardianAddress,

                    temporaryPassword: form.temporaryPassword,

                    // Payment Information
                    totalFee: parsedTotalFee,
                    paidAmount: Number.isFinite(parsedPaidAmount)
                        ? parsedPaidAmount
                        : 0,
                    paymentDate: form.paymentDate || null,
                }),
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(
                    result.message || "Failed to register student."
                );
            }

            // Keep login credentials visible
            setSuccessInfo({
                studentId: result.data?.studentId,
                loginEmail: result.data?.loginEmail,
                temporaryPassword: form.temporaryPassword,
            });

            setForm({
                ...initialForm,
                academicYear:
                    academicYears.find((year) => year.isCurrent)?.name || "",
            });

            setSelectedClassId("");
            setSections([]);

            toast.success("Student registered successfully.");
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
                <h2 className="text-2xl font-bold tracking-tight text-[#1F2937] sm:text-3xl">
                    Register New Student
                </h2>

                <p className="mt-1.5 text-sm leading-relaxed text-gray-500 sm:text-base">
                    Create a student login account and record the initial payment information.
                </p>
            </div>

            {/* Registration Success */}
            {successInfo && (
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 shadow-sm sm:p-6">
                    <h3 className="flex items-center gap-2 text-base font-bold tracking-tight text-emerald-800 sm:text-lg">
                        <CircleCheck className="h-5 w-5 shrink-0" />
                        Student Registered Successfully
                    </h3>

                    <p className="mt-1 text-sm leading-relaxed text-emerald-700">
                        Share these login credentials with the student or guardian.
                    </p>

                    <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
                        <div className="rounded-xl border border-emerald-100 bg-white/70 p-4">
                            <p className="text-xs font-medium text-emerald-600">
                                Student ID
                            </p>
                            <p className="mt-1 break-all text-sm font-semibold text-emerald-900">
                                {successInfo.studentId || "Not provided"}
                            </p>
                        </div>

                        <div className="rounded-xl border border-emerald-100 bg-white/70 p-4">
                            <p className="text-xs font-medium text-emerald-600">
                                Login Email
                            </p>
                            <p className="mt-1 break-all text-sm font-semibold text-emerald-900">
                                {successInfo.loginEmail || "Not provided"}
                            </p>
                        </div>

                        <div className="rounded-xl border border-emerald-100 bg-white/70 p-4">
                            <p className="text-xs font-medium text-emerald-600">
                                Temporary Password
                            </p>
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
                    subtitle="Student's personal details and login password."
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

                        <FormField icon={Phone} label="Phone Number">
                            <input
                                type="tel"
                                value={form.phone}
                                onChange={handleChange("phone")}
                                placeholder="Enter phone number"
                                autoComplete="tel"
                                className={inputClassName}
                            />
                        </FormField>

                        <FormField icon={ImageIcon} label="Photo URL">
                            <input
                                type="text"
                                value={form.image}
                                onChange={handleChange("image")}
                                placeholder="Enter photo URL (optional)"
                                className={inputClassName}
                            />
                        </FormField>

                        <FormField
                            icon={MapPin}
                            label="Address"
                            required
                            className="sm:col-span-2"
                        >
                            <textarea
                                value={form.address}
                                onChange={handleChange("address")}
                                placeholder="Enter student address"
                                autoComplete="street-address"
                                required
                                rows={3}
                                className={`${inputClassName} resize-none`}
                            />
                        </FormField>

                        <FormField
                            icon={LockKeyhole}
                            label="Temporary Password"
                            required
                            className="sm:col-span-2"
                        >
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
                                    aria-label={
                                        showPassword ? "Hide password" : "Show password"
                                    }
                                >
                                    {showPassword ? (
                                        <EyeOff className="h-5 w-5" />
                                    ) : (
                                        <Eye className="h-5 w-5" />
                                    )}
                                </button>
                            </div>

                            <p className="mt-1 text-xs text-gray-500">
                                Password must be at least 8 characters. This will be the student's login password.
                            </p>
                        </FormField>
                    </div>
                </SectionCard>

                {/* Academic Information */}
                <SectionCard
                    title="Academic Information"
                    subtitle="Admission and academic details."
                >
                    <div className="grid gap-5 sm:grid-cols-2">
                        <FormField icon={CalendarDays} label="Admission Date" required>
                            <input
                                type="date"
                                value={form.admissionDate}
                                onChange={handleChange("admissionDate")}
                                required
                                className={inputClassName}
                            />
                        </FormField>

                        <FormField icon={BookOpen} label="Academic Year" required>
                            <select
                                value={form.academicYear}
                                onChange={handleChange("academicYear")}
                                required
                                disabled={yearsLoading}
                                className={`${inputClassName} disabled:bg-gray-50`}
                            >
                                <option value="" disabled>
                                    {yearsLoading
                                        ? "Loading academic years..."
                                        : "Select academic year"}
                                </option>

                                {academicYears.map((year) => (
                                    <option key={year.yearId} value={year.name}>
                                        {year.name}
                                        {year.isCurrent ? " (Current)" : ""}
                                    </option>
                                ))}
                            </select>

                            {!yearsLoading && academicYears.length === 0 && (
                                <p className="mt-1 text-xs text-red-600">
                                    No active academic years found. Create one on the Academic Years page first.
                                </p>
                            )}
                        </FormField>

                        <FormField icon={GraduationCap} label="Class" required>
                            <select
                                value={selectedClassId}
                                onChange={handleClassSelect}
                                required
                                disabled={classesLoading}
                                className={`${inputClassName} disabled:bg-gray-50`}
                            >
                                <option value="" disabled>
                                    {classesLoading
                                        ? "Loading classes..."
                                        : "Select class"}
                                </option>

                                {classes.map((cls) => (
                                    <option key={cls.classId} value={cls.classId}>
                                        {cls.name}
                                    </option>
                                ))}
                            </select>

                            {!classesLoading && classes.length === 0 && (
                                <p className="mt-1 text-xs text-red-600">
                                    No active classes found. Create one on the Classes &amp; Sections page first.
                                </p>
                            )}
                        </FormField>

                        <FormField icon={School} label="Section" required>
                            <select
                                value={form.sectionId}
                                onChange={handleSectionSelect}
                                required
                                disabled={!selectedClassId || sectionsLoading}
                                className={`${inputClassName} disabled:bg-gray-50`}
                            >
                                <option value="" disabled>
                                    {!selectedClassId
                                        ? "Select a class first"
                                        : sectionsLoading
                                          ? "Loading sections..."
                                          : sections.length > 0
                                            ? "Select section"
                                            : "No active sections for this class"}
                                </option>

                                {sections.map((section) => (
                                    <option
                                        key={section.sectionId}
                                        value={section.sectionId}
                                    >
                                        {section.name}
                                    </option>
                                ))}
                            </select>

                            {selectedClassId &&
                                !sectionsLoading &&
                                sections.length === 0 && (
                                    <p className="mt-1 text-xs text-red-600">
                                        No active sections exist for the selected class. Add one on the Classes &amp; Sections page first.
                                    </p>
                                )}
                        </FormField>

                        <FormField icon={Hash} label="Roll Number" required>
                            <input
                                type="text"
                                value={form.rollNumber}
                                onChange={handleChange("rollNumber")}
                                placeholder="Enter roll number"
                                required
                                className={inputClassName}
                            />
                        </FormField>
                    </div>
                </SectionCard>

                {/* Guardian Information */}
                <SectionCard
                    title="Guardian Information"
                    subtitle="Guardian contact information."
                >
                    <div className="grid gap-5 sm:grid-cols-2">
                        <FormField icon={Users} label="Guardian Name" required>
                            <input
                                type="text"
                                value={form.guardianName}
                                onChange={handleChange("guardianName")}
                                placeholder="Enter guardian name"
                                required
                                className={inputClassName}
                            />
                        </FormField>

                        <FormField icon={User} label="Relationship" required>
                            <input
                                type="text"
                                value={form.guardianRelationship}
                                onChange={handleChange("guardianRelationship")}
                                placeholder="Example: Father, Mother"
                                required
                                className={inputClassName}
                            />
                        </FormField>

                        <FormField icon={Phone} label="Guardian Phone" required>
                            <input
                                type="tel"
                                value={form.guardianPhone}
                                onChange={handleChange("guardianPhone")}
                                placeholder="Enter guardian phone"
                                autoComplete="tel"
                                required
                                className={inputClassName}
                            />
                        </FormField>

                        <FormField
                            icon={MapPin}
                            label="Guardian Address"
                            className="sm:col-span-2"
                        >
                            <textarea
                                value={form.guardianAddress}
                                onChange={handleChange("guardianAddress")}
                                placeholder="Enter guardian address (optional)"
                                rows={3}
                                className={`${inputClassName} resize-none`}
                            />
                        </FormField>
                    </div>
                </SectionCard>

                {/* Payment Information */}
                <SectionCard
                    title="Payment Information"
                    subtitle="Record the payment received during registration (manual entry)."
                >
                    <div className="grid gap-5 sm:grid-cols-2">
                        <FormField icon={Banknote} label="Total Fee" required>
                            <input
                                type="number"
                                value={form.totalFee}
                                onChange={handleChange("totalFee")}
                                placeholder="Enter total fee"
                                required
                                min="0"
                                step="0.01"
                                inputMode="decimal"
                                className={inputClassName}
                            />
                        </FormField>

                        <FormField icon={Banknote} label="Paid Amount">
                            <input
                                type="number"
                                value={form.paidAmount}
                                onChange={handleChange("paidAmount")}
                                placeholder="0.00"
                                min="0"
                                step="0.01"
                                inputMode="decimal"
                                className={inputClassName}
                            />
                        </FormField>

                        <FormField icon={CalendarDays} label="Payment Date">
                            <input
                                type="date"
                                value={form.paymentDate}
                                onChange={handleChange("paymentDate")}
                                className={inputClassName}
                            />
                        </FormField>

                        <FormField icon={Calculator} label="Due Amount">
                            <input
                                type="text"
                                value={dueAmountPreview}
                                placeholder="Calculated automatically"
                                readOnly
                                aria-readonly="true"
                                className={`${inputClassName} bg-indigo-50/40 text-gray-500`}
                            />
                        </FormField>

                        <FormField icon={CircleCheck} label="Payment Status">
                            <div className="flex min-h-[42px] items-center rounded-xl border border-indigo-100 bg-[#F8F7FF]/60 px-4 py-2.5">
                                {paymentStatusPreview ? (
                                    <Badge
                                        className={paymentStatusStyles[paymentStatusPreview]}
                                    >
                                        {paymentStatusPreview}
                                    </Badge>
                                ) : (
                                    <span className="text-sm text-gray-400">
                                        Enter the total fee to preview
                                    </span>
                                )}
                            </div>
                        </FormField>

                        {exceedsTotalFee && (
                            <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 sm:col-span-2">
                                <AlertTriangle className="h-4 w-4 shrink-0" />
                                Paid amount cannot exceed total fee.
                            </div>
                        )}
                    </div>
                </SectionCard>

                {/* Form Actions */}
                <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                    <button
                        type="button"
                        onClick={handleReset}
                        disabled={isSubmitting}
                        className={`${secondaryButtonClassName} w-full sm:w-auto`}
                    >
                        <RotateCcw className="h-4 w-4" />
                        Reset
                    </button>

                    <button
                        type="submit"
                        disabled={isSubmitting || exceedsTotalFee}
                        className={`${primaryButtonClassName} w-full sm:w-auto`}
                    >
                        {isSubmitting ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                            <GraduationCap className="h-4 w-4" />
                        )}

                        {isSubmitting
                            ? "Registering..."
                            : "Register Student"}
                    </button>
                </div>
            </form>
        </div>
    );
}
