import { resolveAbandonedCartOptions } from "../../../modules/abandoned-cart/utils/options";
import type { AbandonedCartCandidate } from "../../types";
import {
  getConsent,
  getDueReminder,
  getLastActivityAt,
  planAbandonedCartReminders,
} from "../plan-abandoned-cart-reminders";

const HOUR = 60 * 60 * 1000;
const now = new Date("2026-12-03T12:00:00Z");
const ago = (hours: number) => new Date(now.getTime() - hours * HOUR);
const options = resolveAbandonedCartOptions();

const cart = (
  overrides: Partial<AbandonedCartCandidate> = {},
): AbandonedCartCandidate => ({
  id: "cart_1",
  email: "ana@example.com",
  customer_id: null,
  updated_at: ago(2),
  completed_at: null,
  metadata: null,
  customer: null,
  items: [{ updated_at: ago(3) }],
  ...overrides,
});

describe("getLastActivityAt", () => {
  it("takes the latest of the cart and its items", () => {
    expect(
      getLastActivityAt(
        cart({ updated_at: ago(5), items: [{ updated_at: ago(1) }, null] }),
      ),
    ).toEqual(ago(1));
  });
});

describe("getConsent", () => {
  it.each([
    [null, null, null],
    [{ marketing_consent: true }, null, true],
    [null, { marketing_consent: "true" }, true],
    [{ marketing_consent: true }, { marketing_consent: false }, false],
    [{ other: true }, { marketing_consent: "yes" }, null],
  ])("cart %p, customer %p -> %p", (cartMeta, customerMeta, expected) => {
    expect(
      getConsent(
        cart({ metadata: cartMeta, customer: { metadata: customerMeta } }),
        "marketing_consent",
      ),
    ).toBe(expected);
  });
});

describe("getDueReminder", () => {
  const reminders = options.reminders;

  it("sends nothing before the first delay", () => {
    expect(getDueReminder({ reminders, history: [], idle: 0.5 * HOUR })).toBe(
      null,
    );
  });

  it("sends the first reminder after its delay", () => {
    expect(getDueReminder({ reminders, history: [], idle: 2 * HOUR })).toEqual(
      { step: 0, template: "abandoned-cart", skipped: [] },
    );
  });

  it("doesn't repeat a sent reminder", () => {
    expect(
      getDueReminder({
        reminders,
        history: [{ step: 0, status: "sent" }],
        idle: 5 * HOUR,
      }),
    ).toBe(null);
  });

  it("sends the next one when due", () => {
    expect(
      getDueReminder({
        reminders,
        history: [{ step: 0, status: "sent" }],
        idle: 25 * HOUR,
      }),
    ).toMatchObject({ step: 1, skipped: [] });
  });

  it("sends only the latest due reminder and skips the earlier ones", () => {
    expect(
      getDueReminder({ reminders, history: [], idle: 80 * HOUR }),
    ).toMatchObject({ step: 2, skipped: [0, 1] });
  });

  it("never goes back to an earlier reminder", () => {
    expect(
      getDueReminder({
        reminders,
        history: [{ step: 1, status: "sent" }],
        idle: 2 * HOUR,
      }),
    ).toBe(null);
  });

  it("retries a failed reminder until it failed three times", () => {
    const failed = { step: 0, status: "failed" as const };

    expect(
      getDueReminder({ reminders, history: [failed, failed], idle: 2 * HOUR }),
    ).toMatchObject({ step: 0 });
    expect(
      getDueReminder({
        reminders,
        history: [failed, failed, failed],
        idle: 2 * HOUR,
      }),
    ).toBe(null);
  });
});

describe("planAbandonedCartReminders", () => {
  const plan = (
    carts: AbandonedCartCandidate[],
    extra: Partial<Parameters<typeof planAbandonedCartReminders>[0]> = {},
  ) =>
    planAbandonedCartReminders({
      carts,
      history: [],
      options,
      now,
      ...extra,
    });

  it("plans the first reminder of a new abandoned cart", () => {
    expect(plan([cart()])).toEqual([
      {
        cart_id: "cart_1",
        email: "ana@example.com",
        customer_id: null,
        abandoned_cart_id: null,
        last_activity_at: ago(2),
        consent: null,
        reminder: { step: 0, template: "abandoned-cart", skipped: [] },
      },
    ]);
  });

  it("ignores carts without email or items, completed, too recent or too old", () => {
    expect(
      plan([
        cart({ email: null }),
        cart({ items: [] }),
        cart({ completed_at: ago(1) }),
        cart({ updated_at: ago(0.5), items: [{ updated_at: ago(0.5) }] }),
        cart({ updated_at: ago(24 * 8), items: [{ updated_at: ago(24 * 8) }] }),
      ]),
    ).toEqual([]);
  });

  it("ignores a cart left for a newer one with the same email", () => {
    expect(
      plan([cart()], {
        newerCarts: [
          { id: "cart_2", email: "ANA@example.com", updated_at: ago(1) },
        ],
      }),
    ).toEqual([]);
  });

  it("links the plan to the recorded abandoned cart and its history", () => {
    const [recorded] = plan(
      [cart({ updated_at: ago(30), items: [{ updated_at: ago(30) }] })],
      {
        history: [
          {
            id: "acart_1",
            cart_id: "cart_1",
            reminders: [{ step: 0, status: "sent" }],
          },
        ],
      },
    );
    expect(recorded).toMatchObject({
      abandoned_cart_id: "acart_1",
      reminder: { step: 1 },
    });
  });

  it("records but doesn't remind carts that opted out", () => {
    expect(
      plan([cart({ metadata: { marketing_consent: false } })]),
    ).toMatchObject([{ consent: false, reminder: null }]);
  });

  it("only reminds carts with consent when consent is required", () => {
    const required = {
      ...options,
      consent: { required: true, metadataKey: "newsletter" },
    };

    expect(
      plan(
        [
          cart({ id: "cart_a", email: "a@example.com" }),
          cart({
            id: "cart_b",
            email: "b@example.com",
            customer: { metadata: { newsletter: true } },
          }),
        ],
        { options: required },
      ).map((entry) => [entry.cart_id, entry.reminder?.step ?? null]),
    ).toEqual([
      ["cart_a", null],
      ["cart_b", 0],
    ]);
  });
});
