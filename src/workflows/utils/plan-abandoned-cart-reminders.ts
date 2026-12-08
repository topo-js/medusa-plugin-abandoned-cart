import type {
  ResolvedAbandonedCartOptions,
  ResolvedAbandonedCartReminder,
} from "../../modules/abandoned-cart/types";
import type {
  AbandonedCartCandidate,
  AbandonedCartHistory,
  AbandonedCartPlan,
  PlannedReminder,
} from "../types";

// A reminder that failed this many times is given up and not retried.
export const MAX_REMINDER_ATTEMPTS = 3;

const time = (value: Date | string | null | undefined): number =>
  value ? new Date(value).getTime() : 0;

// The last change to the cart or any of its items.
export const getLastActivityAt = (cart: AbandonedCartCandidate): Date =>
  new Date(
    Math.max(
      time(cart.updated_at),
      ...(cart.items ?? []).map((item) => time(item?.updated_at)),
    ),
  );

// false when the cart or the customer opted out, true when either agreed, null
// when neither says.
export const getConsent = (
  cart: AbandonedCartCandidate,
  metadataKey: string,
): boolean | null => {
  const values = [
    cart.metadata?.[metadataKey],
    cart.customer?.metadata?.[metadataKey],
  ]
    .map((value) =>
      value === "true" ? true : value === "false" ? false : value,
    )
    .filter((value): value is boolean => typeof value === "boolean");

  if (values.includes(false)) {
    return false;
  }

  return values.includes(true) ? true : null;
};

// The reminder to send now, if any: the latest one whose delay has passed and
// that comes after every reminder already sent. Earlier pending ones are skipped,
// so a customer never gets two at once (e.g. after the server was down).
export const getDueReminder = ({
  reminders,
  history,
  idle,
}: {
  reminders: ResolvedAbandonedCartReminder[];
  history: AbandonedCartHistory["reminders"];
  idle: number;
}): PlannedReminder | null => {
  const failures = new Map<number, number>();
  let lastDone = -1;

  for (const reminder of history ?? []) {
    if (reminder.status === "failed") {
      failures.set(reminder.step, (failures.get(reminder.step) ?? 0) + 1);
    }

    const done =
      reminder.status !== "failed" ||
      failures.get(reminder.step)! >= MAX_REMINDER_ATTEMPTS;

    if (done) {
      lastDone = Math.max(lastDone, reminder.step);
    }
  }

  const due = reminders.filter(
    (reminder) => reminder.step > lastDone && reminder.delay <= idle,
  );

  if (!due.length) {
    return null;
  }

  const send = due[due.length - 1];

  return {
    step: send.step,
    template: send.template,
    skipped: due.slice(0, -1).map((reminder) => reminder.step),
  };
};

// Which carts are abandoned and which reminder each one gets now. A cart counts
// when it has an email and items, is not completed, has been idle at least the
// first reminder's delay and at most `maxAge`, and no newer cart with the same
// email exists (the customer came back, or already ordered).
export const planAbandonedCartReminders = ({
  carts,
  history,
  newerCarts = [],
  options,
  now = new Date(),
}: {
  carts: AbandonedCartCandidate[];
  history: AbandonedCartHistory[];
  // Other carts of the same emails, to spot carts the customer left for a newer one.
  newerCarts?: Pick<AbandonedCartCandidate, "id" | "email" | "updated_at">[];
  options: Pick<
    ResolvedAbandonedCartOptions,
    "reminders" | "maxAge" | "consent"
  >;
  now?: Date;
}): AbandonedCartPlan[] => {
  const historyByCart = new Map(history.map((entry) => [entry.cart_id, entry]));
  const firstDelay = options.reminders[0].delay;

  const latestByEmail = new Map<string, { id: string; at: number }[]>();
  for (const cart of [...carts, ...newerCarts]) {
    if (!cart.email) {
      continue;
    }

    const email = cart.email.toLowerCase();
    const list = latestByEmail.get(email) ?? [];
    list.push({ id: cart.id, at: time(cart.updated_at) });
    latestByEmail.set(email, list);
  }

  const plans: AbandonedCartPlan[] = [];

  for (const cart of carts) {
    if (!cart.email || !cart.items?.length || cart.completed_at) {
      continue;
    }

    const lastActivityAt = getLastActivityAt(cart);
    const idle = now.getTime() - lastActivityAt.getTime();
    if (idle < firstDelay || idle > options.maxAge) {
      continue;
    }

    const superseded = (latestByEmail.get(cart.email.toLowerCase()) ?? []).some(
      (other) => other.id !== cart.id && other.at > lastActivityAt.getTime(),
    );

    if (superseded) {
      continue;
    }

    const consent = getConsent(cart, options.consent.metadataKey);
    const allowed =
      consent === true || (consent === null && !options.consent.required);

    const entry = historyByCart.get(cart.id);

    plans.push({
      cart_id: cart.id,
      email: cart.email,
      customer_id: cart.customer_id ?? null,
      abandoned_cart_id: entry?.id ?? null,
      last_activity_at: lastActivityAt,
      consent,
      reminder: allowed
        ? getDueReminder({
            reminders: options.reminders,
            history: entry?.reminders,
            idle,
          })
        : null,
    });
  }

  return plans;
};
