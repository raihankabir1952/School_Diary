// Payment history entries are stored oldest-first. Order them newest-first
// by the actual payment date, falling back to createdAt for legacy entries.

const toTimestamp = (value) => {
  if (!value) return 0;

  const timestamp = new Date(value).getTime();

  return Number.isFinite(timestamp) ? timestamp : 0;
};

const getPaymentTimestamp = (payment) =>
  toTimestamp(payment?.paymentDate) || toTimestamp(payment?.createdAt);

export const sortPaymentHistoryNewestFirst = (paymentHistory) => {
  if (!Array.isArray(paymentHistory)) return [];

  return paymentHistory
    .map((payment, index) => ({ payment, index }))
    .sort((a, b) => {
      const paymentTimeDiff =
        getPaymentTimestamp(b.payment) - getPaymentTimestamp(a.payment);

      if (paymentTimeDiff !== 0) return paymentTimeDiff;

      const createdTimeDiff =
        toTimestamp(b.payment?.createdAt) - toTimestamp(a.payment?.createdAt);

      if (createdTimeDiff !== 0) return createdTimeDiff;

      // Preserve deterministic order for identical timestamps:
      // the later-appended entry is the newer payment.
      return b.index - a.index;
    })
    .map(({ payment }) => payment);
};
