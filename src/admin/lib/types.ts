export type AbandonedCartReminderStatus = "sent" | "failed" | "skipped";

export type AbandonedCartReminder = {
  id: string;
  step: number;
  status: AbandonedCartReminderStatus;
  template: string | null;
  notification_id: string | null;
  error: string | null;
  created_at: string;
};

export type AbandonedCartItem = {
  id: string;
  title: string | null;
  product_title: string | null;
  variant_title: string | null;
  thumbnail: string | null;
  quantity: number;
  unit_price: number;
  total?: number | null;
};

export type AbandonedCart = {
  id: string;
  cart_id: string;
  email: string;
  customer_id: string | null;
  last_activity_at: string;
  consent: boolean | null;
  recovered_at: string | null;
  order_id: string | null;
  metadata: Record<string, unknown> | null;
  created_at: string;
  updated_at: string;
  reminders?: AbandonedCartReminder[];
  cart?: {
    currency_code: string;
    total?: number | null;
    subtotal?: number | null;
    locale?: string | null;
    items?: AbandonedCartItem[];
    shipping_address?: {
      first_name?: string | null;
      last_name?: string | null;
      phone?: string | null;
      country_code?: string | null;
    } | null;
  } | null;
  order?: { id: string; display_id: number } | null;
  // Detail route only.
  recovery_url?: string;
};

export type AbandonedCartListResponse = {
  abandoned_carts: AbandonedCart[];
  count: number;
  offset: number;
  limit: number;
};

export type AbandonedCartResponse = { abandoned_cart: AbandonedCart };

export type AbandonedCartStatus =
  "recovered" | "opted_out" | "reminded" | "pending";
