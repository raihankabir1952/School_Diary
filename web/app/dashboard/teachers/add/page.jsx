
"use client";

import { useEffect, useState } from "react";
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
    Plus,
    RotateCcw,
    School,
    Trash2,
    User,
    Users,
} from "lucide-react";
import { toast } from "sonner";
import { SectionCard } from "@/components/dashboard/widgets";
import SubjectMultiSelect from "@/components/dashboard/SubjectMultiSelect";

const API_URL =
  typeof window === "undefined" ? process.env.NEXT_PUBLIC_API_URL : "";
  
const initialForm = {
    name: "",
    dateOfBirth: "",
    gender: "",
    bloodGroup: "",
    phone: "",
    image: "",
    address: "",
    qualification: "",
    designation: "",
    joiningDate: "",
    employmentType: "Full-time",
    temporaryPassword: "",
};

const inputClassName =
    "w-full rounded-xl border border-indigo-100 bg-[#F8F7FF]/60 px-4 py-2.5 text-sm text-gray-800 outline-none transition placeholder:text-gray-400 focus:border-[#3730A3] focus:bg-white focus:ring-2 focus:ring-indigo-100 disabled:cursor-not-allowed disabled:opacity-60";

const primaryButtonClassName =
    "inline-flex items-center justify-center gap-2 rounded-xl bg-[#3730A3] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-800 disabled:cursor-not-allowed disabled:opacity-60";

const secondaryButtonClassName =
    "inline-flex items-center justify-center gap-2 rounded-xl border border-indigo-100 bg-white px-4 py-2.5 text-sm font-semibold text-[#3730A3] transition hover:bg-indigo-50 disabled:cursor-not-allowed disabled:opacity-60";

const labelClassName =
    "mb-2 flex items-center gap-2 text-sm font-medium text-gray-700";

function FormField({ label, icon: Icon, children, required = false }) {
    return (
        <div>
            <label className={labelClassName}>
                {Icon && (
                    <Icon className="h-4 w-4 shrink-0 text-[#3730A3]" />
                )}
                {label}
                {required && <span className="text-red-600">*</span>}
            </label>
            {children}
        </div>
    );
}

export default function AddTeacherPage() {
    const [form, setForm] = useState(initialForm);
    const [classes, setClasses] = useState([]);
    const [sections, setSections] = useState([]);
    const [subjects, setSubjects] = useState([]);

    const [draftAssignment, setDraftAssignment] = useState({
        classId: "",
        sectionId: "",
        subjectIds: [],
    });

    const [assignedAssignments, setAssignedAssignments] = useState([]);

    const [isLoadingClasses, setIsLoadingClasses] = useState(true);
    const [isLoadingDetails, setIsLoadingDetails] = useState(false);
    const [subjectsError, setSubjectsError] = useState(null);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const [successInfo, setSuccessInfo] = useState(null);

    // Load active classes
    useEffect(() => {
        const loadClasses = async () => {
            try {
                const response = await fetch(
                    `${API_URL}/api/academics/classes?status=ACTIVE`,
                    { credentials: "include" }
                );

                const result = await response.json();

                if (!response.ok || !result.success) {
                    throw new Error(result.message || "Failed to load classes.");
                }

                setClasses(result.data || []);
            } catch (error) {
                toast.error(error.message || "Failed to load classes.");
            } finally {
                setIsLoadingClasses(false);
            }
        };

        loadClasses();
    }, []);

    // Load sections and assigned subjects when class changes
    useEffect(() => {
        const loadClassDetails = async () => {
            if (!draftAssignment.classId) {
                setSections([]);
                setSubjects([]);
                setSubjectsError(null);
                return;
            }

            setIsLoadingDetails(true);
            setSections([]);
            setSubjects([]);
            setSubjectsError(null);

            try {
                const [sectionResponse, subjectResponse] = await Promise.all([
                    fetch(
                        `${API_URL}/api/academics/sections?classId=${encodeURIComponent(
                            draftAssignment.classId
                        )}&status=ACTIVE`,
                        { credentials: "include" }
                    ),
                    fetch(
                        `${API_URL}/api/academics/classes/${encodeURIComponent(
                            draftAssignment.classId
                        )}/subjects`,
                        { credentials: "include" }
                    ),
                ]);

                const [sectionResult, subjectResult] = await Promise.all([
                    sectionResponse.json(),
                    subjectResponse.json(),
                ]);

                if (!sectionResponse.ok || !sectionResult.success) {
                    throw new Error(
                        sectionResult.message || "Failed to load sections."
                    );
                }

                if (!subjectResponse.ok || !subjectResult.success) {
                    const message =
                        subjectResult.message || "Failed to load subjects.";

                    setSubjectsError(message);
                    throw new Error(message);
                }

                setSections(sectionResult.data || []);

                const activeSubjects = (
                    subjectResult.data?.assignments || []
                ).filter(
                    (item) =>
                        item.status === "ACTIVE" &&
                        item.subjectStatus === "ACTIVE"
                );

                setSubjects(activeSubjects);
            } catch (error) {
                toast.error(error.message || "Failed to load class information.");
            } finally {
                setIsLoadingDetails(false);
            }
        };

        loadClassDetails();
    }, [draftAssignment.classId]);

    const handleChange = (event) => {
        const { name, value } = event.target;

        setForm((previous) => ({
            ...previous,
            [name]: value,
        }));
    };

    const handleClassChange = (classId) => {
        setDraftAssignment({
            classId,
            sectionId: "",
            subjectIds: [],
        });
    };

    const addAssignment = () => {
        const { classId, sectionId, subjectIds } = draftAssignment;

        if (!classId) {
            toast.error("Please select a class.");
            return;
        }

        if (!sectionId) {
            toast.error("Please select a section.");
            return;
        }

        if (subjectIds.length === 0) {
            toast.error("Please select at least one subject.");
            return;
        }

        const alreadyExists = assignedAssignments.some(
            (item) =>
                item.classId === classId &&
                item.sectionId === sectionId
        );

        if (alreadyExists) {
            toast.error("This class and section are already assigned.");
            return;
        }

        setAssignedAssignments((previous) => [
            ...previous,
            {
                classId,
                sectionId,
                subjectIds: [...subjectIds],
            },
        ]);

        setDraftAssignment({
            classId: "",
            sectionId: "",
            subjectIds: [],
        });

        toast.success("Assignment added.");
    };

    const removeAssignment = (index) => {
        setAssignedAssignments((previous) =>
            previous.filter((_, itemIndex) => itemIndex !== index)
        );
    };

    const getClassName = (classId) =>
        classes.find((item) => item.classId === classId)?.name || classId;

    const getSectionName = (sectionId) =>
        sections.find((item) => item.sectionId === sectionId)?.name ||
        sectionId;

    const getAssignmentClassName = (classId) =>
        assignedAssignments.length
            ? classes.find((item) => item.classId === classId)?.name || classId
            : classId;

    const getSubjectName = (subjectId) => {
        const subject = subjects.find(
            (item) => item.subjectId === subjectId
        );

        return subject?.subjectName || subjectId;
    };

    const handleReset = () => {
        setForm(initialForm);
        setDraftAssignment({
            classId: "",
            sectionId: "",
            subjectIds: [],
        });
        setAssignedAssignments([]);
        setSuccessInfo(null);
    };

    const handleSubmit = async (event) => {
        event.preventDefault();

        if (!form.name.trim()) {
            toast.error("Teacher name is required.");
            return;
        }

        if (!form.temporaryPassword || form.temporaryPassword.length < 8) {
            toast.error("Temporary password must be at least 8 characters.");
            return;
        }

        setIsSubmitting(true);

        try {
            const payload = {
                ...form,
                name: form.name.trim(),
                phone: form.phone.trim(),
                address: form.address.trim(),
                qualification: form.qualification.trim(),
                designation: form.designation.trim(),

                // New assignment structure
                assignedAssignments,

                // Keep legacy fields for backward compatibility
                assignedSubjects: [],
                assignedClasses: [],
                assignedSections: [],
            };

            const response = await fetch(`${API_URL}/api/teachers`, {
                method: "POST",
                credentials: "include",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify(payload),
            });

            const result = await response.json();

            if (!response.ok || !result.success) {
                throw new Error(result.message || "Failed to register teacher.");
            }

            setSuccessInfo({
                teacherId: result.data?.teacherId,
                loginEmail: result.data?.loginEmail,
                temporaryPassword: form.temporaryPassword,
            });

            toast.success(result.message || "Teacher registered successfully.");
            setForm(initialForm);
            setDraftAssignment({
                classId: "",
                sectionId: "",
                subjectIds: [],
            });
            setAssignedAssignments([]);
        } catch (error) {
            toast.error(error.message || "Failed to register teacher.");
        } finally {
            setIsSubmitting(false);
        }
    };

    if (successInfo) {
        return (
            <div className="mx-auto max-w-2xl space-y-6">
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-center shadow-sm sm:p-6">
                    <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100">
                        <CircleCheck className="h-9 w-9 text-emerald-600" />
                    </div>

                    <h2 className="text-xl font-bold tracking-tight text-emerald-900 sm:text-2xl">
                        Teacher Registered Successfully!
                    </h2>

                    <p className="mt-2 text-sm text-emerald-700">
                        The teacher account has been created successfully.
                    </p>
                </div>

                <div className="rounded-2xl border border-indigo-100/70 bg-white p-5 shadow-sm sm:p-6">
                    <h3 className="mb-4 text-base font-bold tracking-tight text-[#1F2937] sm:text-lg">
                        Teacher Login Information
                    </h3>

                    <div className="space-y-3">
                        <div className="rounded-xl border border-indigo-50 bg-[#F8F7FF] p-4">
                            <p className="text-xs font-medium uppercase tracking-wide text-gray-500">Teacher ID</p>
                            <p className="mt-1 break-all text-sm font-semibold text-[#1F2937]">
                                {successInfo.teacherId || "Not available"}
                            </p>
                        </div>

                        <div className="rounded-xl border border-indigo-50 bg-[#F8F7FF] p-4">
                            <p className="text-xs font-medium uppercase tracking-wide text-gray-500">Login Email</p>
                            <p className="mt-1 break-all text-sm font-semibold text-[#1F2937]">
                                {successInfo.loginEmail || "Not available"}
                            </p>
                        </div>

                        <div className="rounded-xl border border-indigo-50 bg-[#F8F7FF] p-4">
                            <p className="text-xs font-medium uppercase tracking-wide text-gray-500">
                                Temporary Password
                            </p>
                            <p className="mt-1 break-all text-sm font-semibold text-[#1F2937]">
                                {successInfo.temporaryPassword}
                            </p>
                        </div>
                    </div>

                    <p className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-sm text-amber-800">
                        Please securely share these login credentials with the
                        teacher.
                    </p>
                </div>

                <button
                    type="button"
                    onClick={() => setSuccessInfo(null)}
                    className={`${primaryButtonClassName} w-full`}
                >
                    Register Another Teacher
                </button>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-2xl font-bold tracking-tight text-[#1F2937] sm:text-3xl">
                    Add New Teacher
                </h1>
                <p className="mt-1.5 text-sm leading-relaxed text-gray-500 sm:text-base">
                    Create a teacher profile and assign academic responsibilities.
                </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
                {/* Personal Information */}
                <SectionCard
                    title="Personal Information"
                    subtitle="Enter the teacher's personal details."
                >
                    <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                        <FormField label="Full Name" icon={User} required>
                            <input
                                name="name"
                                value={form.name}
                                onChange={handleChange}
                                className={inputClassName}
                                placeholder="Enter full name"
                                required
                            />
                        </FormField>

                        <FormField
                            label="Date of Birth"
                            icon={CalendarDays}
                            required
                        >
                            <input
                                type="date"
                                name="dateOfBirth"
                                value={form.dateOfBirth}
                                onChange={handleChange}
                                className={inputClassName}
                                required
                            />
                        </FormField>

                        <FormField label="Gender" icon={Users} required>
                            <select
                                name="gender"
                                value={form.gender}
                                onChange={handleChange}
                                className={inputClassName}
                                required
                            >
                                <option value="">Select gender</option>
                                <option value="Male">Male</option>
                                <option value="Female">Female</option>
                                <option value="Other">Other</option>
                            </select>
                        </FormField>

                        <FormField label="Blood Group" icon={Droplets}>
                            <select
                                name="bloodGroup"
                                value={form.bloodGroup}
                                onChange={handleChange}
                                className={inputClassName}
                            >
                                <option value="">Select blood group</option>
                                {[
                                    "A+",
                                    "A-",
                                    "B+",
                                    "B-",
                                    "AB+",
                                    "AB-",
                                    "O+",
                                    "O-",
                                ].map((group) => (
                                    <option key={group} value={group}>
                                        {group}
                                    </option>
                                ))}
                            </select>
                        </FormField>

                        <FormField label="Phone Number" icon={Phone} required>
                            <input
                                name="phone"
                                value={form.phone}
                                onChange={handleChange}
                                className={inputClassName}
                                placeholder="Enter phone number"
                                required
                            />
                        </FormField>

                        <FormField label="Profile Image URL" icon={ImageIcon}>
                            <input
                                name="image"
                                type="url"
                                value={form.image}
                                onChange={handleChange}
                                className={inputClassName}
                                placeholder="https://example.com/image.jpg"
                            />
                        </FormField>

                        <div className="md:col-span-2">
                            <FormField label="Address" icon={MapPin} required>
                                <textarea
                                    name="address"
                                    value={form.address}
                                    onChange={handleChange}
                                    className={inputClassName}
                                    rows={3}
                                    placeholder="Enter full address"
                                    required
                                />
                            </FormField>
                        </div>
                    </div>
                </SectionCard>

                {/* Professional Information */}
                <SectionCard
                    title="Professional Information"
                    subtitle="Enter employment details and academic assignments."
                >
                    <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                        <FormField
                            label="Qualification"
                            icon={GraduationCap}
                            required
                        >
                            <input
                                name="qualification"
                                value={form.qualification}
                                onChange={handleChange}
                                className={inputClassName}
                                placeholder="e.g. BSc in Mathematics"
                                required
                            />
                        </FormField>

                        <FormField label="Designation" icon={Briefcase} required>
                            <input
                                name="designation"
                                value={form.designation}
                                onChange={handleChange}
                                className={inputClassName}
                                placeholder="e.g. Senior Teacher"
                                required
                            />
                        </FormField>

                        <FormField
                            label="Joining Date"
                            icon={CalendarDays}
                            required
                        >
                            <input
                                type="date"
                                name="joiningDate"
                                value={form.joiningDate}
                                onChange={handleChange}
                                className={inputClassName}
                                required
                            />
                        </FormField>

                        <FormField label="Employment Type" icon={Briefcase} required>
                            <select
                                name="employmentType"
                                value={form.employmentType}
                                onChange={handleChange}
                                className={inputClassName}
                                required
                            >
                                <option value="Full-time">Full-time</option>
                                <option value="Part-time">Part-time</option>
                                <option value="Contract">Contract</option>
                            </select>
                        </FormField>
                    </div>

                    {/* Academic Assignments */}
                    <div className="mt-8 border-t border-indigo-50 pt-6">
                        <div className="mb-5">
                            <h3 className="flex items-center gap-2 text-base font-bold tracking-tight text-[#1F2937]">
                                <School className="h-5 w-5 shrink-0 text-[#3730A3]" />
                                Academic Assignments
                            </h3>
                            <p className="mt-1 text-sm leading-relaxed text-gray-500">
                                Select a class, its section, and the subjects
                                assigned to this teacher.
                            </p>
                        </div>

                        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                            <FormField label="Class" required>
                                <select
                                    value={draftAssignment.classId}
                                    onChange={(event) =>
                                        handleClassChange(event.target.value)
                                    }
                                    className={inputClassName}
                                    disabled={isLoadingClasses}
                                >
                                    <option value="">
                                        {isLoadingClasses
                                            ? "Loading classes..."
                                            : "Select class"}
                                    </option>

                                    {classes.map((item) => (
                                        <option
                                            key={item.classId}
                                            value={item.classId}
                                        >
                                            {item.name}
                                        </option>
                                    ))}
                                </select>
                            </FormField>

                            <FormField label="Section" required>
                                <select
                                    value={draftAssignment.sectionId}
                                    onChange={(event) =>
                                        setDraftAssignment((previous) => ({
                                            ...previous,
                                            sectionId: event.target.value,
                                        }))
                                    }
                                    className={inputClassName}
                                    disabled={
                                        !draftAssignment.classId ||
                                        isLoadingDetails
                                    }
                                >
                                    <option value="">
                                        {isLoadingDetails
                                            ? "Loading sections..."
                                            : "Select section"}
                                    </option>

                                    {sections.map((item) => (
                                        <option
                                            key={item.sectionId}
                                            value={item.sectionId}
                                        >
                                            {item.name}
                                        </option>
                                    ))}
                                </select>
                            </FormField>
                        </div>

                        <div className="mt-5">
                            <FormField label="Subjects" required>
                                {!draftAssignment.classId ? (
                                    <p className="rounded-xl border border-dashed border-indigo-200 bg-white/70 p-4 text-sm text-gray-500">
                                        Select a class first to see its assigned
                                        subjects.
                                    </p>
                                ) : (
                                    <SubjectMultiSelect
                                        options={subjects}
                                        value={draftAssignment.subjectIds}
                                        onChange={(subjectIds) =>
                                            setDraftAssignment((previous) => ({
                                                ...previous,
                                                subjectIds,
                                            }))
                                        }
                                        loading={isLoadingDetails}
                                        error={subjectsError}
                                        className={inputClassName}
                                        placeholder="Select subjects for this class"
                                        emptyMessage="No active subjects are assigned to this class."
                                    />
                                )}
                            </FormField>
                        </div>

                        <button
                            type="button"
                            onClick={addAssignment}
                            disabled={isLoadingDetails}
                            className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-indigo-100 bg-indigo-50 px-4 py-2.5 text-sm font-semibold text-[#3730A3] transition hover:bg-indigo-100 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
                        >
                            <Plus className="h-4 w-4" />
                            Add Assignment
                        </button>

                        {/* Added assignments */}
                        <div className="mt-6">
                            <div className="mb-3 flex items-center justify-between">
                                <h4 className="text-sm font-semibold text-[#1F2937]">
                                    Added Assignments
                                </h4>
                                <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-[#3730A3]">
                                    {assignedAssignments.length} added
                                </span>
                            </div>

                            {assignedAssignments.length === 0 ? (
                                <div className="rounded-xl border border-dashed border-indigo-200 bg-white/70 p-5 text-center text-sm text-gray-500">
                                    No assignments added yet.
                                </div>
                            ) : (
                                <div className="space-y-3">
                                    {assignedAssignments.map((assignment, index) => (
                                        <div
                                            key={`${assignment.classId}-${assignment.sectionId}`}
                                            className="flex flex-col justify-between gap-3 rounded-xl border border-indigo-50 bg-[#F8F7FF] p-4 sm:flex-row sm:items-start"
                                        >
                                            <div className="min-w-0">
                                                <p className="break-words font-semibold text-[#1F2937]">
                                                    {getClassName(
                                                        assignment.classId
                                                    )}{" "}
                                                    <span className="text-gray-400">
                                                        /
                                                    </span>{" "}
                                                    {assignment.sectionId}
                                                </p>

                                                <div className="mt-2 flex flex-wrap gap-2">
                                                    {assignment.subjectIds.map(
                                                        (subjectId) => (
                                                            <span
                                                                key={subjectId}
                                                                className="rounded-full bg-indigo-100 px-2.5 py-1 text-xs font-medium text-[#3730A3]"
                                                            >
                                                                {getSubjectName(
                                                                    subjectId
                                                                )}
                                                            </span>
                                                        )
                                                    )}
                                                </div>
                                            </div>

                                            <button
                                                type="button"
                                                onClick={() =>
                                                    removeAssignment(index)
                                                }
                                                className="inline-flex shrink-0 items-center gap-1 self-start rounded-lg border border-red-200 bg-white px-3 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-50"
                                            >
                                                <Trash2 className="h-4 w-4" />
                                                Remove
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                </SectionCard>

                {/* Account Information */}
                <SectionCard
                    title="Account Information"
                    subtitle="Set the initial login credentials for the teacher."
                >
                    <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                        <FormField
                            label="Temporary Password"
                            icon={LockKeyhole}
                            required
                        >
                            <div className="relative">
                                <input
                                    type={showPassword ? "text" : "password"}
                                    name="temporaryPassword"
                                    value={form.temporaryPassword}
                                    onChange={handleChange}
                                    className={`${inputClassName} pr-12`}
                                    placeholder="Minimum 8 characters"
                                    minLength={8}
                                    required
                                />

                                <button
                                    type="button"
                                    onClick={() =>
                                        setShowPassword((previous) => !previous)
                                    }
                                    className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 transition hover:text-[#3730A3]"
                                    aria-label={
                                        showPassword
                                            ? "Hide password"
                                            : "Show password"
                                    }
                                >
                                    {showPassword ? (
                                        <EyeOff className="h-5 w-5" />
                                    ) : (
                                        <Eye className="h-5 w-5" />
                                    )}
                                </button>
                            </div>
                        </FormField>

                        <FormField label="Account Status">
                            <input
                                value="ACTIVE"
                                readOnly
                                className={`${inputClassName} cursor-not-allowed bg-indigo-50/40 font-medium text-emerald-700`}
                            />
                        </FormField>
                    </div>
                </SectionCard>

                {/* Actions */}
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
                        disabled={isSubmitting}
                        className={`${primaryButtonClassName} w-full sm:w-auto`}
                    >
                        {isSubmitting ? (
                            <>
                                <Loader2 className="h-4 w-4 animate-spin" />
                                Registering...
                            </>
                        ) : (
                            <>
                                <CircleCheck className="h-4 w-4" />
                                Register Teacher
                            </>
                        )}
                    </button>
                </div>
            </form>
        </div>
    );
}
