
"use client";

import { useEffect, useState } from "react";
import {
  AlertCircle,
  Banknote,
  CalendarDays,
  Loader2,
  ShieldCheck,
  Wallet,
  Receipt,
  Download,
  Eye,
  CreditCard,
  Phone,
} from "lucide-react";
import { toast } from "sonner";
import {
  Badge,
  StatCard,
  WelcomeSection,
} from "@/components/dashboard/widgets";
import { sortPaymentHistoryNewestFirst } from "@/lib/payment-history";

const API_URL =
  typeof window === "undefined" ? process.env.NEXT_PUBLIC_API_URL : "";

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

const formatAmount = (amount) =>
  `৳${Number(amount ?? 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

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

  const [amount, setAmount] = useState("");
  const [phone, setPhone] = useState("");
  const [paymentLoading, setPaymentLoading] = useState(false);

  // Fetch Student Payments
  const fetchMyPayments = async () => {
    const response = await fetch(`${API_URL}/api/students/my-payments`, {
      credentials: "include",
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(
        result.message || "Failed to fetch payment information."
      );
    }

    setPayments(result.data);
  };

  useEffect(() => {
    let cancelled = false;

    const loadPayments = async () => {
      try {
        const response = await fetch(
          `${API_URL}/api/students/my-payments`,
          { credentials: "include" }
        );

        const result = await response.json();

        if (!response.ok) {
          throw new Error(
            result.message || "Failed to fetch payment information."
          );
        }

        if (!cancelled) {
          setPayments(result.data);
        }
      } catch (error) {
        if (!cancelled) toast.error(error.message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadPayments();

    return () => {
      cancelled = true;
    };
  }, []);

  // Payment Gateway Callback Message
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const paymentResult = params.get("payment");

    if (!paymentResult) return;

    if (paymentResult === "success") {
      toast.success("Payment completed successfully!");
      fetchMyPayments().catch(() => {});
    } else if (paymentResult === "failed") {
      toast.error("Payment failed. Please try again.");
    } else if (paymentResult === "cancelled") {
      toast.warning("Payment was cancelled.");
    } else if (paymentResult === "verification_failed") {
      toast.error("Payment verification failed. Please contact the school.");
    }

    // Remove callback query parameters
    window.history.replaceState(
      {},
      "",
      window.location.pathname
    );
  }, []);

  // Initiate SSLCommerz Payment
  const handleOnlinePayment = async (event) => {
    event.preventDefault();

    const paymentAmount = Number(amount);
    const dueAmount = Number(payments?.dueAmount || 0);

    if (!Number.isFinite(paymentAmount) || paymentAmount < 10) {
      toast.error("Minimum online payment amount is ৳10.");
      return;
    }

    if (paymentAmount > dueAmount) {
      toast.error("Payment amount cannot exceed your current due.");
      return;
    }

    if (!phone.trim() || phone.trim().length < 6) {
      toast.error("Please enter a valid phone number.");
      return;
    }

    try {
      setPaymentLoading(true);

      const response = await fetch(`${API_URL}/api/payments/initiate`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({
          amount: paymentAmount,
          phone: phone.trim(),
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Unable to initiate payment.");
      }

      if (!result.data?.gatewayUrl) {
        throw new Error("Payment gateway URL was not received.");
      }

      toast.success("Redirecting to SSLCommerz...");

      window.location.href = result.data.gatewayUrl;
    } catch (error) {
      toast.error(error.message || "Payment initiation failed.");
      setPaymentLoading(false);
    }
  };

  // Open Receipt PDF
  const handleViewReceipt = (receiptNumber) => {
    if (!receiptNumber) {
      toast.error("Receipt is not available for this payment.");
      return;
    }

    const receiptUrl = `${API_URL}/api/receipts/my/${encodeURIComponent(
      receiptNumber
    )}/pdf`;

    window.open(receiptUrl, "_blank", "noopener,noreferrer");
  };

  // Download Receipt PDF
  const handleDownloadReceipt = async (receiptNumber) => {
    if (!receiptNumber) {
      toast.error("Receipt is not available for this payment.");
      return;
    }

    try {
      const response = await fetch(
        `${API_URL}/api/receipts/my/${encodeURIComponent(
          receiptNumber
        )}/pdf`,
        { credentials: "include" }
      );

      if (!response.ok) {
        const result = await response.json();
        throw new Error(result.message || "Failed to download receipt.");
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);

      const link = document.createElement("a");
      link.href = url;
      link.download = `${receiptNumber}.pdf`;

      document.body.appendChild(link);
      link.click();
      link.remove();

      window.URL.revokeObjectURL(url);

      toast.success("Receipt downloaded successfully.");
    } catch (error) {
      toast.error(error.message || "Failed to download receipt.");
    }
  };

  // Loading State
  if (loading) {
    return (
      <div className="flex min-h-[50vh] flex-col items-center justify-center gap-3 rounded-2xl border border-indigo-100/70 bg-white p-10 text-center shadow-sm">
        <Loader2 className="h-8 w-8 animate-spin text-[#3730A3]" />
        <p className="text-sm text-gray-500">Loading payment information...</p>
      </div>
    );
  }

  // Error State
  if (!payments) {
    return (
      <div className="flex min-h-[50vh] flex-col items-center justify-center rounded-2xl border border-red-200 bg-red-50 p-5 text-center sm:p-6">
        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-red-100 text-red-600">
          <AlertCircle className="h-7 w-7" />
        </div>

        <h2 className="mt-4 text-xl font-semibold text-red-700">
          Payment Information Not Available
        </h2>

        <p className="mt-1.5 text-sm text-red-600">
          Please login with your student account.
        </p>
      </div>
    );
  }

  const paymentHistory = sortPaymentHistoryNewestFirst(
    payments.paymentHistory
  );

  const paymentStatus = payments.paymentStatus || "UNPAID";
  const dueAmount = Number(payments.dueAmount || 0);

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
    <div className="space-y-6">
      <WelcomeSection
        title="Payment History"
        subtitle="Your fee payment summary and payment records."
      >
        <Badge
          className={
            paymentStatusStyles[paymentStatus] ||
            "bg-indigo-50 text-[#3730A3]"
          }
        >
          {paymentStatus}
        </Badge>
      </WelcomeSection>

      {/* Payment Statistics */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {statistics.map((item) => (
          <StatCard key={item.title} {...item} />
        ))}
      </section>

      {/* Online Payment */}
      {dueAmount >= 10 && (
        <section className="rounded-2xl border border-indigo-100/70 bg-white p-5 shadow-sm sm:p-6">
          <div className="mb-6 flex items-start gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-indigo-100 text-[#3730A3]">
              <CreditCard className="h-6 w-6" />
            </div>

            <div className="min-w-0">
              <h2 className="text-lg font-bold tracking-tight text-[#1F2937]">
                Online Payment
              </h2>
              <p className="mt-1 text-sm leading-relaxed text-gray-500">
                Pay your school fees securely through SSLCommerz.
              </p>
            </div>
          </div>

          <div className="mb-6 rounded-xl border border-indigo-50 bg-[#F8F7FF] p-4">
            <p className="text-sm font-medium text-gray-500">
              Outstanding Due Amount
            </p>
            <p className="mt-1 text-2xl font-bold tracking-tight text-[#3730A3]">
              {formatAmount(dueAmount)}
            </p>
          </div>

          <form onSubmit={handleOnlinePayment} className="space-y-5">
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="paymentAmount"
                  className="mb-2 block text-sm font-medium text-gray-700"
                >
                  Payment Amount (BDT)
                </label>

                <input
                  id="paymentAmount"
                  type="number"
                  min="10"
                  max={dueAmount}
                  step="0.01"
                  required
                  value={amount}
                  onChange={(event) => setAmount(event.target.value)}
                  placeholder="Enter amount"
                  className="w-full rounded-xl border border-indigo-100 bg-[#F8F7FF]/60 px-4 py-2.5 text-sm text-gray-800 outline-none transition placeholder:text-gray-400 focus:border-[#3730A3] focus:bg-white focus:ring-2 focus:ring-indigo-100 disabled:cursor-not-allowed disabled:opacity-60"
                />

                <p className="mt-1.5 text-xs text-gray-500">
                  Minimum ৳10. Maximum {formatAmount(dueAmount)}.
                </p>
              </div>

              <div>
                <label
                  htmlFor="paymentPhone"
                  className="mb-2 block text-sm font-medium text-gray-700"
                >
                  Phone Number
                </label>

                <div className="relative">
                  <Phone className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />

                  <input
                    id="paymentPhone"
                    type="tel"
                    required
                    value={phone}
                    onChange={(event) => setPhone(event.target.value)}
                    placeholder="01XXXXXXXXX"
                    className="w-full rounded-xl border border-indigo-100 bg-[#F8F7FF]/60 py-2.5 pl-10 pr-4 text-sm text-gray-800 outline-none transition placeholder:text-gray-400 focus:border-[#3730A3] focus:bg-white focus:ring-2 focus:ring-indigo-100 disabled:cursor-not-allowed disabled:opacity-60"
                  />
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={paymentLoading || dueAmount < 10}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#3730A3] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-800 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
            >
              {paymentLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Connecting to SSLCommerz...
                </>
              ) : (
                <>
                  <CreditCard className="h-4 w-4" />
                  Pay Now
                </>
              )}
            </button>

            <p className="text-xs leading-relaxed text-gray-500">
              You will be redirected to the SSLCommerz secure payment gateway.
            </p>
          </form>
        </section>
      )}

      {/* Payment History */}
      <section className="overflow-hidden rounded-2xl border border-indigo-100/70 bg-white shadow-sm">
        <div className="flex items-center gap-3 border-b border-indigo-50 p-5 sm:p-6">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-100 text-[#3730A3]">
            <Receipt className="h-5 w-5" />
          </div>

          <div className="min-w-0">
            <h2 className="text-lg font-bold tracking-tight text-[#1F2937]">
              Payment Records
            </h2>
            <p className="mt-0.5 text-sm text-gray-500">
              View your previous payments and receipts.
            </p>
          </div>
        </div>

        {paymentHistory.length === 0 ? (
          <div className="p-5 sm:p-6">
            <div className="rounded-xl border border-dashed border-indigo-200 bg-white/70 px-5 py-10 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-400">
                <Receipt className="h-7 w-7" />
              </div>
              <p className="mt-4 font-semibold text-[#1F2937]">
                No payment records found.
              </p>
              <p className="mt-1 text-sm text-gray-500">
                Your payment history will appear here.
              </p>
            </div>
          </div>
        ) : (
          <div className="p-5 sm:p-6">
            <div className="overflow-x-auto rounded-xl border border-indigo-100/70">
              <table className="w-full min-w-[900px] text-left text-sm">
                <thead className="bg-[#F8F7FF] text-xs uppercase tracking-wide text-gray-500">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Payment Date</th>
                    <th className="px-4 py-3 font-semibold">Payment ID</th>
                    <th className="px-4 py-3 font-semibold">Amount</th>
                    <th className="px-4 py-3 font-semibold">Method</th>
                    <th className="px-4 py-3 font-semibold">Receipt Number</th>
                    <th className="px-4 py-3 font-semibold">Received By</th>
                    <th className="px-4 py-3 text-center font-semibold">
                      Actions
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-indigo-50">
                  {paymentHistory.map((payment, index) => (
                    <tr
                      key={payment.paymentId || index}
                      className="transition hover:bg-indigo-50/30"
                    >
                      <td className="whitespace-nowrap px-4 py-3 align-middle text-gray-600">
                        {formatDate(payment.paymentDate)}
                      </td>

                      <td className="px-4 py-3 align-middle">
                        <span className="font-medium text-gray-700">
                          {payment.paymentId || "Not provided"}
                        </span>
                      </td>

                      <td className="whitespace-nowrap px-4 py-3 align-middle font-semibold text-[#1F2937]">
                        {formatAmount(payment.amount)}
                      </td>

                      <td className="px-4 py-3 align-middle text-gray-600">
                        {payment.paymentMethod || "Not provided"}
                      </td>

                      <td className="px-4 py-3 align-middle">
                        {payment.receiptNumber ? (
                          <span className="font-medium text-[#3730A3]">
                            {payment.receiptNumber}
                          </span>
                        ) : (
                          <span className="text-gray-400">
                            Not available
                          </span>
                        )}
                      </td>

                      <td className="px-4 py-3 align-middle text-gray-600">
                        {payment.receivedBy || "Online Payment"}
                      </td>

                      <td className="px-4 py-3 align-middle">
                        {payment.receiptNumber ? (
                          <div className="flex items-center justify-center gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                handleViewReceipt(payment.receiptNumber)
                              }
                              title="View Receipt"
                              aria-label="View Receipt"
                              className="rounded-lg bg-indigo-50 p-2 text-[#3730A3] transition hover:bg-indigo-100"
                            >
                              <Eye className="h-4 w-4" />
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                handleDownloadReceipt(payment.receiptNumber)
                              }
                              title="Download Receipt"
                              aria-label="Download Receipt"
                              className="rounded-lg bg-emerald-50 p-2 text-emerald-700 transition hover:bg-emerald-100"
                            >
                              <Download className="h-4 w-4" />
                            </button>
                          </div>
                        ) : (
                          <span className="block text-center text-xs text-gray-400">
                            No receipt
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>
    </div>
  );
};

export default StudentPaymentsPage;
