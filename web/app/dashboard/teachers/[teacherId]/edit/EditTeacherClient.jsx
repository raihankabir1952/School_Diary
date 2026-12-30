"use client";

import { useEffect, useRef, useState } from "react";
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
import SubjectMultiSelect from "@/components/dashboard/SubjectMultiSelect";

const API_URL =
  typeof window === "undefined" ? process.env.NEXT_PUBLIC_API_URL : "";
  
// Selection IDs for legacy subject names that no longer match a subject.
const LEGACY_ID_PREFIX = "legacy:";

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

    // Structured Class / Section / Subject assignments (assignedAssignments)
    const [assignments, setAssignments] = useState([]);
    const [classes, setClasses] = useState([]);
    const [sections, setSections] = useState([]);
    const [subjectsByClass, setSubjectsByClass] = useState({});
    const [subjectsError, setSubjectsError] = useState(null);
    const [reloadKey, setReloadKey] = useState(0);

    // Legacy teachers (no structured rows): one global subject dropdown
    // backed by GET /api/academics/subjects. The selection is stored as
    // subject IDs; names that no longer match a subject keep a pseudo ID
    // so no existing data is lost.
    const [allSubjects, setAllSubjects] = useState([]);
    const [allSubjectsLoading, setAllSubjectsLoading] = useState(false);
    const [allSubjectsError, setAllSubjectsError] = useState(null);
    const [allSubjectsReloadKey, setAllSubjectsReloadKey] = useState(0);
    const [legacySelectedIds, setLegacySelectedIds] = useState([]);
    const legacyInitRef = useRef(false);

    // True when the teacher uses the structured assignment rows
    // (assignedAssignments) instead of the legacy subject name list.
    const hasStructuredAssignments =
        Array.isArray(teacher?.assignedAssignments) &&
        teacher.assignedAssignments.length > 0;

    useEffect(() => {
        if (!teacherId) return;

        // A new teacher id means a fresh legacy selection must be derived.
        legacyInitRef.current = false;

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
                    assignedClasses: (data.assignedClasses || []).join(", "),
                    assignedSections: (data.assignedSections || []).join(", "),
                });

                setAssignments(
                    Array.isArray(data.assignedAssignments)
                        ? data.assignedAssignments
                        : []
                );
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

    // Load class and section names so assignment rows can be labelled.
    useEffect(() => {
        let cancelled = false;

        const loadReference = async () => {
            try {
                const [classResponse, sectionResponse] = await Promise.all([
                    fetch(`${API_URL}/api/academics/classes?status=ACTIVE`, {
                        credentials: "include",
                    }),
                    fetch(`${API_URL}/api/academics/sections?status=ACTIVE`, {
                        credentials: "include",
                    }),
                ]);

                const [classResult, sectionResult] = await Promise.all([
                    classResponse.json(),
                    sectionResponse.json(),
                ]);

                if (!classResponse.ok || !classResult.success) {
                    throw new Error(
                        classResult.message || "Failed to load classes."
                    );
                }

                if (!sectionResponse.ok || !sectionResult.success) {
                    throw new Error(
                        sectionResult.message || "Failed to load sections."
                    );
                }

                if (cancelled) return;

                setClasses(classResult.data || []);
                setSections(sectionResult.data || []);
            } catch (err) {
                if (!cancelled) toast.error(err.message);
            }
        };

        loadReference();

        return () => {
            cancelled = true;
        };
    }, []);

    // Load the available subjects for every class used by the assignments.
    const assignedClassIds = [
        ...new Set(assignments.map((item) => item.classId)),
    ]
        .sort()
        .join(",");

    useEffect(() => {
        let cancelled = false;

        const loadSubjects = async () => {
            const classIds = assignedClassIds
                ? assignedClassIds.split(",")
                : [];

            if (classIds.length === 0) {
                setSubjectsByClass({});
                setSubjectsError(null);
                return;
            }

            try {
                setSubjectsError(null);

                const responses = await Promise.all(
                    classIds.map((classId) =>
                        fetch(
                            `${API_URL}/api/academics/classes/${encodeURIComponent(
                                classId
                            )}/subjects`,
                            { credentials: "include" }
                        )
                    )
                );

                const payloads = await Promise.all(
                    responses.map((response) => response.json())
                );

                const failedIndex = responses.findIndex(
                    (response, index) =>
                        !response.ok || !payloads[index]?.success
                );

                if (failedIndex !== -1) {
                    throw new Error(
                        payloads[failedIndex]?.message ||
                            "Failed to load subjects."
                    );
                }

                if (cancelled) return;

                const optionsByClass = {};

                classIds.forEach((classId, index) => {
                    optionsByClass[classId] = (
                        payloads[index]?.data?.assignments || []
                    )
                        .filter(
                            (item) =>
                                item.status === "ACTIVE" &&
                                item.subjectStatus === "ACTIVE"
                        )
                        .map((item) => ({
                            subjectId: item.subjectId,
                            subjectName: item.subjectName || item.subjectId,
                        }));
                });

                setSubjectsByClass(optionsByClass);
            } catch (err) {
                if (!cancelled) {
                    setSubjectsError(err.message);
                    toast.error(err.message);
                }
            }
        };

        loadSubjects();

        return () => {
            cancelled = true;
        };
    }, [assignedClassIds, reloadKey]);

    // Legacy teachers: load every active subject for the global dropdown
    // and pre-select the subjects already assigned by name.
    useEffect(() => {
        if (!teacher || hasStructuredAssignments) return;

        let cancelled = false;

        const applyLegacySelection = (options) => {
            const byName = new Map(
                options.map((option) => [
                    option.subjectName.trim().toLowerCase(),
                    option.subjectId,
                ])
            );

            if (legacyInitRef.current) {
                // On a retry, map already chosen legacy names to their
                // subject IDs now that the list is known.
                setLegacySelectedIds((previous) =>
                    previous.map((id) =>
                        id.startsWith(LEGACY_ID_PREFIX)
                            ? byName.get(
                                  id
                                      .slice(LEGACY_ID_PREFIX.length)
                                      .trim()
                                      .toLowerCase()
                              ) || id
                            : id
                    )
                );
                return;
            }

            legacyInitRef.current = true;

            const names = Array.isArray(teacher.assignedSubjects)
                ? teacher.assignedSubjects
                : [];

            setLegacySelectedIds(
                names.map(
                    (name) =>
                        byName.get(String(name).trim().toLowerCase()) ||
                        `${LEGACY_ID_PREFIX}${name}`
                )
            );
        };

        const loadAllSubjects = async () => {
            setAllSubjectsLoading(true);
            setAllSubjectsError(null);

            try {
                const response = await fetch(
                    `${API_URL}/api/academics/subjects?status=ACTIVE`,
                    { credentials: "include" }
                );

                const result = await response.json();

                if (!response.ok || !result.success) {
                    throw new Error(
                        result.message || "Failed to load subjects."
                    );
                }

                if (cancelled) return;

                const options = (result.data || []).map((subject) => ({
                    subjectId: subject.subjectId,
                    subjectName: subject.name || subject.subjectId,
                }));

                setAllSubjects(options);
                applyLegacySelection(options);
            } catch (err) {
                if (!cancelled) {
                    setAllSubjectsError(err.message);
                    // Keep the existing names visible as pseudo options.
                    applyLegacySelection([]);
                    toast.error(err.message);
                }
            } finally {
                if (!cancelled) setAllSubjectsLoading(false);
            }
        };

        loadAllSubjects();

        return () => {
            cancelled = true;
        };
    }, [teacher, hasStructuredAssignments, allSubjectsReloadKey]);

    const handleChange = (field) => (e) => {
        setForm((prev) => ({ ...prev, [field]: e.target.value }));
    };

    const getClassName = (classId) =>
        classes.find((item) => item.classId === classId)?.name || classId;

    const getSectionName = (sectionId) =>
        sections.find((item) => item.sectionId === sectionId)?.name ||
        sectionId;

    // Update the selected subject IDs of a single assignment row.
    const handleAssignmentSubjects = (index, subjectIds) => {
        setAssignments((previous) =>
            previous.map((item, itemIndex) =>
                itemIndex === index ? { ...item, subjectIds } : item
            )
        );
    };

    const allSubjectsLoaded = assignments.every((item) =>
        Array.isArray(subjectsByClass[item.classId])
    );

    // Legacy dropdown options: every active subject plus any previously
    // assigned name that no longer matches an existing subject.
    const legacyOptions = [
        ...allSubjects,
        ...legacySelectedIds
            .filter((id) => id.startsWith(LEGACY_ID_PREFIX))
            .map((id) => ({
                subjectId: id,
                subjectName: id.slice(LEGACY_ID_PREFIX.length),
            })),
    ];

    // Legacy teachers keep saving subject names, exactly as before.
    const legacySelectedNames = legacySelectedIds.map(
        (id) =>
            legacyOptions.find((option) => option.subjectId === id)
                ?.subjectName || id
    );

    // Save Teacher Changes
    const handleSubmit = async (e) => {
        e.preventDefault();

        if (hasStructuredAssignments) {
            const incomplete = assignments.some(
                (item) =>
                    !Array.isArray(item.subjectIds) ||
                    item.subjectIds.length === 0
            );

            if (incomplete) {
                toast.error(
                    "Select at least one subject for every class and section."
                );
                return;
            }
        }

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
                    // Class / section assignment fields are untouched.
                    assignedClasses: parseListInput(form.assignedClasses),
                    assignedSections: parseListInput(form.assignedSections),
                    // Subjects are saved as IDs through the structured
                    // assignment rows. Teachers without those rows keep
                    // the legacy name list, so existing data is never
                    // overwritten by this form.
                    ...(hasStructuredAssignments
                        ? { assignedAssignments: assignments }
                        : { assignedSubjects: legacySelectedNames }),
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
                <p className="mt-4 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#5B54B3]">
                    People
                </p>
                <h2 className="mt-1.5 text-2xl font-semibold tracking-tight text-[#111827] sm:text-[30px] sm:leading-tight">
                    Edit Teacher
                </h2>
                <p className="mt-1.5 text-sm text-[#6B7280] sm:text-base">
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

                        <FormField
                            icon={BookOpen}
                            label="Assigned Subjects"
                            className="sm:col-span-2"
                        >
                            {hasStructuredAssignments ? (
                                subjectsError ? (
                                    <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                                        <p>{subjectsError}</p>
                                        <button
                                            type="button"
                                            onClick={() =>
                                                setReloadKey((key) => key + 1)
                                            }
                                            className="mt-2 font-semibold text-[#3730A3] transition hover:underline"
                                        >
                                            Retry
                                        </button>
                                    </div>
                                ) : !allSubjectsLoaded ? (
                                    <div className="flex items-center gap-2 rounded-xl border border-gray-200 bg-white p-4 text-sm text-gray-500">
                                        <Loader2 className="h-4 w-4 animate-spin text-[#3730A3]" />
                                        Loading subjects...
                                    </div>
                                ) : assignments.length === 0 ? (
                                    <p className="rounded-xl border border-dashed border-gray-300 bg-white p-4 text-sm text-gray-500">
                                        No class and section assignments found
                                        for this teacher.
                                    </p>
                                ) : (
                                    <div className="space-y-4">
                                        {assignments.map((assignment, index) => (
                                            <div
                                                key={`${assignment.classId}-${assignment.sectionId}`}
                                                className="rounded-xl border border-gray-200 bg-gray-50 p-4"
                                            >
                                                <p className="mb-2.5 flex items-center gap-2 text-sm font-semibold text-gray-800">
                                                    <School className="h-4 w-4 text-[#3730A3]" />
                                                    {getClassName(
                                                        assignment.classId
                                                    )}{" "}
                                                    <span className="text-gray-400">
                                                      —
                                                    </span>{" "}
                                                    {getSectionName(
                                                        assignment.sectionId
                                                    )}
                                                </p>

                                                <SubjectMultiSelect
                                                    options={
                                                        subjectsByClass[
                                                            assignment
                                                                .classId
                                                        ] || []
                                                    }
                                                    value={assignment.subjectIds}
                                                    onChange={(subjectIds) =>
                                                        handleAssignmentSubjects(
                                                            index,
                                                            subjectIds
                                                        )
                                                    }
                                                    className={inputClassName}
                                                    placeholder="Select subjects"
                                                    emptyMessage="No active subjects are assigned to this class."
                                                />
                                            </div>
                                        ))}
                                    </div>
                                )
                            ) : allSubjectsError ? (
                                <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                                    <p>{allSubjectsError}</p>
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setAllSubjectsReloadKey(
                                                (key) => key + 1
                                            )
                                        }
                                        className="mt-2 font-semibold text-[#3730A3] transition hover:underline"
                                    >
                                        Retry
                                    </button>
                                </div>
                            ) : (
                                <>
                                    <SubjectMultiSelect
                                        options={legacyOptions}
                                        value={legacySelectedIds}
                                        onChange={setLegacySelectedIds}
                                        loading={allSubjectsLoading}
                                        className={inputClassName}
                                        placeholder="Select subjects"
                                        emptyMessage="No active subjects available."
                                    />
                                    <p className="mt-1 text-xs text-gray-500">
                                        Currently assigned subjects are shown
                                        as selected. Save to update them.
                                    </p>
                                </>
                            )}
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
