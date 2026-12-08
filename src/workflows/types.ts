import type { AbandonedCartReminderStatus } from "../modules/abandoned-cart/types";

export type SendAbandonedCartRemindersWorkflowInput = {
  // Only look at these carts (still subject to every rule). Default: every cart.
  cart_ids?: string[];
};

// What the reminders job reads of each cart to decide.
export type AbandonedCartCandidate = {
  id: string;
  email: string | null;
  customer_id?: string | null;
  updated_at: Date | string;
  completed_at?: Date | string | null;
  metadata?: Record<string, unknown> | null;
  customer?: { metadata?: Record<string, unknown> | null } | null;
  items?: ({ updated_at?: Date | string | null } | null)[] | null;
};

export type AbandonedCartHistory = {
  id: string;
  cart_id: string;
  reminders?: { step: number; status: AbandonedCartReminderStatus }[] | null;
};

export type PlannedReminder = {
  step: number;
  template: string;
  // Earlier reminders that were never sent and are now past: recorded as skipped.
  skipped: number[];
};

export type AbandonedCartPlan = {
  cart_id: string;
  email: string;
  customer_id: string | null;
  // Set when the cart is already recorded.
  abandoned_cart_id: string | null;
  last_activity_at: Date;
  consent: boolean | null;
  reminder: PlannedReminder | null;
};

export type SentAbandonedCartReminder = {
  id: string;
  abandoned_cart_id: string;
  cart_id: string;
  email: string;
  step: number;
  status: AbandonedCartReminderStatus;
  template: string | null;
  notification_id: string | null;
  error: string | null;
};
