"use client";

import { useEffect, useState } from "react";
import {
  Banknote,
  CalendarDays,
  ClipboardList,
  Loader2,
  ShieldCheck,
  User,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";
import {
  Badge,
  SectionCard,
  StatCard,
  WelcomeSection,
} from "@/components/dashboard/widgets";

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

// Format Amount As BDT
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

const paymentStatusDescriptions = {
  PAID: "Payment completed",
  PARTIAL: "Partial payment received",
  UNPAID: "No payment received yet",
};

const StudentPaymentsPage = () => {
  const [payments, setPayments] = useState(null);
  const [loading, setLoading] = useState(true);

  // Fetch logged-in student's payment summary and history
  useEffect(() => {
    let cancelled = false;

    const fetchMyPayments = async () => {
      try {
        const response = await fetch(`${API_URL}/api/students/my-payments`, {
          credentials: "include",
        });

        const result = await response.json();

        if (!response.ok) {
          throw new Error(result.message || "Failed to fetch payment information.");
        }

        if (!cancelled) setPayments(result.data);
      } catch (error) {
        if (!cancelled) toast.error(error.message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchMyPayments();

    return () => {
      cancelled = true;
    };
  }, []);

  // Loading State
  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-[#3730A3]" />
      </div>
    );
  }

  // Error State
  if (!payments) {
    return (
      <div className="flex min-h-[50vh] flex-col items-center justify-center gap-3 text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-indigo-50 text-[#3730A3]">
          <User className="h-7 w-7" />
        </div>
        <h2 className="text-xl font-semibold text-gray-800">
          Payment Information Not Available
        </h2>
        <p className="text-sm text-gray-500">
          Please login with your student account.
        </p>
      </div>
    );
  }

  const paymentHistory = Array.isArray(payments.paymentHistory)
    ? payments.paymentHistory
    : [];
  const paymentStatus = payments.paymentStatus || "UNPAID";

  const statistics = [
    {
      title: "Total Fee",
      value: formatAmount(payments.totalFee),
      sub: "Total payable fee",
      icon: Banknote,
      color: "bg-indigo-100 text-[#3730A3]",
    },
    {
      title: "Total Paid",
      value: formatAmount(payments.paidAmount),
      sub: "Amount received so far",
      icon: Wallet,
      color: "bg-emerald-100 text-emerald-600",
    },
    {
      title: "Due Amount",
      value: formatAmount(payments.dueAmount),
      sub: "Remaining amount to pay",
      icon: CalendarDays,
      color: "bg-amber-100 text-amber-600",
    },
    {
      title: "Payment Status",
      value: paymentStatus,
      sub: paymentStatusDescriptions[paymentStatus] || "Payment status",
      icon: ShieldCheck,
      color: "bg-sky-100 text-sky-600",
    },
  ];

  return (
    <div className="space-y-8">
      <WelcomeSection
        title="Payment History"
        subtitle="Your fee payment summary and payment records."
      >
        <Badge className={paymentStatusStyles[paymentStatus] || "bg-indigo-50 text-[#3730A3]"}>
          {paymentStatus}
        </Badge>
      </WelcomeSection>

      <section className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {statistics.map((item) => (
          <StatCard key={item.title} {...item} />
        ))}
      </section>

      <SectionCard
        title="Payment History"
        subtitle="Payments received for your account."
      >
        {paymentHistory.length === 0 ? (
          <div className="flex flex-col items-center px-4 py-6 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
              <ClipboardList size={22} />
            </div>
            <h4 className="mt-4 text-sm font-semibold text-gray-800">
              No payment records yet
            </h4>
            <p className="mt-1 max-w-xs text-sm text-gray-500">
              Your payment records will appear here once a payment is received.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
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
                {paymentHistory.map((payment, index) => (
                  <tr
                    key={payment.paymentId || index}
                    className="border-b border-indigo-50 last:border-b-0"
                  >
                    <td className="whitespace-nowrap py-4 pr-4 text-sm text-gray-600">
                      {formatDate(payment.paymentDate)}
                    </td>
                    <td className="max-w-[220px] break-all pr-4 font-mono text-xs text-gray-500">
                      {payment.paymentId || "Not provided"}
                    </td>
                    <td className="whitespace-nowrap py-4 pr-0 text-right text-sm font-semibold text-[#1F2937] sm:pr-4">
                      {formatAmount(payment.amount)}
                    </td>
                    <td className="max-w-[220px] break-all py-4 pl-4 font-mono text-xs text-gray-500">
                      {payment.receivedBy || "Not provided"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </SectionCard>
    </div>
  );
};

export default StudentPaymentsPage;
