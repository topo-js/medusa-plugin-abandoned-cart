import type { INotificationModuleService } from "@medusajs/framework/types";
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils";
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk";
import { ABANDONED_CART_MODULE } from "../../modules/abandoned-cart";
import type AbandonedCartModuleService from "../../modules/abandoned-cart/service";
import type { AbandonedCartPlan, SentAbandonedCartReminder } from "../types";
import {
  ABANDONED_CART_NOTIFICATION_FIELDS,
  type AbandonedCartForNotification,
  buildReminderNotification,
} from "../utils/build-reminder-notification";

export const sendAbandonedCartRemindersStepId = "send-abandoned-cart-reminders";

export type SendAbandonedCartRemindersStepInput = {
  plans: AbandonedCartPlan[];
  // cart id -> abandoned cart id
  abandoned_carts: Record<string, string>;
};

// Sends each due reminder through the Notification Module and records it. One
// failing email doesn't stop the others: it is recorded as failed and retried
// on the next runs. No compensation: an email can't be unsent, and the
// Notification Module's idempotency key keeps a retry from sending it twice.
export const sendAbandonedCartRemindersStep = createStep(
  sendAbandonedCartRemindersStepId,
  async (input: SendAbandonedCartRemindersStepInput, { container }) => {
    const due = input.plans.filter((plan) => plan.reminder);
    if (!due.length) {
      return new StepResponse([] as SentAbandonedCartReminder[]);
    }

    const service = container.resolve<AbandonedCartModuleService>(
      ABANDONED_CART_MODULE,
    );

    const notifications = container.resolve<INotificationModuleService>(
      Modules.NOTIFICATION,
    );

    const query = container.resolve(ContainerRegistrationKeys.QUERY);
    const logger = container.resolve(ContainerRegistrationKeys.LOGGER);
    const options = await service.getOptions();
    const results: SentAbandonedCartReminder[] = [];

    for (let i = 0; i < due.length; i += options.batchSize) {
      const batch = due.slice(i, i + options.batchSize);
      const { data } = await query.graph({
        entity: "cart",
        fields: ABANDONED_CART_NOTIFICATION_FIELDS,
        filters: { id: batch.map((plan) => plan.cart_id) },
      });

      const carts = new Map(
        (data as AbandonedCartForNotification[]).map((cart) => [cart.id, cart]),
      );

      for (const plan of batch) {
        const cart = carts.get(plan.cart_id);
        const reminder = plan.reminder!;
        const abandonedCartId = input.abandoned_carts[plan.cart_id];
        if (!cart || !abandonedCartId) {
          continue;
        }

        let notificationId: string | null = null;
        let error: string | null = null;
        try {
          const notification = await notifications.createNotifications(
            buildReminderNotification({
              cart,
              step: reminder.step,
              template: reminder.template,
              options,
            }),
          );

          notificationId = notification?.id ?? null;
        } catch (e) {
          error = (e as Error).message;
          logger.warn(
            `Abandoned cart: reminder ${reminder.step + 1} for cart ${cart.id} failed: ${error}`,
          );
        }

        const created = await service.createAbandonedCartReminders([
          ...reminder.skipped.map((step) => ({
            abandoned_cart_id: abandonedCartId,
            step,
            status: "skipped" as const,
          })),
          {
            abandoned_cart_id: abandonedCartId,
            step: reminder.step,
            status: error ? ("failed" as const) : ("sent" as const),
            template: reminder.template,
            notification_id: notificationId,
            error,
          },
        ]);

        results.push(
          ...created.map((row) => ({
            id: row.id,
            abandoned_cart_id: abandonedCartId,
            cart_id: plan.cart_id,
            email: plan.email,
            step: row.step,
            status: row.status,
            template: row.template ?? null,
            notification_id: row.notification_id ?? null,
            error: row.error ?? null,
          })),
        );
      }
    }

    return new StepResponse(results);
  },
);
