"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
    ArrowLeft,
    Ban,
    CircleCheck,
    Loader2,
    Pencil,
    ShieldCheck,
    User,
} from "lucide-react";
import { toast } from "sonner";
import { Badge, SectionCard } from "@/components/dashboard/widgets";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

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

// Account Status Badge Colors
const accountStatusStyles = {
    ACTIVE: "bg-emerald-100 text-emerald-700",
    INACTIVE: "bg-red-100 text-red-700",
};

// Information Field
function InfoField({ label, value }) {
    return (
        <div className="rounded-xl border border-indigo-50 bg-[#F8F7FF] px-4 py-3">
            <p className="text-xs font-medium text-gray-500">{label}</p>
            <p className="mt-1.5 break-words text-sm font-semibold text-[#1F2937]">
                {value || "Not provided"}
            </p>
        </div>
    );
}

const joinList = (values) =>
    Array.isArray(values) && values.length > 0 ? values.join(", ") : "";

export default function TeacherDetailsClient() {
    const params = useParams();
    const teacherId = params?.teacherId;

    const [teacher, setTeacher] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);

    useEffect(() => {
        if (!teacherId) return;

        let cancelled = false;

        const fetchTeacherDetails = async () => {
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

                if (!cancelled) setTeacher(result.data);
            } catch (err) {
                if (cancelled) return;
                setError(err.message);
                toast.error(err.message);
            } finally {
                if (!cancelled) setLoading(false);
            }
        };

        fetchTeacherDetails();

        return () => {
            cancelled = true;
        };
    }, [teacherId]);

    // Activate / Deactivate through the dedicated status API
    const handleToggleStatus = async () => {
        const nextStatus = teacher.accountStatus === "ACTIVE" ? "INACTIVE" : "ACTIVE";

        try {
            setIsUpdatingStatus(true);

            const response = await fetch(
                `${API_URL}/api/teachers/${teacherId}/status`,
                {
                    method: "PATCH",
                    credentials: "include",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({ accountStatus: nextStatus }),
                }
            );

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.message || "Failed to update teacher status.");
            }

            setTeacher((prev) => ({
                ...prev,
                accountStatus: result.data.accountStatus,
            }));
            toast.success(
                nextStatus === "ACTIVE"
                    ? "Teacher account activated successfully."
                    : "Teacher account deactivated successfully."
            );
        } catch (err) {
            toast.error(err.message);
        } finally {
            setIsUpdatingStatus(false);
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

    if (error || !teacher) {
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

    const isActive = teacher.accountStatus === "ACTIVE";

    return (
        <div className="space-y-6">
            {/* Header */}
            <div>
                <Link
                    href="/dashboard/teachers"
                    className="inline-flex items-center gap-2 text-sm font-semibold text-[#3730A3] hover:underline"
                >
                    <ArrowLeft size={16} />
                    Back to Teachers
                </Link>

                <div className="mt-4 flex flex-wrap items-start justify-between gap-4">
                    <div className="flex items-center gap-4">
                        {teacher.image ? (
                            <img
                                src={teacher.image}
                                alt={teacher.name}
                                className="h-16 w-16 rounded-full border-2 border-indigo-100 object-cover"
                            />
                        ) : (
                            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-amber-100 text-amber-700">
                                <User className="h-8 w-8" />
                            </div>
                        )}
                        <div>
                            <h2 className="text-2xl font-bold text-gray-900 sm:text-3xl">
                                {teacher.name || "Not provided"}
                            </h2>
                            <p className="mt-1 text-sm text-gray-500">
                                {teacher.teacherId || "Not provided"}
                                {teacher.designation ? ` · ${teacher.designation}` : ""}
                            </p>
                        </div>
                    </div>

                    <div className="flex flex-wrap gap-3">
                        <button
                            type="button"
                            onClick={handleToggleStatus}
                            disabled={isUpdatingStatus}
                            className={`flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-60 ${
                                isActive
                                    ? "border border-red-200 text-red-600 hover:bg-red-50"
                                    : "bg-[#3730A3] text-white hover:bg-indigo-800"
                            }`}
                        >
                            {isUpdatingStatus ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                            ) : isActive ? (
                                <Ban className="h-4 w-4" />
                            ) : (
                                <CircleCheck className="h-4 w-4" />
                            )}
                            {isActive ? "Deactivate" : "Activate"}
                        </button>

                        <Link
                            href={`/dashboard/teachers/${teacher.teacherId}/edit`}
                            className="flex items-center gap-2 rounded-lg bg-[#3730A3] px-4 py-2.5 text-sm font-medium text-white transition hover:bg-indigo-800"
                        >
                            <Pencil className="h-4 w-4" />
                            Edit Teacher
                        </Link>
                    </div>
                </div>
            </div>

            {/* Personal Information */}
            <SectionCard title="Personal Information" subtitle="Teacher's personal details.">
                <div className="grid gap-4 sm:grid-cols-2">
                    <InfoField label="Full Name" value={teacher.name} />
                    <InfoField label="Teacher ID" value={teacher.teacherId} />
                    <InfoField label="Date of Birth" value={formatDate(teacher.dateOfBirth)} />
                    <InfoField label="Gender" value={teacher.gender} />
                    <InfoField label="Blood Group" value={teacher.bloodGroup} />
                    <InfoField label="Phone Number" value={teacher.phone} />
                    <div className="sm:col-span-2">
                        <InfoField label="Address" value={teacher.address} />
                    </div>
                </div>
            </SectionCard>

            {/* Professional Information */}
            <SectionCard title="Professional Information" subtitle="Qualification and assignments.">
                <div className="grid gap-4 sm:grid-cols-2">
                    <InfoField label="Qualification" value={teacher.qualification} />
                    <InfoField label="Designation" value={teacher.designation} />
                    <InfoField label="Joining Date" value={formatDate(teacher.joiningDate)} />
                    <InfoField label="Employment Type" value={teacher.employmentType} />
                    <InfoField label="Assigned Subjects" value={joinList(teacher.assignedSubjects)} />
                    <InfoField label="Assigned Classes" value={joinList(teacher.assignedClasses)} />
                    <InfoField label="Assigned Sections" value={joinList(teacher.assignedSections)} />
                </div>
            </SectionCard>

            {/* Account Information */}
            <SectionCard title="Account Information" subtitle="Login account details.">
                <div className="grid gap-4 sm:grid-cols-2">
                    <InfoField label="Login Email" value={teacher.loginEmail} />
                    <div className="rounded-xl border border-indigo-50 bg-[#F8F7FF] px-4 py-3">
                        <p className="flex items-center gap-2 text-xs font-medium text-gray-500">
                            <ShieldCheck size={14} className="text-[#3730A3]" />
                            Account Status
                        </p>
                        <p className="mt-1.5">
                            <Badge
                                className={
                                    accountStatusStyles[teacher.accountStatus] ||
                                    "bg-gray-100 text-gray-600"
                                }
                            >
                                {teacher.accountStatus || "Not provided"}
                            </Badge>
                        </p>
                    </div>
                    <InfoField label="Created Date" value={formatDate(teacher.createdAt)} />
                </div>
            </SectionCard>

            <p className="text-xs text-gray-400">
                Teacher record last updated: {formatDate(teacher.updatedAt)}
            </p>
        </div>
    );
}
