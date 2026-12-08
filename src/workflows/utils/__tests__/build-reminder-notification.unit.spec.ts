import { resolveAbandonedCartOptions } from "../../../modules/abandoned-cart/utils/options";
import {
  type AbandonedCartForNotification,
  buildRecoveryUrl,
  buildReminderNotification,
} from "../build-reminder-notification";

const options = resolveAbandonedCartOptions({
  storefrontUrl: "https://shop.example.com/",
});

const cart: AbandonedCartForNotification = {
  id: "cart_1",
  email: "ana@example.com",
  currency_code: "eur",
  locale: "es-ES",
  customer_id: "cus_1",
  total: 2420,
  subtotal: "2000",
  item_total: { value: "2420" } as never,
  customer: { first_name: null, last_name: null },
  shipping_address: { first_name: "Ana", last_name: "García", country_code: "ES" },
  region: { countries: [{ iso_2: "pt" }] },
  items: [
    {
      id: "item_1",
      title: "Talla M",
      product_id: "prod_1",
      product_title: "Camiseta",
      product_handle: "camiseta",
      variant_id: "variant_1",
      variant_title: "M",
      thumbnail: "https://cdn.example.com/camiseta.jpg",
      quantity: 2,
      unit_price: 1000,
      total: 2420,
    },
    null,
  ],
};

describe("buildRecoveryUrl", () => {
  it("fills in the cart id", () => {
    expect(buildRecoveryUrl(cart, options)).toBe(
      "https://shop.example.com/cart/recover/cart_1",
    );
  });

  it("fills in the country code, from the address then the region", () => {
    const path = "/{country_code}/cart/recover/{cart_id}";

    expect(buildRecoveryUrl(cart, { ...options, recoveryPath: path })).toBe(
      "https://shop.example.com/es/cart/recover/cart_1",
    );
    expect(
      buildRecoveryUrl(
        { ...cart, shipping_address: null },
        { ...options, recoveryPath: path },
      ),
    ).toBe("https://shop.example.com/pt/cart/recover/cart_1");
    expect(
      buildRecoveryUrl(
        { ...cart, shipping_address: null, region: null },
        { ...options, recoveryPath: path },
      ),
    ).toBe("https://shop.example.com/cart/recover/cart_1");
  });
});

describe("buildReminderNotification", () => {
  it("builds the notification and its template data", () => {
    expect(
      buildReminderNotification({
        cart,
        step: 1,
        template: "abandoned-cart",
        options,
      }),
    ).toEqual({
      to: "ana@example.com",
      channel: "email",
      template: "abandoned-cart",
      trigger_type: "abandoned-cart-reminder",
      resource_id: "cart_1",
      resource_type: "cart",
      receiver_id: "cus_1",
      idempotency_key: "abandoned-cart-reminder:cart_1:1",
      data: {
        cart_id: "cart_1",
        email: "ana@example.com",
        first_name: "Ana",
        last_name: "García",
        currency_code: "eur",
        locale: "es-ES",
        recovery_url: "https://shop.example.com/cart/recover/cart_1",
        items: [
          {
            id: "item_1",
            title: "Talla M",
            product_id: "prod_1",
            product_title: "Camiseta",
            product_handle: "camiseta",
            variant_id: "variant_1",
            variant_title: "M",
            thumbnail: "https://cdn.example.com/camiseta.jpg",
            quantity: 2,
            unit_price: 1000,
            total: 2420,
          },
        ],
        item_total: 2420,
        subtotal: 2000,
        total: 2420,
        reminder: { number: 2, count: 3 },
      },
    });
  });
});
