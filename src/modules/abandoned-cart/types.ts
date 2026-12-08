export const ABANDONED_CART_REMINDER_STATUSES = [
  "sent",
  "failed",
  "skipped",
] as const;

export type AbandonedCartReminderStatus =
  (typeof ABANDONED_CART_REMINDER_STATUSES)[number];

// "30m", "1h", "3d", "1w", or milliseconds.
export type Duration = string | number;

export type AbandonedCartReminderOption = {
  // Time since the cart's last change after which this reminder is sent.
  delay: Duration;
  // Notification template. Default: the `template` option.
  template?: string;
};

export type AbandonedCartModuleOptions = {
  // The storefront's base URL, e.g. https://shop.example.com.
  storefrontUrl?: string;
  // Path of the storefront's recovery route, with {cart_id} and optionally
  // {country_code}. Default: /cart/recover/{cart_id}
  recoveryPath?: string;
  // The reminders to send, in order. Default: 1h, 24h and 72h.
  reminders?: AbandonedCartReminderOption[];
  // Default notification template of every reminder. Default: abandoned-cart
  template?: string;
  // Notification channel. Default: email
  channel?: string;
  // Carts idle for longer are never reminded (nor recorded). Default: 7d
  maxAge?: Duration;
  consent?: {
    // Only remind carts whose cart or customer metadata says yes. Default: false
    required?: boolean;
    // Metadata key read on the cart, then on the customer. true is consent,
    // false is an opt-out (always respected). Default: marketing_consent
    metadataKey?: string;
  };
  // Carts read per query. Default: 100
  batchSize?: number;
  // Stops the scheduled job (the workflow still runs when called). Default: false
  disabled?: boolean;
};

export type ResolvedAbandonedCartReminder = {
  step: number;
  delay: number;
  template: string;
};

export type ResolvedAbandonedCartOptions = {
  storefrontUrl: string;
  recoveryPath: string;
  reminders: ResolvedAbandonedCartReminder[];
  channel: string;
  maxAge: number;
  consent: { required: boolean; metadataKey: string };
  batchSize: number;
  disabled: boolean;
};
