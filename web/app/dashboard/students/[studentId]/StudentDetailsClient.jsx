"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
    AlertCircle,
    ArrowLeft,
    CalendarDays,
    CircleCheck,
    ClipboardList,
    Loader2,
    Pencil,
    ShieldCheck,
} from "lucide-react";
import { toast } from "sonner";
import { Badge, SectionCard } from "@/components/dashboard/widgets";
import AdminAvatar from "@/components/dashboard/AdminAvatar";
import {
    fetchAdminUserImageLookup,
    findAdminUserImage,
} from "@/components/dashboard/admin-user-images";
import { sortPaymentHistoryNewestFirst } from "@/lib/payment-history";

const API_URL =
  typeof window === "undefined" ? process.env.NEXT_PUBLIC_API_URL : "";
  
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
        <div className="rounded-xl border border-indigo-50 bg-[#F8F7FF] p-4">
            <p className="text-xs font-medium uppercase tracking-wide text-gray-500">{label}</p>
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
    const [userImageLookup, setUserImageLookup] = useState(null);

    // Profile photos uploaded from the Student profile page live on the Better
    // Auth user record; resolve that image as a fallback for Admin details.
    useEffect(() => {
        let cancelled = false;

        const loadUserImages = async () => {
            const lookup = await fetchAdminUserImageLookup();
            if (!cancelled) setUserImageLookup(lookup);
        };

        loadUserImages();

        return () => {
            cancelled = true;
        };
    }, []);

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
            <div className="flex min-h-[50vh] flex-col items-center justify-center gap-2.5 rounded-2xl border border-indigo-100/70 bg-white p-6 text-sm text-gray-500 shadow-sm">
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

    const payment = student.payment || {};
    const paymentHistory = sortPaymentHistoryNewestFirst(
        student.paymentHistory
    );
    const paymentStatus = payment.paymentStatus || "UNPAID";
    const studentImage =
        student.image ||
        findAdminUserImage(userImageLookup, {
            email: student.loginEmail,
            name: student.name,
            roles: ["STUDENT"],
        });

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

                <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-start sm:justify-between">
                    <div className="flex min-w-0 items-center gap-4">
                        <AdminAvatar
                            src={studentImage}
                            name={student.name}
                            alt={student.name || "Student"}
                            size="lg"
                            tone="indigo"
                            className="border-2 border-indigo-100"
                        />
                        <div className="min-w-0">
                            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#5B54B3]">
                                Student profile
                            </p>
                            <h2 className="mt-1 break-words text-2xl font-semibold tracking-tight text-[#111827] sm:text-[30px] sm:leading-tight">
                                {student.name || "Not provided"}
                            </h2>
                            <p className="mt-1.5 break-words text-sm leading-relaxed text-gray-500">
                                {student.studentId || "Not provided"}
                                {student.className ? ` · Class ${student.className}` : ""}
                                {student.sectionName ? ` · Section ${student.sectionName}` : ""}
                                {student.rollNumber ? ` · Roll ${student.rollNumber}` : ""}
                            </p>
                        </div>
                    </div>

                    <Link
                        href={`/dashboard/students/${student.studentId}/edit`}
                        className="inline-flex w-full shrink-0 items-center justify-center gap-2 rounded-xl bg-[#3730A3] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-800 sm:w-auto"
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
                    <div className="rounded-xl border border-indigo-50 bg-[#F8F7FF] p-4">
                        <p className="flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-gray-500">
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
                    <div className="rounded-xl border border-indigo-50 bg-[#F8F7FF] p-4">
                        <p className="flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-gray-500">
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
                        <p className="mt-3 rounded-xl border border-dashed border-indigo-200 bg-white/70 px-4 py-6 text-center text-sm text-gray-500">
                            No payment records yet. Payments recorded for this student will
                            appear here.
                        </p>
                    ) : (
                        <div className="mt-4 overflow-x-auto rounded-xl border border-indigo-100/70">
                            <table className="w-full min-w-[640px] text-left text-sm">
                                <thead className="bg-[#F8F7FF] text-xs uppercase tracking-wide text-gray-500">
                                    <tr>
                                        <th className="px-4 py-3 font-semibold">Payment Date</th>
                                        <th className="px-4 py-3 font-semibold">Payment ID</th>
                                        <th className="px-4 py-3 text-right font-semibold">Amount</th>
                                        <th className="px-4 py-3 font-semibold">Received By</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-indigo-50">
                                    {paymentHistory.map((entry, index) => (
                                        <tr
                                            key={entry.paymentId || index}
                                            className="transition hover:bg-indigo-50/30"
                                        >
                                            <td className="whitespace-nowrap px-4 py-3 align-middle text-gray-600">
                                                {formatDate(entry.paymentDate)}
                                            </td>
                                            <td className="max-w-[220px] break-all px-4 py-3 align-middle font-mono text-xs text-gray-500">
                                                {entry.paymentId || "Not provided"}
                                            </td>
                                            <td className="whitespace-nowrap px-4 py-3 text-right align-middle font-semibold text-[#1F2937]">
                                                {formatAmount(entry.amount)}
                                            </td>
                                            <td className="max-w-[220px] break-all px-4 py-3 align-middle font-mono text-xs text-gray-500">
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

            <p className="flex flex-wrap items-center gap-2 text-xs text-gray-400">
                <CalendarDays size={14} className="shrink-0" />
                Student record last updated: {formatDate(student.updatedAt)}
            </p>
        </div>
    );
}
