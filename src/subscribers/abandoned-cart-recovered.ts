import type { SubscriberArgs, SubscriberConfig } from "@medusajs/framework";
import { recoverAbandonedCartsWorkflow } from "../workflows/recover-abandoned-carts";

// An order placed from an abandoned cart marks it recovered.
export default async function abandonedCartRecoveredHandler({
  event: { data },
  container,
}: SubscriberArgs<{ id: string }>) {
  await recoverAbandonedCartsWorkflow(container).run({
    input: { order_ids: [data.id] },
  });
}

export const config: SubscriberConfig = {
  event: "order.placed",
  // Explicit id: Medusa otherwise infers it from the function name, which could
  // collide with a project's own subscriber.
  context: { subscriberId: "abandoned-cart-recovered" },
};
