"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
    ArrowLeft,
    CalendarDays,
    CircleCheck,
    ClipboardList,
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

// Format Amount As BDT (same as Student Payment History page)
const formatAmount = (amount) =>
    `৳${Number(amount ?? 0).toLocaleString("en-IN", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    })}`;

// Payment Status Badge Colors
const paymentStatusStyles = {
    PAID: "bg-emerald-100 text-emerald-700",
    PARTIAL: "bg-amber-100 text-amber-700",
    UNPAID: "bg-red-100 text-red-700",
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

export default function StudentDetailsClient() {
    const params = useParams();
    const studentId = params?.studentId;

    const [student, setStudent] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        if (!studentId) return;

        let cancelled = false;

        const fetchStudentDetails = async () => {
            try {
                setLoading(true);
                setError(null);

                const response = await fetch(`${API_URL}/api/students/${studentId}`, {
                    credentials: "include",
                });

                const result = await response.json();

                if (!response.ok) {
                    throw new Error(result.message || "Failed to fetch student details.");
                }

                if (!cancelled) setStudent(result.data);
            } catch (err) {
                if (cancelled) return;
                setError(err.message);
                toast.error(err.message);
            } finally {
                if (!cancelled) setLoading(false);
            }
        };

        fetchStudentDetails();

        return () => {
            cancelled = true;
        };
    }, [studentId]);

    if (loading) {
        return (
            <div className="flex min-h-[50vh] items-center justify-center gap-2 text-sm text-gray-500">
                <Loader2 className="h-6 w-6 animate-spin text-[#3730A3]" />
                Loading student details...
            </div>
        );
    }

    if (error || !student) {
        return (
            <div className="space-y-6">
                <Link
                    href="/dashboard/students"
                    className="inline-flex items-center gap-2 text-sm font-semibold text-[#3730A3] hover:underline"
                >
                    <ArrowLeft size={16} />
                    Back to Students
                </Link>
                <div className="flex flex-col items-center px-4 py-12 text-center">
                    <div className="flex h-14 w-14 items-center justify-center rounded-full bg-red-100 text-red-600">
                        <User className="h-7 w-7" />
                    </div>
                    <h2 className="mt-4 text-xl font-semibold text-gray-800">
                        Student Not Available
                    </h2>
                    <p className="mt-1 max-w-md text-sm text-gray-500">
                        {error || "Student not found."}
                    </p>
                </div>
            </div>
        );
    }

    const payment = student.payment || {};
    const paymentHistory = Array.isArray(student.paymentHistory)
        ? student.paymentHistory
        : [];
    const paymentStatus = payment.paymentStatus || "UNPAID";

    return (
        <div className="space-y-6">
            {/* Header */}
            <div>
                <Link
                    href="/dashboard/students"
                    className="inline-flex items-center gap-2 text-sm font-semibold text-[#3730A3] hover:underline"
                >
                    <ArrowLeft size={16} />
                    Back to Students
                </Link>

                <div className="mt-4 flex flex-wrap items-start justify-between gap-4">
                    <div className="flex items-center gap-4">
                        {student.image ? (
                            <img
                                src={student.image}
                                alt={student.name}
                                className="h-16 w-16 rounded-full border-2 border-indigo-100 object-cover"
                            />
                        ) : (
                            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-indigo-100 text-[#3730A3]">
                                <User className="h-8 w-8" />
                            </div>
                        )}
                        <div>
                            <h2 className="text-2xl font-bold text-gray-900 sm:text-3xl">
                                {student.name || "Not provided"}
                            </h2>
                            <p className="mt-1 text-sm text-gray-500">
                                {student.studentId || "Not provided"}
                                {student.className ? ` · Class ${student.className}` : ""}
                                {student.sectionName ? ` · Section ${student.sectionName}` : ""}
                                {student.rollNumber ? ` · Roll ${student.rollNumber}` : ""}
                            </p>
                        </div>
                    </div>

                    <Link
                        href={`/dashboard/students/${student.studentId}/edit`}
                        className="flex items-center gap-2 rounded-lg bg-[#3730A3] px-4 py-2.5 text-sm font-medium text-white transition hover:bg-indigo-800"
                    >
                        <Pencil className="h-4 w-4" />
                        Edit Student
                    </Link>
                </div>
            </div>

            {/* Personal Information */}
            <SectionCard title="Personal Information" subtitle="Student's personal details.">
                <div className="grid gap-4 sm:grid-cols-2">
                    <InfoField label="Full Name" value={student.name} />
                    <InfoField label="Student ID" value={student.studentId} />
                    <InfoField label="Date of Birth" value={formatDate(student.dateOfBirth)} />
                    <InfoField label="Gender" value={student.gender} />
                    <InfoField label="Blood Group" value={student.bloodGroup} />
                    <InfoField label="Phone Number" value={student.phone} />
                    <div className="sm:col-span-2">
                        <InfoField label="Address" value={student.address} />
                    </div>
                </div>
            </SectionCard>

            {/* Academic Information */}
            <SectionCard title="Academic Information" subtitle="Admission and academic details.">
                <div className="grid gap-4 sm:grid-cols-2">
                    <InfoField label="Admission Date" value={formatDate(student.admissionDate)} />
                    <InfoField label="Academic Year" value={student.academicYear} />
                    <InfoField label="Class" value={student.className} />
                    <InfoField label="Section" value={student.sectionName} />
                    <InfoField label="Roll Number" value={student.rollNumber} />
                </div>
            </SectionCard>

            {/* Guardian Information */}
            <SectionCard title="Guardian Information" subtitle="Guardian contact information.">
                <div className="grid gap-4 sm:grid-cols-2">
                    <InfoField label="Guardian Name" value={student.guardian?.name} />
                    <InfoField label="Relationship" value={student.guardian?.relationship} />
                    <InfoField label="Guardian Phone" value={student.guardian?.phone} />
                    <div className="sm:col-span-2">
                        <InfoField label="Guardian Address" value={student.guardian?.address} />
                    </div>
                </div>
            </SectionCard>

            {/* Account Information */}
            <SectionCard title="Account Information" subtitle="Login account details.">
                <div className="grid gap-4 sm:grid-cols-2">
                    <InfoField label="Login Email" value={student.loginEmail} />
                    <div className="rounded-xl border border-indigo-50 bg-[#F8F7FF] px-4 py-3">
                        <p className="flex items-center gap-2 text-xs font-medium text-gray-500">
                            <ShieldCheck size={14} className="text-[#3730A3]" />
                            Account Status
                        </p>
                        <p className="mt-1.5">
                            <Badge
                                className={
                                    accountStatusStyles[student.accountStatus] ||
                                    "bg-gray-100 text-gray-600"
                                }
                            >
                                {student.accountStatus || "Not provided"}
                            </Badge>
                        </p>
                    </div>
                    <InfoField label="Created Date" value={formatDate(student.createdAt)} />
                </div>
            </SectionCard>

            {/* Payment Information */}
            <SectionCard
                title="Payment Information"
                subtitle="Fee summary and recorded payments."
                actionLabel="Collect Payment"
                actionHref="/dashboard/payments"
            >
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <InfoField label="Total Fee" value={formatAmount(payment.totalFee)} />
                    <InfoField label="Paid Amount" value={formatAmount(payment.paidAmount)} />
                    <InfoField label="Due Amount" value={formatAmount(payment.dueAmount)} />
                    <div className="rounded-xl border border-indigo-50 bg-[#F8F7FF] px-4 py-3">
                        <p className="flex items-center gap-2 text-xs font-medium text-gray-500">
                            <CircleCheck size={14} className="text-[#3730A3]" />
                            Payment Status
                        </p>
                        <p className="mt-1.5">
                            <Badge
                                className={
                                    paymentStatusStyles[paymentStatus] ||
                                    "bg-indigo-50 text-[#3730A3]"
                                }
                            >
                                {paymentStatus}
                            </Badge>
                        </p>
                    </div>
                </div>

                <div className="mt-6">
                    <h4 className="flex items-center gap-2 text-sm font-semibold text-gray-800">
                        <ClipboardList size={16} className="text-[#3730A3]" />
                        Payment History
                    </h4>

                    {paymentHistory.length === 0 ? (
                        <p className="mt-3 rounded-xl border border-indigo-50 bg-[#F8F7FF] px-4 py-4 text-sm text-gray-500">
                            No payment records yet. Payments recorded for this student will
                            appear here.
                        </p>
                    ) : (
                        <div className="mt-4 overflow-x-auto">
                            <table className="w-full min-w-[640px] text-left">
                                <thead>
                                    <tr className="border-b border-indigo-50 text-xs font-semibold uppercase tracking-wide text-gray-400">
                                        <th className="pb-3 pr-4 font-semibold">Payment Date</th>
                                        <th className="pb-3 pr-4 font-semibold">Payment ID</th>
                                        <th className="pb-3 pr-4 text-right font-semibold">Amount</th>
                                        <th className="pb-3 pl-4 font-semibold">Received By</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {paymentHistory.map((entry, index) => (
                                        <tr
                                            key={entry.paymentId || index}
                                            className="border-b border-indigo-50 last:border-b-0"
                                        >
                                            <td className="whitespace-nowrap py-4 pr-4 text-sm text-gray-600">
                                                {formatDate(entry.paymentDate)}
                                            </td>
                                            <td className="max-w-[220px] break-all pr-4 font-mono text-xs text-gray-500">
                                                {entry.paymentId || "Not provided"}
                                            </td>
                                            <td className="whitespace-nowrap py-4 text-right text-sm font-semibold text-[#1F2937]">
                                                {formatAmount(entry.amount)}
                                            </td>
                                            <td className="max-w-[220px] break-all py-4 pl-4 font-mono text-xs text-gray-500">
                                                {entry.receivedBy || "Not provided"}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            </SectionCard>

            <p className="flex items-center gap-2 text-xs text-gray-400">
                <CalendarDays size={14} />
                Student record last updated: {formatDate(student.updatedAt)}
            </p>
        </div>
    );
}
