import { resolveAbandonedCartOptions } from "../options";

const HOUR = 60 * 60 * 1000;

describe("resolveAbandonedCartOptions", () => {
  it("fills in the defaults", () => {
    expect(resolveAbandonedCartOptions()).toEqual({
      storefrontUrl: "",
      recoveryPath: "/cart/recover/{cart_id}",
      reminders: [
        { step: 0, delay: HOUR, template: "abandoned-cart" },
        { step: 1, delay: 24 * HOUR, template: "abandoned-cart" },
        { step: 2, delay: 72 * HOUR, template: "abandoned-cart" },
      ],
      channel: "email",
      maxAge: 7 * 24 * HOUR,
      consent: { required: false, metadataKey: "marketing_consent" },
      batchSize: 100,
      disabled: false,
    });
  });

  it("keeps per-reminder templates and trims the storefront URL", () => {
    const options = resolveAbandonedCartOptions({
      storefrontUrl: "https://shop.example.com/",
      template: "cart",
      reminders: [{ delay: "2h" }, { delay: "1d", template: "cart-last" }],
      consent: { required: true, metadataKey: "newsletter" },
    });

    expect(options.storefrontUrl).toBe("https://shop.example.com");
    expect(options.reminders.map((r) => r.template)).toEqual([
      "cart",
      "cart-last",
    ]);
    expect(options.consent).toEqual({
      required: true,
      metadataKey: "newsletter",
    });
  });

  it.each([
    [{ reminders: [] }, /at least one/],
    [{ reminders: [{ delay: "1d" }, { delay: "1h" }] }, /increasing/],
    [{ reminders: [{ delay: "soon" }] }, /reminders\[0\]\.delay/],
    [{ maxAge: "1d", reminders: [{ delay: "2d" }] }, /maxAge/],
    [{ recoveryPath: "/cart" }, /\{cart_id\}/],
  ])("rejects %p", (options, message) => {
    expect(() => resolveAbandonedCartOptions(options)).toThrow(message);
  });
});
