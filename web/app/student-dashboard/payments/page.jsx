
"use client";

import { useEffect, useState } from "react";
import {
  Banknote,
  CalendarDays,
  Loader2,
  ShieldCheck,
  User,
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

const API_URL = process.env.NEXT_PUBLIC_API_URL;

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
    <div className="space-y-8">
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
      <section className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {statistics.map((item) => (
          <StatCard key={item.title} {...item} />
        ))}
      </section>

      {/* Online Payment */}
      {dueAmount >= 10 && (
        <section className="rounded-2xl border border-indigo-100 bg-white p-5 shadow-sm sm:p-7">
          <div className="mb-6 flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-100 text-[#3730A3]">
              <CreditCard className="h-6 w-6" />
            </div>

            <div>
              <h2 className="text-lg font-bold text-gray-900">
                Online Payment
              </h2>
              <p className="text-sm text-gray-500">
                Pay your school fees securely through SSLCommerz.
              </p>
            </div>
          </div>

          <div className="mb-6 rounded-xl bg-indigo-50 p-4">
            <p className="text-sm text-indigo-700">
              Outstanding Due Amount
            </p>
            <p className="mt-1 text-2xl font-bold text-[#3730A3]">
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
                  className="w-full rounded-xl border border-gray-200 px-4 py-3 outline-none transition focus:border-[#3730A3] focus:ring-2 focus:ring-indigo-100"
                />

                <p className="mt-1 text-xs text-gray-500">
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
                  <Phone className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />

                  <input
                    id="paymentPhone"
                    type="tel"
                    required
                    value={phone}
                    onChange={(event) => setPhone(event.target.value)}
                    placeholder="01XXXXXXXXX"
                    className="w-full rounded-xl border border-gray-200 py-3 pl-11 pr-4 outline-none transition focus:border-[#3730A3] focus:ring-2 focus:ring-indigo-100"
                  />
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={paymentLoading || dueAmount < 10}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#3730A3] px-5 py-3 font-semibold text-white transition hover:bg-indigo-800 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
            >
              {paymentLoading ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin" />
                  Connecting to SSLCommerz...
                </>
              ) : (
                <>
                  <CreditCard className="h-5 w-5" />
                  Pay Now
                </>
              )}
            </button>

            <p className="text-xs text-gray-500">
              You will be redirected to the SSLCommerz secure payment gateway.
            </p>
          </form>
        </section>
      )}

      {/* Payment History */}
      <section className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
        <div className="flex items-center gap-3 border-b border-gray-100 p-5 sm:p-6">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-100 text-[#3730A3]">
            <Receipt className="h-5 w-5" />
          </div>

          <div>
            <h2 className="text-lg font-bold text-gray-900">
              Payment Records
            </h2>
            <p className="text-sm text-gray-500">
              View your previous payments and receipts.
            </p>
          </div>
        </div>

        {paymentHistory.length === 0 ? (
          <div className="p-10 text-center">
            <Receipt className="mx-auto mb-3 h-10 w-10 text-gray-300" />
            <p className="font-medium text-gray-700">
              No payment records found.
            </p>
            <p className="mt-1 text-sm text-gray-500">
              Your payment history will appear here.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[950px] text-left text-sm">
              <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                <tr>
                  <th className="px-5 py-4 font-semibold">Payment Date</th>
                  <th className="px-5 py-4 font-semibold">Payment ID</th>
                  <th className="px-5 py-4 font-semibold">Amount</th>
                  <th className="px-5 py-4 font-semibold">Method</th>
                  <th className="px-5 py-4 font-semibold">Receipt Number</th>
                  <th className="px-5 py-4 font-semibold">Received By</th>
                  <th className="px-5 py-4 text-center font-semibold">
                    Actions
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-100">
                {paymentHistory.map((payment, index) => (
                  <tr
                    key={payment.paymentId || index}
                    className="transition hover:bg-gray-50"
                  >
                    <td className="whitespace-nowrap px-5 py-4 text-gray-600">
                      {formatDate(payment.paymentDate)}
                    </td>

                    <td className="px-5 py-4">
                      <span className="font-medium text-gray-700">
                        {payment.paymentId || "Not provided"}
                      </span>
                    </td>

                    <td className="whitespace-nowrap px-5 py-4 font-semibold text-gray-900">
                      {formatAmount(payment.amount)}
                    </td>

                    <td className="px-5 py-4 text-gray-600">
                      {payment.paymentMethod || "Not provided"}
                    </td>

                    <td className="px-5 py-4">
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

                    <td className="px-5 py-4 text-gray-600">
                      {payment.receivedBy || "Online Payment"}
                    </td>

                    <td className="px-5 py-4">
                      {payment.receiptNumber ? (
                        <div className="flex items-center justify-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              handleViewReceipt(payment.receiptNumber)
                            }
                            title="View Receipt"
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
        )}
      </section>
    </div>
  );
};

export default StudentPaymentsPage;
