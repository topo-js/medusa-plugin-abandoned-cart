import type { AbandonedCart, AbandonedCartStatus } from "./types";

export const getAbandonedCartStatus = (
  abandonedCart: AbandonedCart,
): AbandonedCartStatus => {
  if (abandonedCart.recovered_at) {
    return "recovered";
  }

  if (abandonedCart.consent === false) {
    return "opted_out";
  }

  return getSentReminders(abandonedCart) ? "reminded" : "pending";
};

export const getSentReminders = (abandonedCart: AbandonedCart) =>
  (abandonedCart.reminders ?? []).filter(
    (reminder) => reminder.status === "sent",
  ).length;

export const getItemCount = (abandonedCart: AbandonedCart) =>
  (abandonedCart.cart?.items ?? []).reduce(
    (count, item) => count + Number(item.quantity ?? 0),
    0,
  );

export const formatAmount = (
  amount: number | null | undefined,
  currencyCode: string | undefined,
  locale?: string,
) => {
  if (amount === null || amount === undefined || !currencyCode) {
    return "-";
  }

  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency: currencyCode.toUpperCase(),
  }).format(Number(amount));
};

export const formatDate = (
  value: string | null | undefined,
  locale?: string,
) =>
  value
    ? new Intl.DateTimeFormat(locale, {
        dateStyle: "medium",
        timeStyle: "short",
      }).format(new Date(value))
    : "-";
