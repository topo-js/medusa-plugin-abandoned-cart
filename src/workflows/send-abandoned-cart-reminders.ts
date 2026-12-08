import {
  createHook,
  createWorkflow,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk";
import { getAbandonedCartsStep } from "./steps/get-abandoned-carts";
import { sendAbandonedCartRemindersStep } from "./steps/send-abandoned-cart-reminders";
import { upsertAbandonedCartsStep } from "./steps/upsert-abandoned-carts";
import type { SendAbandonedCartRemindersWorkflowInput } from "./types";

export const sendAbandonedCartRemindersWorkflowId =
  "send-abandoned-cart-reminders";

// Finds the abandoned carts, records them and sends each the reminder it is due.
// Run by the plugin's scheduled job; resolves with the reminders recorded
// (sent, failed and skipped).
export const sendAbandonedCartRemindersWorkflow = createWorkflow(
  sendAbandonedCartRemindersWorkflowId,
  (input: SendAbandonedCartRemindersWorkflowInput) => {
    const plans = getAbandonedCartsStep(input);
    const abandonedCarts = upsertAbandonedCartsStep(plans);
    const reminders = sendAbandonedCartRemindersStep({
      plans,
      abandoned_carts: abandonedCarts,
    });

    const abandonedCartRemindersSent = createHook(
      "abandonedCartRemindersSent",
      { reminders },
    );

    return new WorkflowResponse(reminders, {
      hooks: [abandonedCartRemindersSent],
    });
  },
);
