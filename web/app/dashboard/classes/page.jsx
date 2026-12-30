"use client";

import { useEffect, useState } from "react";
import {
    AlertCircle,
    Ban,
    BookOpen,
    CircleCheck,
    Hash,
    Layers,
    Loader2,
    Pencil,
    RotateCcw,
    Save,
    School,
    X,
} from "lucide-react";
import { toast } from "sonner";
import { Badge, SectionCard } from "@/components/dashboard/widgets";

const API_URL =
  typeof window === "undefined" ? process.env.NEXT_PUBLIC_API_URL : "";
  
const inputClassName =
    "w-full rounded-xl border border-indigo-100 bg-[#F8F7FF]/60 px-4 py-2.5 text-sm text-gray-800 outline-none transition placeholder:text-gray-400 focus:border-[#3730A3] focus:bg-white focus:ring-2 focus:ring-indigo-100 disabled:cursor-not-allowed disabled:opacity-60";

const primaryButtonClassName =
    "inline-flex items-center justify-center gap-2 rounded-xl bg-[#3730A3] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-800 disabled:cursor-not-allowed disabled:opacity-60";

const secondaryButtonClassName =
    "inline-flex items-center justify-center gap-2 rounded-xl border border-indigo-100 bg-white px-4 py-2.5 text-sm font-semibold text-[#3730A3] transition hover:bg-indigo-50 disabled:cursor-not-allowed disabled:opacity-60";

// Status Badge Colors
const statusStyles = {
    ACTIVE: "bg-emerald-100 text-emerald-700",
    INACTIVE: "bg-red-100 text-red-700",
};

const classInitialForm = { name: "", gradeLevel: "", displayOrder: "" };
const sectionInitialForm = { name: "", displayOrder: "" };

export default function ClassesAndSectionsPage() {
    const [classes, setClasses] = useState([]);
    const [loadingClasses, setLoadingClasses] = useState(true);
    const [classesError, setClassesError] = useState(null);

    const [classForm, setClassForm] = useState(classInitialForm);
    const [editingClassId, setEditingClassId] = useState(null);
    const [isSubmittingClass, setIsSubmittingClass] = useState(false);
    const [classActionId, setClassActionId] = useState(null);

    const [selectedClass, setSelectedClass] = useState(null);
    const [sections, setSections] = useState([]);
    const [loadingSections, setLoadingSections] = useState(false);
    const [sectionForm, setSectionForm] = useState(sectionInitialForm);
    const [editingSectionId, setEditingSectionId] = useState(null);
    const [isSubmittingSection, setIsSubmittingSection] = useState(false);
    const [sectionActionId, setSectionActionId] = useState(null);

    const [reloadKey, setReloadKey] = useState(0);
    const reloadClasses = () => setReloadKey((k) => k + 1);

    // Fetch sections for a class
    const fetchSections = async (classId) => {
        try {
            setLoadingSections(true);

            const response = await fetch(
                `${API_URL}/api/academics/sections?classId=${encodeURIComponent(classId)}&includeInactive=true`,
                { credentials: "include" }
            );

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.message || "Failed to fetch sections.");
            }

            setSections(result.data || []);
        } catch (err) {
            setSections([]);
            toast.error(err.message);
        } finally {
            setLoadingSections(false);
        }
    };

    // Fetch classes
    useEffect(() => {
        let cancelled = false;

        const fetchClasses = async () => {
            try {
                setLoadingClasses(true);
                setClassesError(null);

                const response = await fetch(`${API_URL}/api/academics/classes?includeInactive=true`, {
                    credentials: "include",
                });

                const result = await response.json();

                if (!response.ok) {
                    throw new Error(result.message || "Failed to fetch classes.");
                }

                if (!cancelled) setClasses(result.data || []);
            } catch (err) {
                if (cancelled) return;
                setClassesError(err.message);
                toast.error(err.message);
            } finally {
                if (!cancelled) setLoadingClasses(false);
            }
        };

        fetchClasses();

        return () => {
            cancelled = true;
        };
    }, [reloadKey]);

    const handleClassChange = (field) => (e) => {
        setClassForm((prev) => ({ ...prev, [field]: e.target.value }));
    };

    const handleSectionChange = (field) => (e) => {
        setSectionForm((prev) => ({ ...prev, [field]: e.target.value }));
    };

    const resetClassForm = () => {
        setClassForm(classInitialForm);
        setEditingClassId(null);
    };

    const resetSectionForm = () => {
        setSectionForm(sectionInitialForm);
        setEditingSectionId(null);
    };

    // Create / Update Class
    const handleClassSubmit = async (e) => {
        e.preventDefault();

        try {
            setIsSubmittingClass(true);

            const isEditing = Boolean(editingClassId);
            const response = await fetch(
                isEditing
                    ? `${API_URL}/api/academics/classes/${editingClassId}`
                    : `${API_URL}/api/academics/classes`,
                {
                    method: isEditing ? "PATCH" : "POST",
                    credentials: "include",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        name: classForm.name.trim(),
                        gradeLevel:
                            classForm.gradeLevel === "" ? null : Number(classForm.gradeLevel),
                        displayOrder:
                            classForm.displayOrder === "" ? 0 : Number(classForm.displayOrder),
                    }),
                }
            );

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.message || "Failed to save class.");
            }

            toast.success(isEditing ? "Class updated successfully." : "Class created successfully.");
            resetClassForm();
            reloadClasses();

            if (isEditing && selectedClass?.classId === editingClassId) {
                setSelectedClass(result.data);
            }
        } catch (err) {
            toast.error(err.message);
        } finally {
            setIsSubmittingClass(false);
        }
    };

    // Start Editing A Class
    const handleEditClass = (cls) => {
        setEditingClassId(cls.classId);
        setClassForm({
            name: cls.name || "",
            gradeLevel: cls.gradeLevel ?? "",
            displayOrder: cls.displayOrder ?? "",
        });
    };

    // Activate / Deactivate Class
    const handleToggleClassStatus = async (cls) => {
        const nextStatus = cls.status === "ACTIVE" ? "INACTIVE" : "ACTIVE";

        try {
            setClassActionId(cls.classId);

            const response = await fetch(`${API_URL}/api/academics/classes/${cls.classId}/status`, {
                method: "PATCH",
                credentials: "include",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ status: nextStatus }),
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.message || "Failed to update class status.");
            }

            toast.success(
                nextStatus === "ACTIVE"
                    ? "Class activated successfully."
                    : "Class deactivated successfully."
            );
            reloadClasses();

            if (selectedClass?.classId === cls.classId) {
                setSelectedClass(result.data);
            }
        } catch (err) {
            toast.error(err.message);
        } finally {
            setClassActionId(null);
        }
    };

    // Select A Class To Manage Its Sections
    const handleSelectClass = (cls) => {
        setSelectedClass(cls);
        resetSectionForm();
        fetchSections(cls.classId);
    };

    // Create / Update Section
    const handleSectionSubmit = async (e) => {
        e.preventDefault();

        if (!selectedClass) return;

        try {
            setIsSubmittingSection(true);

            const isEditing = Boolean(editingSectionId);
            const response = await fetch(
                isEditing
                    ? `${API_URL}/api/academics/sections/${editingSectionId}`
                    : `${API_URL}/api/academics/sections`,
                {
                    method: isEditing ? "PATCH" : "POST",
                    credentials: "include",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(
                        isEditing
                            ? {
                                  name: sectionForm.name.trim(),
                                  displayOrder:
                                      sectionForm.displayOrder === ""
                                          ? 0
                                          : Number(sectionForm.displayOrder),
                              }
                            : {
                                  classId: selectedClass.classId,
                                  name: sectionForm.name.trim(),
                                  displayOrder:
                                      sectionForm.displayOrder === ""
                                          ? 0
                                          : Number(sectionForm.displayOrder),
                              }
                    ),
                }
            );

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.message || "Failed to save section.");
            }

            toast.success(
                isEditing ? "Section updated successfully." : "Section created successfully."
            );
            resetSectionForm();
            await fetchSections(selectedClass.classId);
        } catch (err) {
            toast.error(err.message);
        } finally {
            setIsSubmittingSection(false);
        }
    };

    // Start Editing A Section
    const handleEditSection = (section) => {
        setEditingSectionId(section.sectionId);
        setSectionForm({
            name: section.name || "",
            displayOrder: section.displayOrder ?? "",
        });
    };

    // Activate / Deactivate Section
    const handleToggleSectionStatus = async (section) => {
        const nextStatus = section.status === "ACTIVE" ? "INACTIVE" : "ACTIVE";

        try {
            setSectionActionId(section.sectionId);

            const response = await fetch(
                `${API_URL}/api/academics/sections/${section.sectionId}/status`,
                {
                    method: "PATCH",
                    credentials: "include",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ status: nextStatus }),
                }
            );

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.message || "Failed to update section status.");
            }

            toast.success(
                nextStatus === "ACTIVE"
                    ? "Section activated successfully."
                    : "Section deactivated successfully."
            );
            await fetchSections(selectedClass.classId);
        } catch (err) {
            toast.error(err.message);
        } finally {
            setSectionActionId(null);
        }
    };

    return (
        <div className="space-y-6">
            {/* Page Header */}
            <div>
                <h2 className="text-2xl font-bold tracking-tight text-[#1F2937] sm:text-3xl">
                    Classes &amp; Sections
                </h2>
                <p className="mt-1.5 text-sm leading-relaxed text-gray-500 sm:text-base">
                    Manage classes and the sections under each class.
                </p>
            </div>

            {/* Create / Edit Class */}
            <SectionCard
                title={editingClassId ? "Edit Class" : "Create Class"}
                subtitle="Class names must be unique. Display order controls how classes are sorted."
            >
                <form onSubmit={handleClassSubmit} className="grid gap-5 md:grid-cols-3">
                    <div>
                        <label className="mb-2 flex items-center gap-2 text-sm font-medium text-gray-700">
                            <School className="h-4 w-4 text-[#3730A3]" />
                            Class Name <span className="text-red-600">*</span>
                        </label>
                        <input
                            type="text"
                            value={classForm.name}
                            onChange={handleClassChange("name")}
                            placeholder="Example: Class 8"
                            required
                            className={inputClassName}
                        />
                    </div>

                    <div>
                        <label className="mb-2 flex items-center gap-2 text-sm font-medium text-gray-700">
                            <Hash className="h-4 w-4 text-[#3730A3]" />
                            Grade Level
                        </label>
                        <input
                            type="number"
                            value={classForm.gradeLevel}
                            onChange={handleClassChange("gradeLevel")}
                            placeholder="Example: 8"
                            min="1"
                            max="20"
                            step="1"
                            className={inputClassName}
                        />
                    </div>

                    <div>
                        <label className="mb-2 flex items-center gap-2 text-sm font-medium text-gray-700">
                            <Layers className="h-4 w-4 text-[#3730A3]" />
                            Display Order
                        </label>
                        <input
                            type="number"
                            value={classForm.displayOrder}
                            onChange={handleClassChange("displayOrder")}
                            placeholder="0"
                            min="0"
                            step="1"
                            className={inputClassName}
                        />
                    </div>

                    <div className="flex flex-col gap-3 sm:flex-row md:col-span-3">
                        <button
                            type="submit"
                            disabled={isSubmittingClass}
                            className={`${primaryButtonClassName} w-full sm:w-auto`}
                        >
                            {isSubmittingClass ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                            ) : editingClassId ? (
                                <Save className="h-4 w-4" />
                            ) : (
                                <School className="h-4 w-4" />
                            )}
                            {editingClassId ? "Save Changes" : "Create Class"}
                        </button>

                        {editingClassId && (
                            <button
                                type="button"
                                onClick={resetClassForm}
                                className={`${secondaryButtonClassName} w-full sm:w-auto`}
                            >
                                <X className="h-4 w-4" />
                                Cancel Edit
                            </button>
                        )}
                    </div>
                </form>
            </SectionCard>

            {/* Classes Table */}
            <SectionCard
                title="Classes"
                subtitle={
                    loadingClasses
                        ? "Loading classes..."
                        : `${classes.length} class${classes.length === 1 ? "" : "es"}`
                }
            >
                {loadingClasses ? (
                    <div className="flex flex-col items-center justify-center gap-3 py-12 text-sm text-gray-500">
                        <Loader2 className="h-6 w-6 animate-spin text-[#3730A3]" />
                        <span>Loading classes...</span>
                    </div>
                ) : classesError ? (
                    <div className="flex flex-col items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-700 sm:flex-row sm:items-center sm:p-6">
                        <AlertCircle className="h-5 w-5 shrink-0" />
                        <p className="break-words">{classesError}</p>
                    </div>
                ) : classes.length === 0 ? (
                    <div className="flex flex-col items-center rounded-2xl border border-dashed border-indigo-200 bg-white/70 px-5 py-10 text-center">
                        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-indigo-100 text-[#3730A3]">
                            <School size={22} />
                        </div>
                        <h4 className="mt-4 text-sm font-semibold text-[#1F2937]">No classes yet</h4>
                        <p className="mt-1 max-w-md text-sm leading-relaxed text-gray-500">
                            Create the first class above to get started.
                        </p>
                    </div>
                ) : (
                    <div className="overflow-x-auto rounded-xl border border-indigo-100/70">
                        <table className="w-full min-w-[760px] text-left text-sm">
                            <thead className="bg-[#F8F7FF] text-xs uppercase tracking-wide text-gray-500">
                                <tr>
                                    <th className="px-4 py-3 font-semibold">Class</th>
                                    <th className="px-4 py-3 font-semibold">Class ID</th>
                                    <th className="px-4 py-3 font-semibold">Grade Level</th>
                                    <th className="px-4 py-3 font-semibold">Display Order</th>
                                    <th className="px-4 py-3 font-semibold">Status</th>
                                    <th className="px-4 py-3 font-semibold">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-indigo-50">
                                {classes.map((cls) => (
                                    <tr
                                        key={cls.classId}
                                        className={`transition hover:bg-indigo-50/30 ${
                                            selectedClass?.classId === cls.classId ? "bg-indigo-50/60" : ""
                                        }`}
                                    >
                                        <td className="whitespace-nowrap px-4 py-3 align-middle font-semibold text-gray-800">
                                            {cls.name}
                                        </td>
                                        <td className="whitespace-nowrap px-4 py-3 align-middle text-gray-600">
                                            {cls.classId}
                                        </td>
                                        <td className="whitespace-nowrap px-4 py-3 align-middle text-gray-600">
                                            {cls.gradeLevel ?? "—"}
                                        </td>
                                        <td className="whitespace-nowrap px-4 py-3 align-middle text-gray-600">
                                            {cls.displayOrder ?? 0}
                                        </td>
                                        <td className="whitespace-nowrap px-4 py-3 align-middle">
                                            <Badge className={statusStyles[cls.status] || "bg-gray-100 text-gray-600"}>
                                                {cls.status || "Not provided"}
                                            </Badge>
                                        </td>
                                        <td className="whitespace-nowrap px-4 py-3 align-middle">
                                            <div className="flex items-center gap-1">
                                                <button
                                                    type="button"
                                                    onClick={() => handleSelectClass(cls)}
                                                    className="rounded-lg px-3 py-1.5 text-xs font-semibold text-[#3730A3] transition hover:bg-indigo-50"
                                                >
                                                    Manage Sections
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => handleEditClass(cls)}
                                                    aria-label={`Edit ${cls.name}`}
                                                    title="Edit"
                                                    className="rounded-lg p-2 text-[#3730A3] transition hover:bg-indigo-50"
                                                >
                                                    <Pencil size={18} />
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => handleToggleClassStatus(cls)}
                                                    disabled={classActionId === cls.classId}
                                                    aria-label={`${cls.status === "ACTIVE" ? "Deactivate" : "Activate"} ${cls.name}`}
                                                    title={cls.status === "ACTIVE" ? "Deactivate" : "Activate"}
                                                    className={`rounded-lg p-2 transition disabled:cursor-not-allowed disabled:opacity-40 ${
                                                        cls.status === "ACTIVE"
                                                            ? "text-red-600 hover:bg-red-50"
                                                            : "text-emerald-600 hover:bg-emerald-50"
                                                    }`}
                                                >
                                                    {classActionId === cls.classId ? (
                                                        <Loader2 size={18} className="animate-spin" />
                                                    ) : cls.status === "ACTIVE" ? (
                                                        <Ban size={18} />
                                                    ) : (
                                                        <CircleCheck size={18} />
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
                        onClick={reloadClasses}
                        className={`${secondaryButtonClassName} w-full sm:w-auto`}
                    >
                        <RotateCcw className="h-4 w-4" />
                        Refresh
                    </button>
                </div>
            </SectionCard>

            {/* Sections For Selected Class */}
            <SectionCard
                title={selectedClass ? `Sections — ${selectedClass.name}` : "Sections"}
                subtitle={
                    selectedClass
                        ? "Section names must be unique within this class."
                        : "Select a class first to manage its sections."
                }
            >
                {selectedClass ? (
                    <>
                        <form onSubmit={handleSectionSubmit} className="grid gap-5 md:grid-cols-3">
                            <div>
                                <label className="mb-2 flex items-center gap-2 text-sm font-medium text-gray-700">
                                    <BookOpen className="h-4 w-4 text-[#3730A3]" />
                                    Section Name <span className="text-red-600">*</span>
                                </label>
                                <input
                                    type="text"
                                    value={sectionForm.name}
                                    onChange={handleSectionChange("name")}
                                    placeholder="Example: A"
                                    required
                                    className={inputClassName}
                                />
                            </div>

                            <div>
                                <label className="mb-2 flex items-center gap-2 text-sm font-medium text-gray-700">
                                    <Layers className="h-4 w-4 text-[#3730A3]" />
                                    Display Order
                                </label>
                                <input
                                    type="number"
                                    value={sectionForm.displayOrder}
                                    onChange={handleSectionChange("displayOrder")}
                                    placeholder="0"
                                    min="0"
                                    step="1"
                                    className={inputClassName}
                                />
                            </div>

                            <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
                                <button
                                    type="submit"
                                    disabled={isSubmittingSection}
                                    className={`${primaryButtonClassName} w-full sm:w-auto`}
                                >
                                    {isSubmittingSection ? (
                                        <Loader2 className="h-4 w-4 animate-spin" />
                                    ) : editingSectionId ? (
                                        <Save className="h-4 w-4" />
                                    ) : (
                                        <BookOpen className="h-4 w-4" />
                                    )}
                                    {editingSectionId ? "Save Changes" : "Create Section"}
                                </button>

                                {editingSectionId && (
                                    <button
                                        type="button"
                                        onClick={resetSectionForm}
                                        className={`${secondaryButtonClassName} w-full sm:w-auto`}
                                    >
                                        <X className="h-4 w-4" />
                                        Cancel Edit
                                    </button>
                                )}
                            </div>
                        </form>

                        <div className="mt-6">
                            {loadingSections ? (
                                <div className="flex flex-col items-center justify-center gap-3 py-10 text-sm text-gray-500">
                                    <Loader2 className="h-5 w-5 animate-spin text-[#3730A3]" />
                                    <span>Loading sections...</span>
                                </div>
                            ) : sections.length === 0 ? (
                                <div className="rounded-2xl border border-dashed border-indigo-200 bg-white/70 px-5 py-8 text-center text-sm leading-relaxed text-gray-500">
                                    No sections for {selectedClass.name} yet. Create the first
                                    section above.
                                </div>
                            ) : (
                                <div className="overflow-x-auto rounded-xl border border-indigo-100/70">
                                    <table className="w-full min-w-[560px] text-left text-sm">
                                        <thead className="bg-[#F8F7FF] text-xs uppercase tracking-wide text-gray-500">
                                            <tr>
                                                <th className="px-4 py-3 font-semibold">Section</th>
                                                <th className="px-4 py-3 font-semibold">Section ID</th>
                                                <th className="px-4 py-3 font-semibold">Display Order</th>
                                                <th className="px-4 py-3 font-semibold">Status</th>
                                                <th className="px-4 py-3 font-semibold">Actions</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-indigo-50">
                                            {sections.map((section) => (
                                                <tr key={section.sectionId} className="transition hover:bg-indigo-50/30">
                                                    <td className="whitespace-nowrap px-4 py-3 align-middle font-semibold text-gray-800">
                                                        {section.name}
                                                    </td>
                                                    <td className="whitespace-nowrap px-4 py-3 align-middle text-gray-600">
                                                        {section.sectionId}
                                                    </td>
                                                    <td className="whitespace-nowrap px-4 py-3 align-middle text-gray-600">
                                                        {section.displayOrder ?? 0}
                                                    </td>
                                                    <td className="whitespace-nowrap px-4 py-3 align-middle">
                                                        <Badge className={statusStyles[section.status] || "bg-gray-100 text-gray-600"}>
                                                            {section.status || "Not provided"}
                                                        </Badge>
                                                    </td>
                                                    <td className="whitespace-nowrap px-4 py-3 align-middle">
                                                        <div className="flex items-center gap-1">
                                                            <button
                                                                type="button"
                                                                onClick={() => handleEditSection(section)}
                                                                aria-label={`Edit section ${section.name}`}
                                                                title="Edit"
                                                                className="rounded-lg p-2 text-[#3730A3] transition hover:bg-indigo-50"
                                                            >
                                                                <Pencil size={18} />
                                                            </button>
                                                            <button
                                                                type="button"
                                                                onClick={() => handleToggleSectionStatus(section)}
                                                                disabled={sectionActionId === section.sectionId}
                                                                aria-label={`${section.status === "ACTIVE" ? "Deactivate" : "Activate"} section ${section.name}`}
                                                                title={section.status === "ACTIVE" ? "Deactivate" : "Activate"}
                                                                className={`rounded-lg p-2 transition disabled:cursor-not-allowed disabled:opacity-40 ${
                                                                    section.status === "ACTIVE"
                                                                        ? "text-red-600 hover:bg-red-50"
                                                                        : "text-emerald-600 hover:bg-emerald-50"
                                                                }`}
                                                            >
                                                                {sectionActionId === section.sectionId ? (
                                                                    <Loader2 size={18} className="animate-spin" />
                                                                ) : section.status === "ACTIVE" ? (
                                                                    <Ban size={18} />
                                                                ) : (
                                                                    <CircleCheck size={18} />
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
                        </div>
                    </>
                ) : (
                    <div className="flex flex-col items-center rounded-2xl border border-dashed border-indigo-200 bg-white/70 px-5 py-10 text-center">
                        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-indigo-100 text-[#3730A3]">
                            <BookOpen size={22} />
                        </div>
                        <h4 className="mt-4 text-sm font-semibold text-[#1F2937]">Select a class</h4>
                        <p className="mt-1 max-w-md text-sm leading-relaxed text-gray-500">
                            Click &quot;Manage Sections&quot; on a class above to create and manage
                            its sections.
                        </p>
                    </div>
                )}
            </SectionCard>
        </div>
    );
}
