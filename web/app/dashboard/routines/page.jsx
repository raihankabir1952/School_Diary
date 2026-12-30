
"use client";

import { useEffect, useState } from "react";
import {
    AlertCircle,
    CalendarDays,
    BookOpen,
    Clock,
    Loader2,
    Pencil,
    RotateCcw,
    Save,
    Trash2,
    X,
    UserRound,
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

const DAYS = [
    "Saturday",
    "Sunday",
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
];

const initialForm = {
    classId: "",
    sectionId: "",
    subjectId: "",
    teacherId: "",
    day: "Saturday",
    startTime: "",
    endTime: "",
};

export default function RoutinesPage() {
    const [routines, setRoutines] = useState([]);
    const [classes, setClasses] = useState([]);
    const [sections, setSections] = useState([]);
    const [subjects, setSubjects] = useState([]);
    const [classSubjects, setClassSubjects] = useState([]);
    const [teachers, setTeachers] = useState([]);

    const [sectionsLoading, setSectionsLoading] = useState(false);
    const [subjectsLoading, setSubjectsLoading] = useState(false);
    const [teachersLoading, setTeachersLoading] = useState(false);
    const [filterSectionsLoading, setFilterSectionsLoading] =
        useState(false);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const [form, setForm] = useState(initialForm);
    const [editingRoutineId, setEditingRoutineId] = useState(null);

    const [isSubmitting, setIsSubmitting] = useState(false);
    const [deletingRoutineId, setDeletingRoutineId] = useState(null);

    const [filterClassId, setFilterClassId] = useState("");
    const [filterSectionId, setFilterSectionId] = useState("");
    const [filterDay, setFilterDay] = useState("");

    const [filterSections, setFilterSections] = useState([]);
    const [reloadKey, setReloadKey] = useState(0);

    const reloadRoutines = () => setReloadKey((prev) => prev + 1);

    // ================= Fetch Academic and Teacher Data =================

    useEffect(() => {
        let cancelled = false;

        const fetchInitialData = async () => {
            try {
                const [
                    classResponse,
                    subjectResponse,
                    teacherResponse,
                ] = await Promise.all([
                    fetch(`${API_URL}/api/academics/classes`, {
                        credentials: "include",
                    }),
                    fetch(`${API_URL}/api/academics/subjects`, {
                        credentials: "include",
                    }),
                    fetch(
                        `${API_URL}/api/teachers?accountStatus=ACTIVE&page=1&limit=100`,
                        {
                            credentials: "include",
                        }
                    ),
                ]);

                const [
                    classResult,
                    subjectResult,
                    teacherResult,
                ] = await Promise.all([
                    classResponse.json(),
                    subjectResponse.json(),
                    teacherResponse.json(),
                ]);

                if (!classResponse.ok) {
                    throw new Error(
                        classResult.message || "Failed to fetch classes."
                    );
                }

                if (!subjectResponse.ok) {
                    throw new Error(
                        subjectResult.message || "Failed to fetch subjects."
                    );
                }

                if (!teacherResponse.ok) {
                    throw new Error(
                        teacherResult.message || "Failed to fetch teachers."
                    );
                }

                if (!cancelled) {
                    setClasses(classResult.data || []);
                    setSubjects(subjectResult.data || []);
                    setTeachers(teacherResult.data?.teachers || []);
                }
            } catch (err) {
                if (!cancelled) {
                    toast.error(err.message);
                }
            }
        };

        fetchInitialData();

        return () => {
            cancelled = true;
        };
    }, []);

    // ================= Fetch Routines =================

    useEffect(() => {
        let cancelled = false;

        const fetchRoutines = async () => {
            try {
                setLoading(true);
                setError(null);

                const params = new URLSearchParams();

                if (filterClassId) {
                    params.set("classId", filterClassId);
                }

                if (filterSectionId) {
                    params.set("sectionId", filterSectionId);
                }

                if (filterDay) {
                    params.set("day", filterDay);
                }

                const query = params.toString();

                const response = await fetch(
                    `${API_URL}/api/routines${query ? `?${query}` : ""}`,
                    {
                        credentials: "include",
                    }
                );

                const result = await response.json();

                if (!response.ok) {
                    throw new Error(
                        result.message || "Failed to fetch routines."
                    );
                }

                if (!cancelled) {
                    setRoutines(result.data || []);
                }
            } catch (err) {
                if (cancelled) return;

                setError(err.message);
                toast.error(err.message);
            } finally {
                if (!cancelled) {
                    setLoading(false);
                }
            }
        };

        fetchRoutines();

        return () => {
            cancelled = true;
        };
    }, [reloadKey, filterClassId, filterSectionId, filterDay]);

    // ================= Load Sections =================

    const fetchSections = async (classId) => {
        if (!classId) {
            setSections([]);
            return [];
        }

        setSectionsLoading(true);

        try {
            const response = await fetch(
                `${API_URL}/api/academics/sections?classId=${encodeURIComponent(classId)}&status=ACTIVE`,
                {
                    credentials: "include",
                }
            );

            const result = await response.json();

            if (!response.ok) {
                throw new Error(
                    result.message || "Failed to fetch sections."
                );
            }

            const sectionList = (result.data || []).filter(
                (section) =>
                    section.classId === classId &&
                    section.status === "ACTIVE"
            );

            setSections(sectionList);

            return sectionList;
        } finally {
            setSectionsLoading(false);
        }
    };

    // ================= Load Class Subjects =================

    const fetchClassSubjects = async (classId) => {
        if (!classId) {
            setClassSubjects([]);
            return [];
        }

        setSubjectsLoading(true);

        try {
            const response = await fetch(
                `${API_URL}/api/academics/classes/${encodeURIComponent(classId)}/subjects`,
                {
                    credentials: "include",
                }
            );

            const result = await response.json();

            if (!response.ok) {
                throw new Error(
                    result.message || "Failed to fetch class subjects."
                );
            }

            const assignments = result.data?.assignments || [];

            const activeAssignments = assignments.filter(
                (assignment) =>
                    assignment.status === "ACTIVE" &&
                    assignment.subjectStatus === "ACTIVE" &&
                    assignment.subjectId
            );

            setClassSubjects(activeAssignments);

            return activeAssignments;
        } finally {
            setSubjectsLoading(false);
        }
    };

    // ================= Class Change =================

    const handleClassChange = async (e) => {
        const classId = e.target.value;

        setForm((prev) => ({
            ...prev,
            classId,
            sectionId: "",
            subjectId: "",
            teacherId: "",
        }));

        setSections([]);
        setClassSubjects([]);

        if (!classId) return;

        try {
            await Promise.all([
                fetchSections(classId),
                fetchClassSubjects(classId),
            ]);
        } catch (err) {
            toast.error(err.message);
        }
    };

    // ================= Section Change =================

    const handleSectionChange = (e) => {
        setForm((prev) => ({
            ...prev,
            sectionId: e.target.value,
            teacherId: "",
        }));
    };

    // ================= Filter Class Change =================

    const handleFilterClassChange = async (e) => {
        const classId = e.target.value;

        setFilterClassId(classId);
        setFilterSectionId("");
        setFilterSections([]);

        if (!classId) return;

        try {
            setFilterSectionsLoading(true);

            const response = await fetch(
                `${API_URL}/api/academics/sections?classId=${encodeURIComponent(classId)}&status=ACTIVE`,
                {
                    credentials: "include",
                }
            );

            const result = await response.json();

            if (!response.ok) {
                throw new Error(
                    result.message || "Failed to fetch sections."
                );
            }

            setFilterSections(
                (result.data || []).filter(
                    (section) =>
                        section.classId === classId &&
                        section.status === "ACTIVE"
                )
            );
        } catch (err) {
            toast.error(err.message);
        } finally {
            setFilterSectionsLoading(false);
        }
    };

    // ================= Form Change =================

    const handleChange = (field) => (e) => {
        setForm((prev) => ({
            ...prev,
            [field]: e.target.value,
        }));
    };

    // ================= Reset Form =================

    const resetForm = () => {
        setForm(initialForm);
        setEditingRoutineId(null);
        setSections([]);
        setClassSubjects([]);
    };

    // ================= Available Teachers =================

    const availableTeachers = teachers.filter((teacher) => {
        if (teacher.accountStatus !== "ACTIVE") {
            return false;
        }

        return (teacher.assignedAssignments || []).some(
            (assignment) =>
                assignment.classId === form.classId &&
                assignment.sectionId === form.sectionId
        );
    });

    // ================= Create / Update Routine =================

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (
            !form.classId ||
            !form.sectionId ||
            !form.subjectId ||
            !form.teacherId
        ) {
            toast.error(
                "Please select Class, Section, Subject and Teacher."
            );
            return;
        }

        if (!form.startTime || !form.endTime) {
            toast.error("Please select Start Time and End Time.");
            return;
        }

        if (form.startTime >= form.endTime) {
            toast.error("End time must be later than start time.");
            return;
        }

        try {
            setIsSubmitting(true);

            const isEditing = Boolean(editingRoutineId);

            const payload = {
                classId: form.classId,
                sectionId: form.sectionId,
                subjectId: form.subjectId,
                teacherId: form.teacherId,
                day: form.day,
                startTime: form.startTime,
                endTime: form.endTime,
            };

            const response = await fetch(
                isEditing
                    ? `${API_URL}/api/routines/${editingRoutineId}`
                    : `${API_URL}/api/routines`,
                {
                    method: isEditing ? "PATCH" : "POST",
                    credentials: "include",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify(payload),
                }
            );

            const result = await response.json();

            if (!response.ok) {
                throw new Error(
                    result.message || "Failed to save routine."
                );
            }

            toast.success(
                isEditing
                    ? "Routine updated successfully."
                    : "Routine created successfully."
            );

            resetForm();
            reloadRoutines();
        } catch (err) {
            toast.error(err.message);
        } finally {
            setIsSubmitting(false);
        }
    };

    // ================= Edit Routine =================

    const handleEdit = async (routine) => {
        try {
            const [sectionList, subjectList] = await Promise.all([
                fetchSections(routine.classId),
                fetchClassSubjects(routine.classId),
            ]);

            if (
                !sectionList.some(
                    (section) => section.sectionId === routine.sectionId
                )
            ) {
                toast.error(
                    "The routine's section is no longer available."
                );
                return;
            }

            setForm({
                classId: routine.classId,
                sectionId: routine.sectionId,
                subjectId: routine.subjectId,
                teacherId: routine.teacherId || "",
                day: routine.day,
                startTime: routine.startTime,
                endTime: routine.endTime,
            });

            setEditingRoutineId(routine.routineId);

            if (
                !subjectList.some(
                    (item) => item.subjectId === routine.subjectId
                )
            ) {
                toast.warning(
                    "The routine's subject is no longer active for this class."
                );
            }

            if (!routine.teacherId) {
                toast.info(
                    "This routine has no assigned teacher. Please select one."
                );
            }

            window.scrollTo({
                top: 0,
                behavior: "smooth",
            });
        } catch (err) {
            toast.error(err.message);
            resetForm();
        }
    };

    // ================= Delete Routine =================

    const handleDelete = async (routine) => {
        const confirmed = window.confirm(
            `Are you sure you want to delete the ${routine.day} routine?`
        );

        if (!confirmed) return;

        try {
            setDeletingRoutineId(routine.routineId);

            const response = await fetch(
                `${API_URL}/api/routines/${routine.routineId}`,
                {
                    method: "DELETE",
                    credentials: "include",
                }
            );

            const result = await response.json();

            if (!response.ok) {
                throw new Error(
                    result.message || "Failed to delete routine."
                );
            }

            toast.success("Routine deleted successfully.");
            reloadRoutines();
        } catch (err) {
            toast.error(err.message);
        } finally {
            setDeletingRoutineId(null);
        }
    };

    // ================= Helpers =================

    const getClassName = (classId) =>
        classes.find((item) => item.classId === classId)?.name || classId;

    const getSectionName = (sectionId) => {
        const allSections = [...sections, ...filterSections];

        return (
            allSections.find((item) => item.sectionId === sectionId)?.name ||
            sectionId
        );
    };

    const getSubjectName = (subjectId) =>
        subjects.find((item) => item.subjectId === subjectId)?.name ||
        subjectId;

    // ================= UI =================

    return (
        <div className="space-y-6">
            {/* Page Header */}

            <div>
                <h2 className="text-2xl font-bold tracking-tight text-[#1F2937] sm:text-3xl">
                    Class Routine
                </h2>

                <p className="mt-1.5 text-sm leading-relaxed text-gray-500 sm:text-base">
                    Manage weekly class schedules for students.
                </p>
            </div>

            {/* Create / Edit Form */}

            <SectionCard
                title={editingRoutineId ? "Edit Routine" : "Create Routine"}
                subtitle="Set a subject, teacher, day and time for a class section."
            >
                <form onSubmit={handleSubmit} className="space-y-5">
                    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                        {/* Class */}

                        <div>
                            <label className="mb-2 flex items-center gap-2 text-sm font-medium text-gray-700">
                                <BookOpen className="h-4 w-4 text-[#3730A3]" />
                                Class <span className="text-red-600">*</span>
                            </label>

                            <select
                                value={form.classId}
                                onChange={handleClassChange}
                                required
                                className={inputClassName}
                            >
                                <option value="">Select Class</option>

                                {classes.map((cls) => (
                                    <option
                                        key={cls.classId}
                                        value={cls.classId}
                                    >
                                        {cls.name}
                                    </option>
                                ))}
                            </select>
                        </div>

                        {/* Section */}

                        <div>
                            <label className="mb-2 block text-sm font-medium text-gray-700">
                                Section <span className="text-red-600">*</span>
                            </label>

                            <select
                                value={form.sectionId}
                                onChange={handleSectionChange}
                                required
                                disabled={!form.classId || sectionsLoading}
                                className={inputClassName}
                            >
                                <option value="">
                                    {sectionsLoading
                                        ? "Loading Sections..."
                                        : "Select Section"}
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
                        </div>

                        {/* Subject */}

                        <div>
                            <label className="mb-2 flex items-center gap-2 text-sm font-medium text-gray-700">
                                <BookOpen className="h-4 w-4 text-[#3730A3]" />
                                Subject <span className="text-red-600">*</span>
                            </label>

                            <select
                                value={form.subjectId}
                                onChange={handleChange("subjectId")}
                                required
                                disabled={!form.classId || subjectsLoading}
                                className={inputClassName}
                            >
                                <option value="">
                                    {subjectsLoading
                                        ? "Loading Subjects..."
                                        : "Select Subject"}
                                </option>

                                {classSubjects.map((assignment) => (
                                    <option
                                        key={assignment.subjectId}
                                        value={assignment.subjectId}
                                    >
                                        {assignment.subjectName ||
                                            getSubjectName(assignment.subjectId)}
                                    </option>
                                ))}
                            </select>
                        </div>

                        {/* Teacher */}

                        <div>
                            <label className="mb-2 flex items-center gap-2 text-sm font-medium text-gray-700">
                                <UserRound className="h-4 w-4 text-[#3730A3]" />
                                Teacher <span className="text-red-600">*</span>
                            </label>

                            <select
                                value={form.teacherId}
                                onChange={handleChange("teacherId")}
                                required
                                disabled={
                                    !form.classId ||
                                    !form.sectionId ||
                                    teachersLoading
                                }
                                className={inputClassName}
                            >
                                <option value="">
                                    {!form.classId || !form.sectionId
                                        ? "Select Class and Section first"
                                        : teachersLoading
                                          ? "Loading Teachers..."
                                          : availableTeachers.length === 0
                                            ? "No Assigned Teacher Available"
                                            : "Select Teacher"}
                                </option>

                                {availableTeachers.map((teacher) => (
                                    <option
                                        key={teacher.teacherId}
                                        value={teacher.teacherId}
                                    >
                                        {teacher.name} ({teacher.teacherId})
                                    </option>
                                ))}
                            </select>

                            {form.classId &&
                                form.sectionId &&
                                !teachersLoading &&
                                availableTeachers.length === 0 && (
                                    <p className="mt-1.5 text-xs text-amber-600">
                                        No active teacher is assigned to this
                                        class and section.
                                    </p>
                                )}
                        </div>

                        {/* Day */}

                        <div>
                            <label className="mb-2 flex items-center gap-2 text-sm font-medium text-gray-700">
                                <CalendarDays className="h-4 w-4 text-[#3730A3]" />
                                Day <span className="text-red-600">*</span>
                            </label>

                            <select
                                value={form.day}
                                onChange={handleChange("day")}
                                required
                                className={inputClassName}
                            >
                                {DAYS.map((day) => (
                                    <option key={day} value={day}>
                                        {day}
                                    </option>
                                ))}
                            </select>
                        </div>

                        {/* Start Time */}

                        <div>
                            <label className="mb-2 flex items-center gap-2 text-sm font-medium text-gray-700">
                                <Clock className="h-4 w-4 text-[#3730A3]" />
                                Start Time <span className="text-red-600">*</span>
                            </label>

                            <input
                                type="time"
                                value={form.startTime}
                                onChange={handleChange("startTime")}
                                required
                                className={inputClassName}
                            />
                        </div>

                        {/* End Time */}

                        <div>
                            <label className="mb-2 flex items-center gap-2 text-sm font-medium text-gray-700">
                                <Clock className="h-4 w-4 text-[#3730A3]" />
                                End Time <span className="text-red-600">*</span>
                            </label>

                            <input
                                type="time"
                                value={form.endTime}
                                onChange={handleChange("endTime")}
                                required
                                className={inputClassName}
                            />
                        </div>
                    </div>

                    <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                        {editingRoutineId && (
                            <button
                                type="button"
                                onClick={resetForm}
                                className={`${secondaryButtonClassName} w-full sm:w-auto`}
                            >
                                <X className="h-4 w-4" />
                                Cancel Edit
                            </button>
                        )}

                        <button
                            type="submit"
                            disabled={isSubmitting}
                            className={`${primaryButtonClassName} w-full sm:w-auto`}
                        >
                            {isSubmitting ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                            ) : editingRoutineId ? (
                                <Save className="h-4 w-4" />
                            ) : (
                                <CalendarDays className="h-4 w-4" />
                            )}

                            {isSubmitting
                                ? "Saving..."
                                : editingRoutineId
                                  ? "Save Changes"
                                  : "Create Routine"}
                        </button>
                    </div>
                </form>
            </SectionCard>

            {/* Filters */}

            <SectionCard
                title="Filter Routines"
                subtitle="Find routines by class, section or day."
            >
                <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
                    <div className="w-full sm:min-w-[150px] sm:flex-1">
                        <select
                            value={filterClassId}
                            onChange={handleFilterClassChange}
                            className={inputClassName}
                        >
                            <option value="">All Classes</option>

                            {classes.map((cls) => (
                                <option key={cls.classId} value={cls.classId}>
                                    {cls.name}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="w-full sm:min-w-[150px] sm:flex-1">
                        <select
                            value={filterSectionId}
                            onChange={(e) =>
                                setFilterSectionId(e.target.value)
                            }
                            disabled={!filterClassId || filterSectionsLoading}
                            className={inputClassName}
                        >
                            <option value="">
                                {filterSectionsLoading
                                    ? "Loading Sections..."
                                    : "All Sections"}
                            </option>

                            {filterSections.map((section) => (
                                <option
                                    key={section.sectionId}
                                    value={section.sectionId}
                                >
                                    {section.name}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="w-full sm:min-w-[150px] sm:flex-1">
                        <select
                            value={filterDay}
                            onChange={(e) => setFilterDay(e.target.value)}
                            className={inputClassName}
                        >
                            <option value="">All Days</option>

                            {DAYS.map((day) => (
                                <option key={day} value={day}>
                                    {day}
                                </option>
                            ))}
                        </select>
                    </div>

                    <button
                        type="button"
                        onClick={() => {
                            setFilterClassId("");
                            setFilterSectionId("");
                            setFilterSections([]);
                            setFilterDay("");
                        }}
                        className={`${secondaryButtonClassName} w-full sm:w-auto`}
                    >
                        <RotateCcw className="h-4 w-4" />
                        Reset Filters
                    </button>
                </div>
            </SectionCard>

            {/* Routine Table */}

            <SectionCard
                title="Weekly Routines"
                subtitle={
                    loading
                        ? "Loading routines..."
                        : `${routines.length} routine${routines.length === 1 ? "" : "s"}`
                }
            >
                {loading ? (
                    <div className="flex flex-col items-center justify-center gap-3 py-12 text-sm text-gray-500">
                        <Loader2 className="h-6 w-6 animate-spin text-[#3730A3]" />
                        <span>Loading routines...</span>
                    </div>
                ) : error ? (
                    <div className="flex flex-col items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-700 sm:flex-row sm:items-center sm:p-6">
                        <AlertCircle className="h-5 w-5 shrink-0" />
                        <p className="break-words">{error}</p>
                    </div>
                ) : routines.length === 0 ? (
                    <div className="flex flex-col items-center rounded-2xl border border-dashed border-indigo-200 bg-white/70 px-5 py-10 text-center">
                        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-indigo-100 text-[#3730A3]">
                            <CalendarDays size={22} />
                        </div>

                        <h4 className="mt-4 text-sm font-semibold text-[#1F2937]">
                            No routines found
                        </h4>

                        <p className="mt-1 max-w-md text-sm leading-relaxed text-gray-500">
                            Create a routine above to get started.
                        </p>
                    </div>
                ) : (
                    <div className="overflow-x-auto rounded-xl border border-indigo-100/70">
                        <table className="w-full min-w-[1050px] text-left text-sm">
                            <thead className="bg-[#F8F7FF] text-xs uppercase tracking-wide text-gray-500">
                                <tr>
                                    <th className="px-4 py-3 font-semibold">Class</th>
                                    <th className="px-4 py-3 font-semibold">Section</th>
                                    <th className="px-4 py-3 font-semibold">Subject</th>
                                    <th className="px-4 py-3 font-semibold">Teacher</th>
                                    <th className="px-4 py-3 font-semibold">Day</th>
                                    <th className="px-4 py-3 font-semibold">Start Time</th>
                                    <th className="px-4 py-3 font-semibold">End Time</th>
                                    <th className="px-4 py-3 font-semibold">Actions</th>
                                </tr>
                            </thead>

                            <tbody className="divide-y divide-indigo-50">
                                {routines.map((routine) => (
                                    <tr
                                        key={routine.routineId}
                                        className="transition hover:bg-indigo-50/30"
                                    >
                                        <td className="whitespace-nowrap px-4 py-3 align-middle font-semibold text-gray-800">
                                            {getClassName(routine.classId)}
                                        </td>

                                        <td className="whitespace-nowrap px-4 py-3 align-middle text-gray-600">
                                            {getSectionName(routine.sectionId)}
                                        </td>

                                        <td className="whitespace-nowrap px-4 py-3 align-middle text-gray-700">
                                            {getSubjectName(routine.subjectId)}
                                        </td>

                                        <td className="whitespace-nowrap px-4 py-3 align-middle text-gray-700">
                                            {routine.teacherName || (
                                                <span className="text-amber-600">
                                                    Not Assigned
                                                </span>
                                            )}
                                        </td>

                                        <td className="whitespace-nowrap px-4 py-3 align-middle text-gray-600">
                                            {routine.day}
                                        </td>

                                        <td className="whitespace-nowrap px-4 py-3 align-middle text-gray-600">
                                            {routine.startTime}
                                        </td>

                                        <td className="whitespace-nowrap px-4 py-3 align-middle text-gray-600">
                                            {routine.endTime}
                                        </td>

                                        <td className="whitespace-nowrap px-4 py-3 align-middle">
                                            <div className="flex items-center gap-1">
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        handleEdit(routine)
                                                    }
                                                    title="Edit"
                                                    aria-label="Edit routine"
                                                    className="rounded-lg p-2 text-[#3730A3] transition hover:bg-indigo-50"
                                                >
                                                    <Pencil size={18} />
                                                </button>

                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        handleDelete(routine)
                                                    }
                                                    disabled={
                                                        deletingRoutineId ===
                                                        routine.routineId
                                                    }
                                                    title="Delete"
                                                    aria-label="Delete routine"
                                                    className="rounded-lg p-2 text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40"
                                                >
                                                    {deletingRoutineId ===
                                                    routine.routineId ? (
                                                        <Loader2
                                                            size={18}
                                                            className="animate-spin"
                                                        />
                                                    ) : (
                                                        <Trash2 size={18} />
                                                    )}
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}

                <div className="mt-4 flex justify-end">
                    <button
                        type="button"
                        onClick={reloadRoutines}
                        className={`${secondaryButtonClassName} w-full sm:w-auto`}
                    >
                        <RotateCcw className="h-4 w-4" />
                        Refresh
                    </button>
                </div>
            </SectionCard>
        </div>
    );
}
