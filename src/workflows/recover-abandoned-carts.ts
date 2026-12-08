import {
  createHook,
  createWorkflow,
  transform,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk";
import { useQueryGraphStep } from "@medusajs/medusa/core-flows";
import { recoverAbandonedCartsStep } from "./steps/recover-abandoned-carts";

export type RecoverAbandonedCartsWorkflowInput = {
  order_ids: string[];
};

export const recoverAbandonedCartsWorkflowId = "recover-abandoned-carts";

// Marks as recovered the abandoned carts these orders were placed from. Run by
// the plugin's order.placed subscriber; resolves with the carts marked.
export const recoverAbandonedCartsWorkflow = createWorkflow(
  recoverAbandonedCartsWorkflowId,
  (input: RecoverAbandonedCartsWorkflowInput) => {
    const { data: orders } = useQueryGraphStep({
      entity: "order",
      fields: ["id", "cart.id"],
      filters: { id: input.order_ids },
    }).config({ name: "get-recovered-orders" });

    const carts = transform({ orders }, ({ orders }) =>
      orders.flatMap((order) =>
        order.cart?.id ? [{ cart_id: order.cart.id, order_id: order.id }] : [],
      ),
    );

    const abandonedCarts = recoverAbandonedCartsStep(carts);

    const abandonedCartsRecovered = createHook("abandonedCartsRecovered", {
      abandoned_carts: abandonedCarts,
    });

    return new WorkflowResponse(abandonedCarts, {
      hooks: [abandonedCartsRecovered],
    });
  },
);
