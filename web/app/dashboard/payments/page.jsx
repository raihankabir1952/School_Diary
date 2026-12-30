"use client";

import { useState } from "react";
import {
    AlertTriangle,
    Banknote,
    CalendarDays,
    CircleCheck,
    ClipboardList,
    Hash,
    Loader2,
    Search,
    ShieldCheck,
    User,
    Wallet,
} from "lucide-react";
import { toast } from "sonner";
import { Badge, SectionCard, StatCard } from "@/components/dashboard/widgets";
import { sortPaymentHistoryNewestFirst } from "@/lib/payment-history";

const API_URL =
  typeof window === "undefined" ? process.env.NEXT_PUBLIC_API_URL : "";
  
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

export default function AdminPaymentCollectionPage() {
    const [searchTerm, setSearchTerm] = useState("");
    const [searchResults, setSearchResults] = useState(null);
    const [isSearching, setIsSearching] = useState(false);

    const [selectedStudent, setSelectedStudent] = useState(null);
    const [isLoadingStudent, setIsLoadingStudent] = useState(false);

    const [amount, setAmount] = useState("");
    const [paymentDate, setPaymentDate] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [successInfo, setSuccessInfo] = useState(null);

    // Selected student payment summary (normalized for older records)
    const payment = selectedStudent?.payment || {};
    const totalFee = Number(payment.totalFee ?? 0);
    const previouslyPaid = Number(payment.paidAmount ?? 0);
    const dueAmount = Number(payment.dueAmount ?? 0);
    const paymentStatus = payment.paymentStatus || "UNPAID";
    const paymentHistory = sortPaymentHistoryNewestFirst(
        selectedStudent?.paymentHistory
    );
    const recentHistory = paymentHistory.slice(0, 5);

    // Live payment preview — mirrors the backend calculation.
    // The backend never trusts these values; it recalculates them.
    const parsedAmount = amount.trim() === "" ? NaN : Number(amount);
    const roundedAmount = Number.isFinite(parsedAmount)
        ? Math.round(parsedAmount * 100) / 100
        : NaN;
    const exceedsDue =
        Number.isFinite(roundedAmount) && roundedAmount > dueAmount;
    const isAmountInvalid =
        Number.isFinite(roundedAmount) && roundedAmount <= 0;

    const newTotalPaid = Number.isFinite(roundedAmount)
        ? Math.round((previouslyPaid + roundedAmount) * 100) / 100
        : NaN;
    const newDuePreview = Number.isFinite(roundedAmount)
        ? Math.round((dueAmount - roundedAmount) * 100) / 100
        : NaN;

    let newStatusPreview = "";
    if (Number.isFinite(roundedAmount) && roundedAmount > 0 && !exceedsDue) {
        if (totalFee === 0 || newTotalPaid === 0) newStatusPreview = "UNPAID";
        else if (newTotalPaid < totalFee) newStatusPreview = "PARTIAL";
        else if (newTotalPaid === totalFee) newStatusPreview = "PAID";
    }

    const amountError = !selectedStudent
        ? ""
        : isAmountInvalid
          ? "Payment amount must be greater than 0."
          : exceedsDue
            ? `Payment amount cannot exceed due amount (${formatAmount(dueAmount)}).`
            : "";

    const isFormInvalid =
        !selectedStudent ||
        !Number.isFinite(roundedAmount) ||
        roundedAmount <= 0 ||
        exceedsDue ||
        !paymentDate;

    // Fetch full student details (fresh summary + history)
    const fetchStudentDetails = async (studentId) => {
        const response = await fetch(`${API_URL}/api/students/${studentId}`, {
            credentials: "include",
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || "Failed to fetch student details.");
        }

        return result.data;
    };

    // Search Students By Name Or Student ID
    const handleSearch = async (e) => {
        e.preventDefault();

        if (!searchTerm.trim()) {
            return toast.error("Enter a student name or student ID to search.");
        }

        try {
            setIsSearching(true);

            const response = await fetch(
                `${API_URL}/api/students?search=${encodeURIComponent(searchTerm.trim())}`,
                { credentials: "include" }
            );

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.message || "Failed to search students.");
            }

            setSearchResults(result.data || []);
        } catch (error) {
            setSearchResults([]);
            toast.error(error.message);
        } finally {
            setIsSearching(false);
        }
    };

    // Select A Student From Search Results
    const handleSelectStudent = async (student) => {
        try {
            setIsLoadingStudent(true);
            setSuccessInfo(null);
            setAmount("");
            setPaymentDate("");

            const details = await fetchStudentDetails(student.studentId);
            setSelectedStudent(details);
        } catch (error) {
            toast.error(error.message);
        } finally {
            setIsLoadingStudent(false);
        }
    };

    // Record Payment
    const handleSubmit = async (e) => {
        e.preventDefault();

        if (isFormInvalid) {
            return toast.error(amountError || "Please enter a valid amount and payment date.");
        }

        try {
            setIsSubmitting(true);

            const response = await fetch(
                `${API_URL}/api/students/${selectedStudent.studentId}/payments`,
                {
                    method: "POST",
                    credentials: "include",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    // Only amount and paymentDate are sent. receivedBy and
                    // all totals/status are calculated on the backend.
                    body: JSON.stringify({
                        amount: roundedAmount,
                        paymentDate,
                    }),
                }
            );

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.message || "Failed to record payment.");
            }

            setSuccessInfo({
                paymentEntry: result.data.paymentEntry,
                dueAmount: result.data.dueAmount,
                paymentStatus: result.data.paymentStatus,
            });

            setAmount("");
            setPaymentDate("");
            toast.success("Payment recorded successfully.");

            // Refresh the student's summary and history
            try {
                const details = await fetchStudentDetails(selectedStudent.studentId);
                setSelectedStudent(details);
            } catch (error) {
                toast.error(error.message);
            }
        } catch (error) {
            toast.error(error.message);
        } finally {
            setIsSubmitting(false);
        }
    };

    const summaryCards = [
        {
            title: "Total Fee",
            value: formatAmount(totalFee),
            sub: "Total payable fee",
            icon: Banknote,
            color: "bg-indigo-100 text-[#3730A3]",
        },
        {
            title: "Previously Paid",
            value: formatAmount(previouslyPaid),
            sub: "Amount received so far",
            icon: Wallet,
            color: "bg-emerald-100 text-emerald-600",
        },
        {
            title: "Due Amount",
            value: formatAmount(dueAmount),
            sub: "Remaining amount to pay",
            icon: CalendarDays,
            color: "bg-amber-100 text-amber-600",
        },
    ];

    const classSectionRoll = [
        selectedStudent?.className ? `Class ${selectedStudent.className}` : "",
        selectedStudent?.sectionName ? `Section ${selectedStudent.sectionName}` : "",
        selectedStudent?.rollNumber ? `Roll ${selectedStudent.rollNumber}` : "",
    ]
        .filter(Boolean)
        .join(" · ");

    return (
        <div className="space-y-6">
            {/* Page Header */}
            <div>
                <h2 className="text-2xl font-bold text-gray-900 sm:text-3xl">
                    Payment Collection
                </h2>
                <p className="mt-2 text-sm text-gray-500 sm:text-base">
                    Search a student and record a manual payment received from them.
                </p>
            </div>

            {/* Student Search */}
            <SectionCard
                title="Search Student"
                subtitle="Search by student name or student ID."
            >
                <form onSubmit={handleSearch} className="flex flex-col gap-3 sm:flex-row">
                    <div className="relative flex-1">
                        <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                        <input
                            type="text"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            placeholder="Enter student name or student ID"
                            className={`${inputClassName} pl-11`}
                        />
                    </div>
                    <button
                        type="submit"
                        disabled={isSearching}
                        className="flex items-center justify-center gap-2 rounded-lg bg-[#3730A3] px-5 py-2.5 text-sm font-medium text-white transition hover:bg-indigo-800 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                        {isSearching ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                            <Search className="h-4 w-4" />
                        )}
                        {isSearching ? "Searching..." : "Search"}
                    </button>
                </form>

                {isSearching ? (
                    <div className="flex items-center justify-center gap-2 py-8 text-sm text-gray-500">
                        <Loader2 className="h-5 w-5 animate-spin text-[#3730A3]" />
                        Searching students...
                    </div>
                ) : searchResults !== null && searchResults.length === 0 ? (
                    <p className="py-8 text-center text-sm text-gray-500">
                        No students found for &quot;{searchTerm.trim()}&quot;.
                    </p>
                ) : searchResults !== null ? (
                    <div className="mt-5 space-y-3">
                        {searchResults.map((student) => (
                            <button
                                key={student.studentId}
                                type="button"
                                onClick={() => handleSelectStudent(student)}
                                disabled={isLoadingStudent}
                                className={`flex w-full flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left transition disabled:cursor-not-allowed disabled:opacity-60 ${
                                    selectedStudent?.studentId === student.studentId
                                        ? "border-[#3730A3] bg-indigo-50"
                                        : "border-indigo-50 bg-[#F8F7FF] hover:border-indigo-200"
                                }`}
                            >
                                <span className="min-w-0">
                                    <span className="block truncate text-sm font-semibold text-gray-800">
                                        {student.name}
                                    </span>
                                    <span className="mt-0.5 block text-xs text-gray-500">
                                        {student.studentId}
                                        {student.className ? ` · Class ${student.className}` : ""}
                                        {student.sectionName ? ` · Section ${student.sectionName}` : ""}
                                        {student.rollNumber ? ` · Roll ${student.rollNumber}` : ""}
                                    </span>
                                </span>
                                <span className="shrink-0 text-sm font-semibold text-[#1F2937]">
                                    Due: {formatAmount(student.payment?.dueAmount ?? 0)}
                                </span>
                            </button>
                        ))}
                    </div>
                ) : null}
            </SectionCard>

            {/* Selected Student */}
            {isLoadingStudent ? (
                <div className="flex items-center justify-center gap-2 rounded-2xl border border-indigo-50 bg-white py-10 text-sm text-gray-500 shadow-sm">
                    <Loader2 className="h-5 w-5 animate-spin text-[#3730A3]" />
                    Loading student details...
                </div>
            ) : selectedStudent ? (
                <div className="space-y-6">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                        <div>
                            <h3 className="text-xl font-bold text-gray-900">
                                {selectedStudent.name}
                            </h3>
                            <p className="mt-1 text-sm text-gray-500">
                                {selectedStudent.studentId}
                                {classSectionRoll ? ` · ${classSectionRoll}` : ""}
                            </p>
                        </div>
                        <Badge
                            className={
                                paymentStatusStyles[paymentStatus] ||
                                "bg-indigo-50 text-[#3730A3]"
                            }
                        >
                            {paymentStatus}
                        </Badge>
                    </div>

                    <section className="grid grid-cols-1 gap-5 sm:grid-cols-3">
                        {summaryCards.map((item) => (
                            <StatCard key={item.title} {...item} />
                        ))}
                    </section>

                    {/* Recent Payment History */}
                    <SectionCard
                        title="Recent Payments"
                        subtitle="Latest payments recorded for this student."
                    >
                        {recentHistory.length === 0 ? (
                            <div className="flex flex-col items-center px-4 py-4 text-center">
                                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
                                    <ClipboardList size={22} />
                                </div>
                                <h4 className="mt-4 text-sm font-semibold text-gray-800">
                                    No payment records yet
                                </h4>
                                <p className="mt-1 max-w-xs text-sm text-gray-500">
                                    Payments recorded for this student will appear here.
                                </p>
                            </div>
                        ) : (
                            <div className="space-y-3">
                                {recentHistory.map((entry, index) => (
                                    <div
                                        key={entry.paymentId || index}
                                        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-indigo-50 bg-[#F8F7FF] px-4 py-3"
                                    >
                                        <div className="min-w-0">
                                            <p className="text-sm font-semibold text-gray-800">
                                                {formatAmount(entry.amount)}
                                            </p>
                                            <p className="mt-0.5 text-xs text-gray-500">
                                                {formatDate(entry.paymentDate)}
                                            </p>
                                        </div>
                                        <p className="max-w-[240px] break-all font-mono text-xs text-gray-400">
                                            {entry.paymentId || "Not provided"}
                                        </p>
                                    </div>
                                ))}
                            </div>
                        )}
                    </SectionCard>
                </div>
            ) : (
                <SectionCard
                    title="Selected Student"
                    subtitle="Search and select a student to view their payment summary."
                >
                    <div className="flex flex-col items-center px-4 py-4 text-center">
                        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-indigo-100 text-[#3730A3]">
                            <User size={22} />
                        </div>
                        <h4 className="mt-4 text-sm font-semibold text-gray-800">
                            No student selected
                        </h4>
                        <p className="mt-1 max-w-xs text-sm text-gray-500">
                            Use the search above to find a student and collect their payment.
                        </p>
                    </div>
                </SectionCard>
            )}

            {/* Payment Success Confirmation */}
            {successInfo && (
                <div className="rounded-2xl border border-emerald-100 bg-emerald-50 p-6 shadow-sm">
                    <h3 className="flex items-center gap-2 text-lg font-bold text-emerald-800">
                        <CircleCheck className="h-5 w-5" />
                        Payment Recorded Successfully
                    </h3>
                    <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
                        <div>
                            <p className="text-xs font-medium text-emerald-600">Payment ID</p>
                            <p className="mt-1 break-all font-mono text-xs font-semibold text-emerald-900">
                                {successInfo.paymentEntry?.paymentId || "Not provided"}
                            </p>
                        </div>
                        <div>
                            <p className="text-xs font-medium text-emerald-600">Amount</p>
                            <p className="mt-1 text-sm font-semibold text-emerald-900">
                                {formatAmount(successInfo.paymentEntry?.amount)}
                            </p>
                        </div>
                        <div>
                            <p className="text-xs font-medium text-emerald-600">Payment Date</p>
                            <p className="mt-1 text-sm font-semibold text-emerald-900">
                                {formatDate(successInfo.paymentEntry?.paymentDate)}
                            </p>
                        </div>
                        <div>
                            <p className="text-xs font-medium text-emerald-600">Remaining Due</p>
                            <p className="mt-1 text-sm font-semibold text-emerald-900">
                                {formatAmount(successInfo.dueAmount)}
                            </p>
                        </div>
                        <div>
                            <p className="text-xs font-medium text-emerald-600">Payment Status</p>
                            <p className="mt-1">
                                <Badge
                                    className={
                                        paymentStatusStyles[successInfo.paymentStatus] ||
                                        "bg-indigo-50 text-[#3730A3]"
                                    }
                                >
                                    {successInfo.paymentStatus}
                                </Badge>
                            </p>
                        </div>
                    </div>
                </div>
            )}

            {/* Payment Collection Form */}
            <form onSubmit={handleSubmit}>
                <SectionCard
                    title="Collect Payment"
                    subtitle="Enter the amount received from the selected student."
                >
                    <div className="grid gap-5 sm:grid-cols-2">
                        <FormField icon={Banknote} label="Payment Amount" required>
                            <input
                                type="number"
                                value={amount}
                                onChange={(e) => setAmount(e.target.value)}
                                placeholder="Enter payment amount"
                                min="0"
                                step="0.01"
                                inputMode="decimal"
                                disabled={!selectedStudent || isSubmitting}
                                className={`${inputClassName} disabled:cursor-not-allowed disabled:bg-gray-50 disabled:opacity-60`}
                            />
                        </FormField>

                        <FormField icon={CalendarDays} label="Payment Date" required>
                            <input
                                type="date"
                                value={paymentDate}
                                onChange={(e) => setPaymentDate(e.target.value)}
                                required
                                disabled={!selectedStudent || isSubmitting}
                                className={`${inputClassName} disabled:cursor-not-allowed disabled:bg-gray-50 disabled:opacity-60`}
                            />
                        </FormField>

                        <FormField icon={Wallet} label="New Total Paid">
                            <input
                                type="text"
                                value={
                                    Number.isFinite(newTotalPaid)
                                        ? formatAmount(newTotalPaid)
                                        : ""
                                }
                                placeholder="Calculated automatically"
                                readOnly
                                aria-readonly="true"
                                className={`${inputClassName} bg-gray-50 text-gray-600`}
                            />
                        </FormField>

                        <FormField icon={Hash} label="Remaining Due">
                            <input
                                type="text"
                                value={
                                    Number.isFinite(newDuePreview) && !exceedsDue
                                        ? formatAmount(newDuePreview)
                                        : ""
                                }
                                placeholder="Calculated automatically"
                                readOnly
                                aria-readonly="true"
                                className={`${inputClassName} bg-gray-50 text-gray-600`}
                            />
                        </FormField>

                        <FormField icon={ShieldCheck} label="New Payment Status">
                            <div className="flex h-[46px] items-center rounded-lg border border-gray-200 bg-gray-50 px-4">
                                {newStatusPreview ? (
                                    <Badge className={paymentStatusStyles[newStatusPreview]}>
                                        {newStatusPreview}
                                    </Badge>
                                ) : (
                                    <span className="text-sm text-gray-400">
                                        Enter a valid amount to preview
                                    </span>
                                )}
                            </div>
                        </FormField>

                        {amountError && (
                            <div className="flex items-center gap-2 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-600 sm:col-span-2">
                                <AlertTriangle className="h-4 w-4 shrink-0" />
                                {amountError}
                            </div>
                        )}
                    </div>

                    <div className="mt-6 flex justify-end">
                        <button
                            type="submit"
                            disabled={isFormInvalid || isSubmitting}
                            className="flex items-center justify-center gap-2 rounded-lg bg-[#3730A3] px-5 py-2.5 text-sm font-medium text-white transition hover:bg-indigo-800 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                            {isSubmitting ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                                <Banknote className="h-4 w-4" />
                            )}
                            {isSubmitting ? "Recording Payment..." : "Record Payment"}
                        </button>
                    </div>

                    {!selectedStudent && (
                        <p className="mt-3 text-right text-xs text-gray-400">
                            Select a student before recording a payment.
                        </p>
                    )}
                </SectionCard>
            </form>
        </div>
    );
}
