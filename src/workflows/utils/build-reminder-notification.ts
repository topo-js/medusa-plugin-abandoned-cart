import type { CreateNotificationDTO } from "@medusajs/framework/types";
import { MathBN } from "@medusajs/framework/utils";
import type { ResolvedAbandonedCartOptions } from "../../modules/abandoned-cart/types";

type Amount = Parameters<typeof MathBN.convert>[0] | null | undefined;

// The cart fields a reminder needs (see ABANDONED_CART_NOTIFICATION_FIELDS).
export type AbandonedCartForNotification = {
  id: string;
  email: string | null;
  currency_code: string;
  locale?: string | null;
  customer_id?: string | null;
  total?: Amount;
  subtotal?: Amount;
  item_total?: Amount;
  customer?: { first_name?: string | null; last_name?: string | null } | null;
  shipping_address?: {
    first_name?: string | null;
    last_name?: string | null;
    country_code?: string | null;
  } | null;
  region?: { countries?: ({ iso_2?: string | null } | null)[] | null } | null;
  items?:
    | ({
        id: string;
        title?: string | null;
        product_id?: string | null;
        product_title?: string | null;
        product_handle?: string | null;
        variant_id?: string | null;
        variant_title?: string | null;
        thumbnail?: string | null;
        quantity: Amount;
        unit_price: Amount;
        total?: Amount;
      } | null)[]
    | null;
};

export const ABANDONED_CART_NOTIFICATION_FIELDS = [
  "id",
  "email",
  "currency_code",
  "locale",
  "customer_id",
  "total",
  "subtotal",
  "item_total",
  "customer.first_name",
  "customer.last_name",
  "shipping_address.first_name",
  "shipping_address.last_name",
  "shipping_address.country_code",
  "region.countries.iso_2",
  "items.id",
  "items.title",
  "items.product_id",
  "items.product_title",
  "items.product_handle",
  "items.variant_id",
  "items.variant_title",
  "items.thumbnail",
  "items.quantity",
  "items.unit_price",
  "items.total",
];

// What every reminder template receives as `data`.
export type AbandonedCartNotificationData = {
  cart_id: string;
  email: string;
  first_name: string | null;
  last_name: string | null;
  currency_code: string;
  locale: string | null;
  recovery_url: string;
  items: {
    id: string;
    title: string | null;
    product_id: string | null;
    product_title: string | null;
    product_handle: string | null;
    variant_id: string | null;
    variant_title: string | null;
    thumbnail: string | null;
    quantity: number;
    unit_price: number;
    total: number | null;
  }[];
  item_total: number | null;
  subtotal: number | null;
  total: number | null;
  reminder: {
    // 1 for the first reminder.
    number: number;
    count: number;
  };
};

const toNumber = (value: Amount): number | null =>
  value === null || value === undefined
    ? null
    : MathBN.convert(value).toNumber();

export const getCountryCode = (cart: AbandonedCartForNotification) =>
  (
    cart.shipping_address?.country_code ??
    cart.region?.countries?.find((country) => country?.iso_2)?.iso_2 ??
    ""
  ).toLowerCase();

export const buildRecoveryUrl = (
  cart: AbandonedCartForNotification,
  options: Pick<ResolvedAbandonedCartOptions, "storefrontUrl" | "recoveryPath">,
) => {
  const path = options.recoveryPath
    .replaceAll("{cart_id}", encodeURIComponent(cart.id))
    .replaceAll("{country_code}", encodeURIComponent(getCountryCode(cart)))
    // An empty {country_code} must not leave "//" behind.
    .replace(/\/{2,}/g, "/");

  return `${options.storefrontUrl}${path.startsWith("/") ? "" : "/"}${path}`;
};

export const buildReminderIdempotencyKey = (cartId: string, step: number) =>
  `abandoned-cart-reminder:${cartId}:${step}`;

// The Notification Module record of one reminder. The template (React Email in
// @topo-js/medusa-plugin-resend, or the provider's own) renders `data`.
export const buildReminderNotification = ({
  cart,
  step,
  template,
  options,
}: {
  cart: AbandonedCartForNotification;
  step: number;
  template: string;
  options: Pick<
    ResolvedAbandonedCartOptions,
    "storefrontUrl" | "recoveryPath" | "channel" | "reminders"
  >;
}): CreateNotificationDTO => {
  const data: AbandonedCartNotificationData = {
    cart_id: cart.id,
    email: cart.email!,
    first_name:
      cart.customer?.first_name || cart.shipping_address?.first_name || null,
    last_name:
      cart.customer?.last_name || cart.shipping_address?.last_name || null,
    currency_code: cart.currency_code,
    locale: cart.locale ?? null,
    recovery_url: buildRecoveryUrl(cart, options),
    items: (cart.items ?? []).flatMap((item) =>
      item
        ? [
            {
              id: item.id,
              title: item.title ?? null,
              product_id: item.product_id ?? null,
              product_title: item.product_title ?? null,
              product_handle: item.product_handle ?? null,
              variant_id: item.variant_id ?? null,
              variant_title: item.variant_title ?? null,
              thumbnail: item.thumbnail ?? null,
              quantity: toNumber(item.quantity) ?? 0,
              unit_price: toNumber(item.unit_price) ?? 0,
              total: toNumber(item.total),
            },
          ]
        : [],
    ),
    item_total: toNumber(cart.item_total),
    subtotal: toNumber(cart.subtotal),
    total: toNumber(cart.total),
    reminder: { number: step + 1, count: options.reminders.length },
  };

  return {
    to: cart.email!,
    channel: options.channel,
    template,
    data,
    trigger_type: "abandoned-cart-reminder",
    resource_id: cart.id,
    resource_type: "cart",
    receiver_id: cart.customer_id ?? null,
    idempotency_key: buildReminderIdempotencyKey(cart.id, step),
  };
};
