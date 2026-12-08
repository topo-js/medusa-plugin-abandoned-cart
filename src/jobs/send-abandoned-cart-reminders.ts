import { ContainerRegistrationKeys } from "@medusajs/framework/utils";
import type { MedusaContainer } from "@medusajs/framework/types";
import { ABANDONED_CART_MODULE } from "../modules/abandoned-cart";
import type AbandonedCartModuleService from "../modules/abandoned-cart/service";
import { sendAbandonedCartRemindersWorkflow } from "../workflows/send-abandoned-cart-reminders";

// Every 15 minutes: reminder delays are honoured to within that.
export default async function sendAbandonedCartRemindersJob(
  container: MedusaContainer,
) {
  const service = container.resolve<AbandonedCartModuleService>(
    ABANDONED_CART_MODULE,
  );

  if ((await service.getOptions()).disabled) {
    return;
  }

  const { result } = await sendAbandonedCartRemindersWorkflow(container).run({
    input: {},
  });

  const sent = result.filter((reminder) => reminder.status === "sent").length;
  const failed = result.filter(
    (reminder) => reminder.status === "failed",
  ).length;

  if (sent || failed) {
    container
      .resolve(ContainerRegistrationKeys.LOGGER)
      .info(`Abandoned cart: ${sent} reminders sent, ${failed} failed.`);
  }
}

export const config = {
  name: "send-abandoned-cart-reminders",
  schedule: "*/15 * * * *",
};
