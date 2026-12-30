"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  Banknote,
  CalendarDays,
  ChartColumn,
  CheckCircle2,
  RefreshCw,
  UserCheck,
  Wallet,
} from "lucide-react";
import { Badge, EmptyState, SectionCard } from "@/components/dashboard/widgets";
import {
  buildFinancialSummary,
  formatBDT,
  formatBDTCompact,
  formatPercent,
} from "@/lib/financial-summary";

const API_URL =
  typeof window === "undefined" ? process.env.NEXT_PUBLIC_API_URL : "";

const summaryCardConfig = [
  {
    key: "totalCollected",
    title: "Total Collected Amount",
    description: "Successfully collected student payments.",
    icon: Wallet,
    iconClass: "bg-indigo-50 text-[#3730A3] ring-indigo-100",
    accentClass:
      "bg-gradient-to-r from-[#3730A3] via-[#4F46E5] to-[#A5B4FC]",
  },
  {
    key: "totalDue",
    title: "Total Due Amount",
    description: "Outstanding fees across all students.",
    icon: CalendarDays,
    iconClass: "bg-amber-50 text-amber-600 ring-amber-100",
    accentClass:
      "bg-gradient-to-r from-amber-500 via-amber-400 to-amber-200",
  },
  {
    key: "successfulPayments",
    title: "Total Successful Payments",
    description: "Completed payment transactions.",
    icon: CheckCircle2,
    iconClass: "bg-emerald-50 text-emerald-600 ring-emerald-100",
    accentClass:
      "bg-gradient-to-r from-emerald-600 via-emerald-500 to-emerald-200",
  },
  {
    key: "paidStudents",
    title: "Paid Students",
    description: "Students with at least one successful payment.",
    icon: UserCheck,
    iconClass: "bg-violet-50 text-violet-600 ring-violet-100",
    accentClass:
      "bg-gradient-to-r from-violet-600 via-violet-500 to-violet-200",
  },
];

const SummaryCard = ({
  title,
  value,
  description,
  meta,
  icon: Icon,
  iconClass,
  accentClass,
}) => (
  <article className="group relative overflow-hidden rounded-2xl border border-[#E8E5F6] bg-white p-5 shadow-[0_1px_2px_rgba(17,24,39,0.04),0_22px_45px_-38px_rgba(55,48,163,0.45)] transition duration-200 hover:-translate-y-0.5 hover:border-[#D7D2EF] hover:shadow-[0_2px_4px_rgba(17,24,39,0.04),0_26px_50px_-34px_rgba(55,48,163,0.5)]">
    <span
      aria-hidden="true"
      className={`absolute inset-x-0 top-0 h-1 ${accentClass}`}
    />

    <div className="flex items-start justify-between gap-3">
      <span
        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ring-1 ring-inset ${iconClass}`}
      >
        <Icon size={20} strokeWidth={2} />
      </span>
    </div>

    <p className="mt-4 text-[13px] font-medium text-[#6B7280]">{title}</p>

    <p className="mt-1.5 break-words text-[25px] font-semibold leading-tight tracking-tight text-[#111827] tabular-nums sm:text-[28px]">
      {value}
    </p>

    <p className="mt-2.5 text-xs leading-relaxed text-[#6B7280]">
      {description}
    </p>

    {meta && (
      <p className="mt-3 inline-flex max-w-full items-center rounded-full bg-[#F5F3FF] px-2.5 py-1 text-[11px] font-semibold leading-snug text-[#3730A3]">
        <span className="break-words">{meta}</span>
      </p>
    )}
  </article>
);

const LoadingSkeleton = () => (
  <div
    aria-busy="true"
    aria-live="polite"
    className="space-y-4"
  >
    <span className="sr-only">Loading financial summary...</span>

    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {[0, 1, 2, 3].map((item) => (
        <div
          key={item}
          className="animate-pulse rounded-2xl border border-[#E8E5F6] bg-white p-5 shadow-[0_1px_2px_rgba(17,24,39,0.04),0_22px_45px_-38px_rgba(55,48,163,0.45)]"
        >
          <div className="h-11 w-11 rounded-xl bg-indigo-50" />
          <div className="mt-4 h-3 w-28 rounded bg-gray-100" />
          <div className="mt-2.5 h-7 w-36 max-w-full rounded bg-gray-100" />
          <div className="mt-3 h-3 w-40 max-w-full rounded bg-gray-50" />
          <div className="mt-3 h-5 w-32 max-w-full rounded-full bg-[#F5F3FF]" />
        </div>
      ))}
    </div>

    <div className="animate-pulse rounded-2xl border border-[#E8E5F6] bg-white p-5 shadow-[0_1px_2px_rgba(17,24,39,0.04),0_22px_45px_-38px_rgba(55,48,163,0.4)] sm:p-6">
      <div className="h-4 w-52 max-w-full rounded bg-gray-100" />
      <div className="mt-2 h-3 w-72 max-w-full rounded bg-gray-50" />

      <div className="mt-8 flex h-48 items-end gap-3 sm:gap-5">
        {[35, 55, 42, 68, 50, 84].map((height, index) => (
          <div
            key={index}
            className="flex h-full flex-1 items-end justify-center"
          >
            <div
              className="w-full max-w-12 rounded-t-xl bg-indigo-50"
              style={{ height: `${height}%` }}
            />
          </div>
        ))}
      </div>
    </div>
  </div>
);

export default function FinancialSummary({ refreshKey = 0 }) {
  const [students, setStudents] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retryToken, setRetryToken] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    const loadFinancialData = async () => {
      setLoading(true);
      setError("");

      try {
        const response = await fetch(`${API_URL}/api/students`, {
          method: "GET",
          credentials: "include",
          cache: "no-store",
          signal: controller.signal,
        });

        const result = await response.json().catch(() => null);

        if (!response.ok || !result?.success) {
          throw new Error(
            result?.message || "Failed to load financial summary."
          );
        }

        if (!Array.isArray(result.data)) {
          throw new Error("Unexpected financial data format.");
        }

        if (!active) return;

        setStudents(result.data);
      } catch (err) {
        if (err?.name === "AbortError") return;

        console.error("Financial Summary Error:", err);

        if (!active) return;

        setStudents(null);
        setError(
          err?.message ||
            "Something went wrong while loading financial summary."
        );
      } finally {
        if (active) setLoading(false);
      }
    };

    loadFinancialData();

    return () => {
      active = false;
      controller.abort();
    };
  }, [refreshKey, retryToken]);

  const summary = useMemo(
    () => (students ? buildFinancialSummary(students) : null),
    [students]
  );

  const summaryValues = useMemo(() => {
    if (!summary) return {};

    return {
      totalCollected: {
        value: formatBDT(summary.totalCollected),
        meta:
          summary.totalFee > 0
            ? `${formatPercent(summary.collectionRate)} of total billed fees`
            : "No student fees assigned yet",
      },
      totalDue: {
        value: formatBDT(summary.totalDue),
        meta:
          summary.studentsWithDue > 0
            ? `${summary.studentsWithDue.toLocaleString("en-IN")} student${
                summary.studentsWithDue === 1 ? "" : "s"
              } with an outstanding balance`
            : "All student balances are cleared",
      },
      successfulPayments: {
        value: summary.successfulPayments.toLocaleString("en-IN"),
        meta: "Pending, failed & cancelled excluded",
      },
      paidStudents: {
        value: summary.paidStudents.toLocaleString("en-IN"),
        meta:
          summary.totalStudents > 0
            ? `${formatPercent(summary.paidStudentRate)} of ${summary.totalStudents.toLocaleString(
                "en-IN"
              )} registered students`
            : "No students registered yet",
      },
    };
  }, [summary]);

  return (
    <section
      aria-labelledby="financial-summary-heading"
      className="space-y-4"
    >
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#5B54B3]">
            Finance
          </p>

          <h2
            id="financial-summary-heading"
            className="mt-1 text-lg font-semibold tracking-tight text-[#111827]"
          >
            Financial Summary
          </h2>

          <p className="mt-1 text-sm leading-relaxed text-[#6B7280]">
            Real-time fee collection and outstanding balances across all
            students.
          </p>
        </div>

        <Badge className="bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-100">
          <span
            className="mr-1.5 h-1.5 w-1.5 rounded-full bg-emerald-500"
            aria-hidden="true"
          />
          Live payment data
        </Badge>
      </div>

      {loading ? (
        <LoadingSkeleton />
      ) : error ? (
        <div
          role="alert"
          className="flex flex-col gap-4 rounded-2xl border border-red-200 bg-red-50 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6"
        >
          <div className="flex items-start gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-red-600">
              <AlertCircle size={18} />
            </span>

            <div>
              <p className="text-sm font-semibold text-red-800">
                Unable to load financial summary
              </p>
              <p className="mt-0.5 break-words text-sm text-red-700">
                {error}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setRetryToken((token) => token + 1)}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-red-200 bg-white px-4 py-2 text-sm font-semibold text-red-700 transition hover:bg-red-100"
          >
            <RefreshCw size={15} />
            Try Again
          </button>
        </div>
      ) : summary ? (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {summaryCardConfig.map((card) => (
              <SummaryCard
                key={card.key}
                title={card.title}
                description={card.description}
                icon={card.icon}
                iconClass={card.iconClass}
                accentClass={card.accentClass}
                value={summaryValues[card.key]?.value ?? "0"}
                meta={summaryValues[card.key]?.meta}
              />
            ))}
          </div>

          <SectionCard
            title="Monthly Collection Overview"
            subtitle="Successful fee collections grouped by payment month."
            eyebrow="Cash flow"
            actionLabel="Payment Collection"
            actionHref="/dashboard/payments"
          >
            {!summary.hasPaymentEvents || !summary.hasMonthlyData ? (
              <EmptyState
                icon={ChartColumn}
                title={
                  summary.hasPaymentEvents
                    ? "Monthly collection data unavailable"
                    : "No successful payments yet"
                }
                description={
                  summary.hasPaymentEvents
                    ? "Payment records are missing usable payment dates. Monthly collections will appear here once dated payments are recorded."
                    : "Record a student payment to start tracking monthly collection trends here."
                }
                action={
                  !summary.hasPaymentEvents ? (
                    <Link
                      href="/dashboard/payments"
                      className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#3730A3] px-4 py-2.5 text-sm font-semibold text-white shadow-[0_10px_24px_-14px_rgba(55,48,163,0.65)] transition hover:bg-[#2E2A8B]"
                    >
                      <Banknote size={16} />
                      Record a Payment
                    </Link>
                  ) : null
                }
              />
            ) : (
              <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_230px]">
                <div className="min-w-0">
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                    <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#6B7280]">
                      <ChartColumn
                        size={14}
                        className="text-[#3730A3]"
                      />
                      {summary.periodLabel}
                    </p>

                    <span className="text-xs font-medium text-[#6B7280]">
                      Total{" "}
                      <span className="font-semibold text-[#111827] tabular-nums">
                        {formatBDT(summary.windowTotal)}
                      </span>
                    </span>
                  </div>

                  <div className="relative">
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 top-6 flex h-[190px] flex-col justify-between"
                    >
                      <span className="border-t border-dashed border-[#EFECF9]" />
                      <span className="border-t border-dashed border-[#EFECF9]" />
                      <span className="border-t border-dashed border-[#EFECF9]" />
                      <span className="border-t border-[#E8E5F6]" />
                    </div>

                    <div
                      role="img"
                      aria-label={`Monthly collection chart for ${summary.periodLabel}. ${summary.monthlyData
                        .map(
                          (month) =>
                            `${month.monthName} ${month.year}: ${formatBDT(
                              month.amount
                            )}`
                        )
                        .join(", ")}.`}
                      className="relative flex items-end gap-2 sm:gap-4"
                    >
                      {summary.monthlyData.map((month) => {
                        const heightPercent =
                          summary.maxMonthAmount > 0
                            ? (month.amount / summary.maxMonthAmount) * 100
                            : 0;
                        const barHeight =
                          month.amount > 0
                            ? Math.max(6, heightPercent)
                            : 0;
                        const isCurrent =
                          month.key === summary.currentMonthKey;

                        return (
                          <div
                            key={month.key}
                            className="flex min-w-0 flex-1 flex-col items-center gap-2"
                          >
                            <span
                              className={`flex h-4 items-center text-[10px] font-semibold tabular-nums sm:text-[11px] ${
                                month.amount > 0
                                  ? "text-[#3730A3]"
                                  : "text-gray-300"
                              }`}
                              title={formatBDT(month.amount)}
                            >
                              <span className="truncate">
                                {formatBDTCompact(month.amount)}
                              </span>
                            </span>

                            <div className="flex h-[190px] w-full items-end justify-center px-0.5 sm:px-1.5">
                              <div
                                title={`${month.monthName} ${month.year}: ${formatBDT(
                                  month.amount
                                )} (${month.count} payment${
                                  month.count === 1 ? "" : "s"
                                })`}
                                style={{
                                  height:
                                    month.amount > 0
                                      ? `${barHeight}%`
                                      : "2px",
                                }}
                                className={`w-full max-w-12 transition-all duration-500 ${
                                  month.amount > 0
                                    ? `rounded-t-xl ${
                                        isCurrent
                                          ? "bg-gradient-to-t from-[#3730A3] via-[#4F46E5] to-[#818CF8] shadow-[0_10px_24px_-14px_rgba(55,48,163,0.7)]"
                                          : "bg-gradient-to-t from-[#6366F1] via-[#818CF8] to-[#C7D2FE] hover:from-[#3730A3] hover:to-[#818CF8]"
                                      }`
                                    : "rounded-full bg-[#ECE9F8]"
                                }`}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    <div className="mt-2 flex gap-2 sm:gap-4">
                      {summary.monthlyData.map((month) => (
                        <div
                          key={month.key}
                          className="min-w-0 flex-1 text-center"
                        >
                          <p
                            className={`truncate text-[11px] font-semibold sm:text-xs ${
                              month.key === summary.currentMonthKey
                                ? "text-[#3730A3]"
                                : "text-[#6B7280]"
                            }`}
                          >
                            {month.monthLabel}
                          </p>
                          <p className="mt-0.5 text-[10px] text-gray-400">
                            {month.year}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-3 xl:grid-cols-1">
                  <div className="rounded-xl border border-[#EFECF9] bg-[#FBFAFF] px-4 py-3.5">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#6B7280]">
                      This month
                    </p>
                    <p className="mt-1 break-words text-lg font-semibold tracking-tight text-[#111827] tabular-nums">
                      {formatBDT(summary.currentMonthAmount)}
                    </p>
                    <p className="mt-1 text-[11px] text-[#6B7280]">
                      {summary.currentMonthLabel}
                    </p>
                  </div>

                  <div className="rounded-xl border border-[#EFECF9] bg-[#FBFAFF] px-4 py-3.5">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#6B7280]">
                      Best month
                    </p>
                    <p className="mt-1 break-words text-lg font-semibold tracking-tight text-[#111827] tabular-nums">
                      {formatBDT(summary.bestMonth?.amount ?? 0)}
                    </p>
                    <p className="mt-1 text-[11px] text-[#6B7280]">
                      {summary.bestMonth
                        ? `${summary.bestMonth.monthName} ${summary.bestMonth.year}`
                        : "No collections yet"}
                    </p>
                  </div>

                  <div className="rounded-xl border border-indigo-100 bg-indigo-50/70 px-4 py-3.5">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#5B54B3]">
                      6-month total
                    </p>
                    <p className="mt-1 break-words text-lg font-semibold tracking-tight text-[#111827] tabular-nums">
                      {formatBDT(summary.windowTotal)}
                    </p>
                    <p className="mt-1 text-[11px] text-[#6B7280]">
                      {summary.periodLabel}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </SectionCard>
        </>
      ) : (
        <EmptyState
          icon={Wallet}
          title="No financial data available"
          description="Student payment data will appear here once students and payments are recorded."
        />
      )}
    </section>
  );
}
