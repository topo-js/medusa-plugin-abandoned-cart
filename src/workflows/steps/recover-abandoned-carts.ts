import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk";
import { ABANDONED_CART_MODULE } from "../../modules/abandoned-cart";
import type AbandonedCartModuleService from "../../modules/abandoned-cart/service";

export const recoverAbandonedCartsStepId = "recover-abandoned-carts";

export type RecoverAbandonedCartsStepInput = {
  cart_id: string;
  order_id: string;
}[];

export type RecoveredAbandonedCart = {
  id: string;
  cart_id: string;
  order_id: string;
  recovered_at: Date;
};

// Marks the abandoned carts that became orders. Carts never recorded as
// abandoned (bought before the first reminder's delay) are left alone.
export const recoverAbandonedCartsStep = createStep(
  recoverAbandonedCartsStepId,
  async (input: RecoverAbandonedCartsStepInput, { container }) => {
    const service = container.resolve<AbandonedCartModuleService>(
      ABANDONED_CART_MODULE,
    );

    if (!input.length) {
      return new StepResponse([] as RecoveredAbandonedCart[], []);
    }

    const records = await service.listAbandonedCarts(
      { cart_id: input.map((entry) => entry.cart_id), recovered_at: null },
      { select: ["id", "cart_id"] },
    );

    if (!records.length) {
      return new StepResponse([] as RecoveredAbandonedCart[], []);
    }

    const orders = new Map(
      input.map((entry) => [entry.cart_id, entry.order_id]),
    );

    const recoveredAt = new Date();
    const updated = await service.updateAbandonedCarts(
      records.map((record) => ({
        id: record.id,
        recovered_at: recoveredAt,
        order_id: orders.get(record.cart_id)!,
      })),
    );

    return new StepResponse(
      updated.map((record) => ({
        id: record.id,
        cart_id: record.cart_id,
        order_id: record.order_id!,
        recovered_at: record.recovered_at!,
      })),
      records.map((record) => record.id),
    );
  },
  async (ids, { container }) => {
    if (!ids?.length) {
      return;
    }

    const service = container.resolve<AbandonedCartModuleService>(
      ABANDONED_CART_MODULE,
    );

    await service.updateAbandonedCarts(
      ids.map((id) => ({ id, recovered_at: null, order_id: null })),
    );
  },
);
