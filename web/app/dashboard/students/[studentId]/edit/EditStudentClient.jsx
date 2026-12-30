
"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
    AlertCircle,
    ArrowLeft,
    BookOpen,
    CalendarDays,
    Droplets,
    GraduationCap,
    Hash,
    Image as ImageIcon,
    Loader2,
    Lock,
    MapPin,
    Phone,
    Save,
    School,
    ShieldCheck,
    User,
    Users,
    X,
} from "lucide-react";
import { toast } from "sonner";
import { SectionCard } from "@/components/dashboard/widgets";

const API_URL =
  typeof window === "undefined" ? process.env.NEXT_PUBLIC_API_URL : "";
  
const inputClassName =
    "w-full rounded-xl border border-indigo-100 bg-[#F8F7FF]/60 px-4 py-2.5 text-sm text-gray-800 outline-none transition placeholder:text-gray-400 focus:border-[#3730A3] focus:bg-white focus:ring-2 focus:ring-indigo-100 disabled:cursor-not-allowed disabled:opacity-60";

const primaryButtonClassName =
    "inline-flex items-center justify-center gap-2 rounded-xl bg-[#3730A3] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-800 disabled:cursor-not-allowed disabled:opacity-60";

const secondaryButtonClassName =
    "inline-flex items-center justify-center gap-2 rounded-xl border border-indigo-100 bg-white px-4 py-2.5 text-sm font-semibold text-[#3730A3] transition hover:bg-indigo-50 disabled:cursor-not-allowed disabled:opacity-60";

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

const toDateInputValue = (date) => {
    if (!date) return "";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) return "";

    return parsedDate.toISOString().slice(0, 10);
};

const normalizeAcademicValue = (value) =>
    String(value ?? "")
        .trim()
        .toLowerCase()
        .replace(/^class\s+/, "")
        .trim();

const findMatchingClass = (classes, legacyClassName) => {
    const normalized = normalizeAcademicValue(legacyClassName);

    if (!normalized) return undefined;

    return classes.find(
        (cls) =>
            normalizeAcademicValue(cls.name) === normalized ||
            (cls.gradeLevel != null && String(cls.gradeLevel) === normalized)
    );
};

function FormField({
    icon: Icon,
    label,
    required = false,
    className = "",
    children,
}) {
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

export default function EditStudentClient() {
    const params = useParams();
    const router = useRouter();
    const studentId = params?.studentId;

    const [student, setStudent] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [isSaving, setIsSaving] = useState(false);

    const [form, setForm] = useState(null);

    // Academic structure options
    const [academicYears, setAcademicYears] = useState([]);
    const [classes, setClasses] = useState([]);
    const [sections, setSections] = useState([]);

    const [selectedClassId, setSelectedClassId] = useState("");
    const [academicLoading, setAcademicLoading] = useState(true);
    const [academicLoaded, setAcademicLoaded] = useState(false);
    const [sectionsLoading, setSectionsLoading] = useState(false);
    const [sectionsLoadedForClassId, setSectionsLoadedForClassId] =
        useState(null);

    const formRef = useRef(null);
    const studentDataRef = useRef(null);

    const academicOptionsRef = useRef({
        years: [],
        classes: [],
        loaded: false,
    });

    const academicMatchResolvedRef = useRef(false);
    const sectionMatchResolvedForRef = useRef(null);

    // Resolve existing academic values
    const resolveAcademicMatches = (studentData) => {
        if (academicMatchResolvedRef.current || !studentData) return;

        const options = academicOptionsRef.current;

        if (!options.loaded) return;

        academicMatchResolvedRef.current = true;

        const yearMatch = options.years.find(
            (year) =>
                year.name.trim() ===
                String(studentData.academicYear || "").trim()
        );

        const classMatch =
            options.classes.find(
                (cls) => cls.classId === studentData.classId
            ) || findMatchingClass(options.classes, studentData.className);

        if (yearMatch || classMatch) {
            setForm((prev) =>
                prev
                    ? {
                          ...prev,
                          academicYear: yearMatch
                              ? yearMatch.name
                              : prev.academicYear,
                          classId: classMatch
                              ? classMatch.classId
                              : prev.classId,
                          className: classMatch
                              ? classMatch.name
                              : prev.className,
                      }
                    : prev
            );
        }

        if (classMatch) {
            setSelectedClassId(classMatch.classId);
        }
    };

    useEffect(() => {
        formRef.current = form;
    }, [form]);

    // Fetch student details
    useEffect(() => {
        if (!studentId) return;

        let cancelled = false;

        const fetchStudent = async () => {
            try {
                setLoading(true);
                setError(null);

                const response = await fetch(
                    `${API_URL}/api/students/${studentId}`,
                    { credentials: "include" }
                );

                const result = await response.json();

                if (!response.ok) {
                    throw new Error(
                        result.message || "Failed to fetch student details."
                    );
                }

                if (cancelled) return;

                const data = result.data;

                studentDataRef.current = data;
                setStudent(data);

                setForm({
                    name: data.name || "",
                    dateOfBirth: toDateInputValue(data.dateOfBirth),
                    gender: data.gender || "",
                    bloodGroup: data.bloodGroup || "",
                    phone: data.phone || "",
                    image: data.image || "",
                    address: data.address || "",

                    academicYear: data.academicYear || "",
                    classId: data.classId || "",
                    className: data.className || "",
                    sectionId: data.sectionId || "",
                    sectionName: data.sectionName || "",
                    rollNumber: data.rollNumber || "",

                    guardianName: data.guardian?.name || "",
                    guardianRelationship:
                        data.guardian?.relationship || "",
                    guardianPhone: data.guardian?.phone || "",
                    guardianAddress: data.guardian?.address || "",

                    accountStatus: data.accountStatus || "ACTIVE",
                });

                resolveAcademicMatches(data);
            } catch (err) {
                if (cancelled) return;

                setError(err.message);
                toast.error(err.message);
            } finally {
                if (!cancelled) setLoading(false);
            }
        };

        fetchStudent();

        return () => {
            cancelled = true;
        };
    }, [studentId]);

    // Load academic years and classes
    useEffect(() => {
        let cancelled = false;

        const loadAcademicOptions = async () => {
            try {
                setAcademicLoading(true);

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
                        yearsResult.message ||
                            "Failed to fetch academic years."
                    );
                }

                if (!classesResponse.ok) {
                    throw new Error(
                        classesResult.message || "Failed to fetch classes."
                    );
                }

                if (cancelled) return;

                const yearsData = yearsResult.data || [];
                const classesData = classesResult.data || [];

                setAcademicYears(yearsData);
                setClasses(classesData);
                setAcademicLoaded(true);

                academicOptionsRef.current = {
                    years: yearsData,
                    classes: classesData,
                    loaded: true,
                };

                resolveAcademicMatches(studentDataRef.current);
            } catch (error) {
                if (!cancelled) toast.error(error.message);
            } finally {
                if (!cancelled) setAcademicLoading(false);
            }
        };

        loadAcademicOptions();

        return () => {
            cancelled = true;
        };
    }, []);

    // Load sections for selected class
    useEffect(() => {
        if (!selectedClassId) {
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

                if (cancelled) return;

                const sectionsData = result.data || [];

                setSections(sectionsData);
                setSectionsLoadedForClassId(selectedClassId);

                if (
                    sectionMatchResolvedForRef.current !== selectedClassId
                ) {
                    sectionMatchResolvedForRef.current = selectedClassId;

                    const currentForm = formRef.current;

                    const sectionMatch =
                        sectionsData.find(
                            (section) =>
                                section.sectionId === currentForm?.sectionId
                        ) ||
                        sectionsData.find(
                            (section) =>
                                normalizeAcademicValue(section.name) ===
                                normalizeAcademicValue(
                                    currentForm?.sectionName
                                )
                        );

                    if (sectionMatch) {
                        setForm((prev) =>
                            prev
                                ? {
                                      ...prev,
                                      sectionId: sectionMatch.sectionId,
                                      sectionName: sectionMatch.name,
                                  }
                                : prev
                        );
                    }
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

    const handleChange = (field) => (e) => {
        setForm((prev) => ({
            ...prev,
            [field]: e.target.value,
        }));
    };

    // Handle Class Selection
    const handleClassSelect = (e) => {
        const classId = e.target.value;

        const selectedClass = classes.find(
            (cls) => cls.classId === classId
        );

        setSelectedClassId(classId);
        setSections([]);
        setSectionsLoadedForClassId(null);

        sectionMatchResolvedForRef.current = null;

        setForm((prev) => ({
            ...prev,
            classId,
            className: selectedClass?.name || "",
            sectionId: "",
            sectionName: "",
        }));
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
    };

    // Save Student Changes
    const handleSubmit = async (e) => {
        e.preventDefault();

        if (
            !form.classId ||
            !form.className?.trim() ||
            !form.sectionId ||
            !form.sectionName?.trim()
        ) {
            return toast.error("Please select the class and section.");
        }

        if (!/^\d{4}-\d{4}$/.test(form.academicYear.trim())) {
            return toast.error(
                "Academic year must be in YYYY-YYYY format."
            );
        }

        try {
            setIsSaving(true);

            const selectedClass = classes.find(
                (cls) => cls.classId === form.classId
            );
            const selectedSection = sections.find(
                (section) => section.sectionId === form.sectionId
            );

            if (!selectedClass || !selectedSection) {
                throw new Error(
                    "Please select a valid active class and section."
                );
            }

            const response = await fetch(
                `${API_URL}/api/students/${studentId}`,
                {
                    method: "PATCH",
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
                        image: form.image,
                        address: form.address,

                        academicYear: form.academicYear,

                        // Academic IDs and names
                        classId: selectedClass.classId,
                        className: selectedClass.name,
                        sectionId: selectedSection.sectionId,
                        sectionName: selectedSection.name,

                        rollNumber: form.rollNumber,

                        guardianName: form.guardianName,
                        guardianRelationship:
                            form.guardianRelationship,
                        guardianPhone: form.guardianPhone,
                        guardianAddress: form.guardianAddress,

                        accountStatus: form.accountStatus,
                    }),
                }
            );

            const result = await response.json();

            if (!response.ok) {
                throw new Error(
                    result.message || "Failed to update student."
                );
            }

            toast.success("Student updated successfully.");

            router.push(`/dashboard/students/${studentId}`);
        } catch (err) {
            toast.error(err.message);
        } finally {
            setIsSaving(false);
        }
    };

    if (loading) {
        return (
            <div className="flex min-h-[50vh] flex-col items-center justify-center gap-2.5 rounded-2xl border border-indigo-100/70 bg-white p-6 text-sm text-gray-500 shadow-sm">
                <Loader2 className="h-6 w-6 animate-spin text-[#3730A3]" />
                Loading student details...
            </div>
        );
    }

    if (error || !student || !form) {
        return (
            <div className="space-y-6">
                <Link
                    href="/dashboard/students"
                    className="inline-flex items-center gap-2 text-sm font-semibold text-[#3730A3] hover:underline"
                >
                    <ArrowLeft size={16} />
                    Back to Students
                </Link>

                <div className="rounded-2xl border border-red-200 bg-red-50 p-5 sm:p-6">
                    <div className="flex flex-col items-center text-center">
                        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-red-100 text-red-600">
                            <AlertCircle className="h-7 w-7" />
                        </div>

                        <h2 className="mt-4 text-xl font-semibold tracking-tight text-red-800">
                            Student Not Available
                        </h2>

                        <p className="mt-1 max-w-md break-words text-sm text-red-700">
                            {error || "Student not found."}
                        </p>
                    </div>
                </div>
            </div>
        );
    }

    const yearUnmatched =
        academicLoaded &&
        Boolean(form.academicYear) &&
        !academicYears.some(
            (year) => year.name === form.academicYear.trim()
        );

    const classUnmatched =
        academicLoaded &&
        Boolean(form.className) &&
        !classes.some((cls) => cls.classId === selectedClassId) &&
        !findMatchingClass(classes, form.className);

    const sectionUnmatched =
        Boolean(selectedClassId) &&
        sectionsLoadedForClassId === selectedClassId &&
        !sectionsLoading &&
        Boolean(form.sectionName) &&
        !sections.some(
            (section) => section.sectionId === form.sectionId
        );

    return (
        <div className="space-y-6">
            {/* Page Header */}
            <div>
                <Link
                    href={`/dashboard/students/${studentId}`}
                    className="inline-flex items-center gap-2 text-sm font-semibold text-[#3730A3] hover:underline"
                >
                    <ArrowLeft size={16} />
                    Back to Student Details
                </Link>

                <p className="mt-4 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#5B54B3]">
                    People
                </p>
                <h2 className="mt-1.5 text-2xl font-semibold tracking-tight text-[#111827] sm:text-[30px] sm:leading-tight">
                    Edit Student
                </h2>

                <p className="mt-1.5 break-words text-sm leading-relaxed text-[#6B7280] sm:text-base">
                    Update {student.name}&apos;s information. Payment details
                    are managed separately from Payment Collection.
                </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
                {/* Personal Information */}
                <SectionCard
                    title="Personal Information"
                    subtitle="Student's personal details."
                >
                    <div className="grid gap-5 sm:grid-cols-2">
                        <FormField
                            icon={User}
                            label="Full Name"
                            required
                        >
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

                        <FormField
                            icon={CalendarDays}
                            label="Date of Birth"
                            required
                        >
                            <input
                                type="date"
                                value={form.dateOfBirth}
                                onChange={handleChange("dateOfBirth")}
                                required
                                className={inputClassName}
                            />
                        </FormField>

                        <FormField
                            icon={Users}
                            label="Gender"
                            required
                        >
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

                        <FormField
                            icon={Droplets}
                            label="Blood Group"
                        >
                            <input
                                type="text"
                                value={form.bloodGroup}
                                onChange={handleChange("bloodGroup")}
                                placeholder="Example: A+, B+, AB+"
                                className={inputClassName}
                            />
                        </FormField>

                        <FormField
                            icon={Phone}
                            label="Phone Number"
                        >
                            <input
                                type="tel"
                                value={form.phone}
                                onChange={handleChange("phone")}
                                placeholder="Enter phone number"
                                autoComplete="tel"
                                className={inputClassName}
                            />
                        </FormField>

                        <FormField
                            icon={ImageIcon}
                            label="Profile Image URL"
                        >
                            <input
                                type="text"
                                value={form.image}
                                onChange={handleChange("image")}
                                placeholder="Enter profile image URL (optional)"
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
                    </div>
                </SectionCard>

                {/* Academic Information */}
                <SectionCard
                    title="Academic Information"
                    subtitle="Update class, section, roll, or academic year for promotion."
                >
                    <div className="grid gap-5 sm:grid-cols-2">
                        <FormField
                            icon={BookOpen}
                            label="Academic Year"
                            required
                        >
                            <select
                                value={form.academicYear}
                                onChange={handleChange("academicYear")}
                                required
                                disabled={academicLoading}
                                className={`${inputClassName} disabled:bg-gray-50`}
                            >
                                <option value="" disabled>
                                    {academicLoading
                                        ? "Loading academic years..."
                                        : "Select academic year"}
                                </option>

                                {form.academicYear &&
                                    !academicYears.some(
                                        (year) =>
                                            year.name === form.academicYear
                                    ) && (
                                        <option value={form.academicYear}>
                                            {form.academicYear} (existing)
                                        </option>
                                    )}

                                {academicYears.map((year) => (
                                    <option
                                        key={year.yearId}
                                        value={year.name}
                                    >
                                        {year.name}
                                        {year.isCurrent ? " (Current)" : ""}
                                    </option>
                                ))}
                            </select>

                            {yearUnmatched && (
                                <p className="mt-1 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
                                    Existing academic year &quot;
                                    {form.academicYear}&quot; does not match
                                    any active academic year record. It will
                                    be kept as-is unless you select a new
                                    value.
                                </p>
                            )}

                            {academicLoaded &&
                                academicYears.length === 0 &&
                                !yearUnmatched && (
                                    <p className="mt-1 text-xs text-red-600">
                                        No active academic years found. Create
                                        one on the Academic Years page first.
                                    </p>
                                )}
                        </FormField>

                        <FormField
                            icon={GraduationCap}
                            label="Class"
                            required
                        >
                            <select
                                value={selectedClassId}
                                onChange={handleClassSelect}
                                required={!classUnmatched}
                                disabled={academicLoading}
                                className={`${inputClassName} disabled:bg-gray-50`}
                            >
                                <option value="" disabled>
                                    {academicLoading
                                        ? "Loading classes..."
                                        : classUnmatched
                                          ? `${form.className} (existing)`
                                          : "Select class"}
                                </option>

                                {classes.map((cls) => (
                                    <option
                                        key={cls.classId}
                                        value={cls.classId}
                                    >
                                        {cls.name}
                                    </option>
                                ))}
                            </select>

                            {classUnmatched && (
                                <p className="mt-1 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
                                    Existing class &quot;{form.className}
                                    &quot; does not match any active class
                                    record. Select a valid class to manage
                                    sections.
                                </p>
                            )}

                            {academicLoaded &&
                                classes.length === 0 &&
                                !classUnmatched && (
                                    <p className="mt-1 text-xs text-red-600">
                                        No active classes found. Create one on
                                        the Classes &amp; Sections page first.
                                    </p>
                                )}
                        </FormField>

                        <FormField
                            icon={School}
                            label="Section"
                            required
                        >
                            <select
                                value={form.sectionId}
                                onChange={handleSectionSelect}
                                required
                                disabled={
                                    !selectedClassId ||
                                    sectionsLoading
                                }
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

                                {form.sectionId &&
                                    !sections.some(
                                        (section) =>
                                            section.sectionId ===
                                            form.sectionId
                                    ) && (
                                        <option value={form.sectionId}>
                                            {form.sectionName} (existing)
                                        </option>
                                    )}

                                {sections.map((section) => (
                                    <option
                                        key={section.sectionId}
                                        value={section.sectionId}
                                    >
                                        {section.name}
                                    </option>
                                ))}
                            </select>

                            {classUnmatched && form.sectionName && (
                                <p className="mt-1 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
                                    Existing section &quot;{form.sectionName}
                                    &quot; will be kept as-is. Select a
                                    matching class to manage sections.
                                </p>
                            )}

                            {sectionUnmatched && (
                                <p className="mt-1 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
                                    Existing section &quot;{form.sectionName}
                                    &quot; does not match any active section
                                    of the selected class. Select a valid
                                    section.
                                </p>
                            )}

                            {selectedClassId &&
                                !sectionsLoading &&
                                sectionsLoadedForClassId ===
                                    selectedClassId &&
                                sections.length === 0 &&
                                !form.sectionName && (
                                    <p className="mt-1 text-xs text-red-600">
                                        No active sections exist for the
                                        selected class. Add one on the
                                        Classes &amp; Sections page first.
                                    </p>
                                )}
                        </FormField>

                        <FormField
                            icon={Hash}
                            label="Roll Number"
                            required
                        >
                            <input
                                type="text"
                                value={form.rollNumber}
                                onChange={handleChange("rollNumber")}
                                placeholder="Enter roll number"
                                required
                                className={inputClassName}
                            />
                        </FormField>

                        <FormField
                            icon={Lock}
                            label="Student ID (cannot be changed)"
                        >
                            <input
                                type="text"
                                value={student.studentId || ""}
                                readOnly
                                aria-readonly="true"
                                className={`${inputClassName} bg-indigo-50/40 text-gray-500`}
                            />
                        </FormField>

                        <FormField
                            icon={CalendarDays}
                            label="Admission Date (cannot be changed)"
                        >
                            <input
                                type="text"
                                value={formatDate(student.admissionDate)}
                                readOnly
                                aria-readonly="true"
                                className={`${inputClassName} bg-indigo-50/40 text-gray-500`}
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
                        <FormField
                            icon={Users}
                            label="Guardian Name"
                            required
                        >
                            <input
                                type="text"
                                value={form.guardianName}
                                onChange={handleChange("guardianName")}
                                placeholder="Enter guardian name"
                                required
                                className={inputClassName}
                            />
                        </FormField>

                        <FormField
                            icon={User}
                            label="Relationship"
                            required
                        >
                            <input
                                type="text"
                                value={form.guardianRelationship}
                                onChange={handleChange(
                                    "guardianRelationship"
                                )}
                                placeholder="Example: Father, Mother"
                                required
                                className={inputClassName}
                            />
                        </FormField>

                        <FormField
                            icon={Phone}
                            label="Guardian Phone"
                            required
                        >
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
                            icon={ShieldCheck}
                            label="Login Email (cannot be changed)"
                        >
                            <input
                                type="text"
                                value={student.loginEmail || "Not provided"}
                                readOnly
                                aria-readonly="true"
                                className={`${inputClassName} bg-indigo-50/40 text-gray-500`}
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

                {/* Account Information */}
                <SectionCard
                    title="Account Information"
                    subtitle="Student account status."
                >
                    <div className="grid gap-5 sm:grid-cols-2">
                        <FormField
                            icon={ShieldCheck}
                            label="Account Status"
                            required
                        >
                            <select
                                value={form.accountStatus}
                                onChange={handleChange("accountStatus")}
                                required
                                className={inputClassName}
                            >
                                <option value="ACTIVE">ACTIVE</option>
                                <option value="INACTIVE">INACTIVE</option>
                            </select>
                        </FormField>
                    </div>

                    <p className="mt-4 text-xs text-gray-400">
                        Payment information and history are not editable
                        here. Use Payment Collection to record payments.
                    </p>
                </SectionCard>

                {/* Form Actions */}
                <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                    <Link
                        href={`/dashboard/students/${studentId}`}
                        className={`${secondaryButtonClassName} w-full sm:w-auto`}
                    >
                        <X className="h-4 w-4" />
                        Cancel
                    </Link>

                    <button
                        type="submit"
                        disabled={isSaving}
                        className={`${primaryButtonClassName} w-full sm:w-auto`}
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
