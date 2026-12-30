// Financial Summary calculations for the Admin Dashboard Overview.
//
// Data source: GET /api/students (legacy full-list response) which exposes the
// canonical embedded payment summary and paymentHistory ledger maintained by
// the existing payment workflows. Pending, failed and cancelled entries are
// excluded and repeated transactions are counted only once.

const EXCLUDED_PAYMENT_STATUSES = new Set([
  "PENDING",
  "FAILED",
  "CANCELLED",
  "CANCELED",
]);

const MONTHS_IN_CHART = 6;

const BDT_SYMBOL = "\u09F3";

const round2 = (value) => {
  const number = Number(value);

  if (!Number.isFinite(number)) return 0;

  return Math.round((number + Number.EPSILON) * 100) / 100;
};

const toPositiveAmount = (value) => {
  const number = Number(value);

  if (!Number.isFinite(number) || number <= 0) return 0;

  return round2(number);
};

const toNonNegativeAmount = (value) => {
  const number = Number(value);

  if (!Number.isFinite(number) || number < 0) return 0;

  return round2(number);
};

const toDate = (value) => {
  if (!value) return null;

  const date = new Date(value);

  return Number.isNaN(date.getTime()) ? null : date;
};

const normalizeEntryStatus = (entry) =>
  String(
    entry?.status ||
      entry?.paymentStatus ||
      entry?.receiptSnapshot?.payment?.paymentStatus ||
      ""
  )
    .trim()
    .toUpperCase();

const isExcludedEntry = (entry) =>
  EXCLUDED_PAYMENT_STATUSES.has(normalizeEntryStatus(entry));

const getEntryKey = (entry) => {
  const candidate =
    entry?.transactionId ||
    entry?.paymentId ||
    entry?.receiptSnapshot?.payment?.transactionId ||
    entry?.receiptNumber;

  return candidate ? String(candidate).trim() : "";
};

const toMonthKey = (date) =>
  `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(
    2,
    "0"
  )}`;

const getMonthLabel = (date, options) =>
  date.toLocaleString("en-US", {
    timeZone: "UTC",
    ...options,
  });

const buildMonthWindow = (endDate, monthMap) => {
  const months = [];
  const endYear = endDate.getUTCFullYear();
  const endMonth = endDate.getUTCMonth();

  for (let offset = MONTHS_IN_CHART - 1; offset >= 0; offset -= 1) {
    const date = new Date(Date.UTC(endYear, endMonth - offset, 1));
    const key = toMonthKey(date);
    const storedMonth = monthMap.get(key);

    months.push({
      key,
      year: date.getUTCFullYear(),
      monthIndex: date.getUTCMonth(),
      monthLabel: getMonthLabel(date, { month: "short" }),
      monthName: getMonthLabel(date, { month: "long" }),
      amount: storedMonth?.amount ?? 0,
      count: storedMonth?.count ?? 0,
    });
  }

  return months;
};

export const buildFinancialSummary = (students = [], now = new Date()) => {
  const studentList = Array.isArray(students) ? students : [];
  const nowDate =
    now instanceof Date && !Number.isNaN(now.getTime()) ? now : new Date();

  const globalSeenKeys = new Set();
  const events = [];
  const monthMap = new Map();

  let totalFee = 0;
  let totalCollected = 0;
  let totalDue = 0;
  let paidStudents = 0;
  let studentsWithDue = 0;

  studentList.forEach((student, studentIndex) => {
    const payment =
      student?.payment && typeof student.payment === "object"
        ? student.payment
        : {};

    const fee = toNonNegativeAmount(payment.totalFee);
    const paid = toNonNegativeAmount(payment.paidAmount);
    const hasStoredDue =
      payment.dueAmount !== undefined &&
      payment.dueAmount !== null &&
      Number.isFinite(Number(payment.dueAmount));
    const due = hasStoredDue
      ? toNonNegativeAmount(payment.dueAmount)
      : toNonNegativeAmount(fee - paid);

    totalFee = round2(totalFee + fee);
    totalCollected = round2(totalCollected + paid);
    totalDue = round2(totalDue + due);

    if (due > 0) studentsWithDue += 1;

    const studentKey = String(
      student?._id ||
        student?.studentId ||
        student?.userId ||
        `student-${studentIndex}`
    );

    const localSeenKeys = new Set();
    const localEvents = [];
    let localRelevantHistoryTotal = 0;

    const history = Array.isArray(student?.paymentHistory)
      ? student.paymentHistory
      : [];

    const firstValidDate =
      toDate(student?.updatedAt) || toDate(student?.createdAt);

    history.forEach((entry, entryIndex) => {
      if (!entry || typeof entry !== "object") return;
      if (isExcludedEntry(entry)) return;

      const amount = toPositiveAmount(entry.amount);

      if (amount <= 0) return;

      const entryKey = getEntryKey(entry);
      const localKey = entryKey || `${studentKey}:entry:${entryIndex}`;

      if (localSeenKeys.has(localKey)) return;

      localSeenKeys.add(localKey);

      const eventDate =
        toDate(entry.paymentDate) ||
        toDate(entry.createdAt) ||
        firstValidDate;

      localEvents.push({
        key: localKey,
        studentKey,
        amount,
        date: eventDate,
        synthetic: false,
      });

      localRelevantHistoryTotal = round2(
        localRelevantHistoryTotal + amount
      );
    });

    // Legacy seeded/older records can carry a payment summary without entries
    // in paymentHistory. Include the unrepresented balance once so the cards,
    // transaction count and monthly chart stay aligned with payment.paidAmount.
    const legacyBalance = round2(paid - localRelevantHistoryTotal);

    if (legacyBalance > 0.009) {
      localEvents.push({
        key: `${studentKey}:legacy-balance`,
        studentKey,
        amount: legacyBalance,
        date:
          toDate(payment.paymentDate) ||
          toDate(student?.updatedAt) ||
          toDate(student?.createdAt),
        synthetic: true,
      });
    }

    const hasSuccessfulPayment =
      paid > 0 || localEvents.some((event) => event.amount > 0);

    if (hasSuccessfulPayment) paidStudents += 1;

    localEvents.forEach((event) => {
      if (globalSeenKeys.has(event.key)) return;

      globalSeenKeys.add(event.key);
      events.push(event);

      if (!event.date) return;

      const monthKey = toMonthKey(event.date);
      const existing = monthMap.get(monthKey) || {
        key: monthKey,
        amount: 0,
        count: 0,
      };

      existing.amount = round2(existing.amount + event.amount);
      existing.count += 1;
      monthMap.set(monthKey, existing);
    });
  });

  const currentMonthKey = toMonthKey(nowDate);
  let monthlyData = buildMonthWindow(nowDate, monthMap);

  // If the latest activity is older than the current 6-month window, anchor
  // the chart to the latest payment month so real data remains visible.
  if (
    monthMap.size > 0 &&
    monthlyData.every((month) => month.amount === 0)
  ) {
    const latestMonthKey = [...monthMap.keys()].sort().at(-1);
    const [latestYear, latestMonth] = latestMonthKey.split("-").map(Number);

    monthlyData = buildMonthWindow(
      new Date(Date.UTC(latestYear, latestMonth - 1, 1)),
      monthMap
    );
  }

  const currentMonth = monthMap.get(currentMonthKey);
  const windowTotal = round2(
    monthlyData.reduce((sum, month) => sum + month.amount, 0)
  );
  const maxMonthAmount = monthlyData.reduce(
    (max, month) => Math.max(max, month.amount),
    0
  );
  const bestMonth =
    monthlyData.reduce((best, month) => {
      if (month.amount <= 0) return best;
      if (!best || month.amount > best.amount) return month;
      return best;
    }, null) || null;

  const firstMonth = monthlyData[0];
  const lastMonth = monthlyData[monthlyData.length - 1];
  const periodLabel =
    firstMonth && lastMonth
      ? firstMonth.year === lastMonth.year
        ? `${firstMonth.monthLabel} \u2013 ${lastMonth.monthLabel} ${lastMonth.year}`
        : `${firstMonth.monthLabel} ${firstMonth.year} \u2013 ${lastMonth.monthLabel} ${lastMonth.year}`
      : "";

  return {
    totalStudents: studentList.length,
    totalFee,
    totalCollected,
    totalDue,
    successfulPayments: events.length,
    paidStudents,
    studentsWithDue,
    collectionRate:
      totalFee > 0 ? round2((totalCollected / totalFee) * 100) : 0,
    paidStudentRate:
      studentList.length > 0
        ? round2((paidStudents / studentList.length) * 100)
        : 0,
    hasPaymentEvents: events.length > 0,
    hasMonthlyData: monthMap.size > 0,
    monthlyData,
    currentMonthKey,
    currentMonthAmount: currentMonth?.amount ?? 0,
    currentMonthLabel: getMonthLabel(nowDate, {
      month: "long",
      year: "numeric",
    }),
    windowTotal,
    maxMonthAmount,
    bestMonth,
    periodLabel,
  };
};

export const formatBDT = (amount) => {
  const value = Number(amount ?? 0);
  const safeValue = Number.isFinite(value) ? value : 0;

  return `${BDT_SYMBOL}${safeValue.toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
};

export const formatBDTCompact = (amount) => {
  const value = Number(amount ?? 0);

  if (!Number.isFinite(value) || value <= 0) return `${BDT_SYMBOL}0`;
  if (value >= 10000000) {
    return `${BDT_SYMBOL}${(value / 10000000)
      .toFixed(1)
      .replace(/\.0$/, "")}Cr`;
  }
  if (value >= 100000) {
    return `${BDT_SYMBOL}${(value / 100000)
      .toFixed(1)
      .replace(/\.0$/, "")}L`;
  }
  if (value >= 1000) {
    return `${BDT_SYMBOL}${(value / 1000).toFixed(1).replace(/\.0$/, "")}K`;
  }

  return `${BDT_SYMBOL}${value.toLocaleString("en-IN", {
    maximumFractionDigits: 0,
  })}`;
};

export const formatPercent = (value) => {
  const number = Number(value);

  if (!Number.isFinite(number)) return "0%";

  return `${number.toLocaleString("en-IN", {
    maximumFractionDigits: 1,
  })}%`;
};
