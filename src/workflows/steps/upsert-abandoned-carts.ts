import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk";
import { ABANDONED_CART_MODULE } from "../../modules/abandoned-cart";
import type AbandonedCartModuleService from "../../modules/abandoned-cart/service";
import type { AbandonedCartPlan } from "../types";

export const upsertAbandonedCartsStepId = "upsert-abandoned-carts";

type Previous = {
  id: string;
  email: string;
  customer_id: string | null;
  last_activity_at: Date;
  consent: boolean | null;
};

// Records the carts seen for the first time and refreshes the others. Resolves
// with the abandoned cart id of every cart in the plan.
export const upsertAbandonedCartsStep = createStep(
  upsertAbandonedCartsStepId,
  async (plans: AbandonedCartPlan[], { container }) => {
    const service = container.resolve<AbandonedCartModuleService>(
      ABANDONED_CART_MODULE,
    );

    const ids: Record<string, string> = {};
    const fields = (plan: AbandonedCartPlan) => ({
      email: plan.email,
      customer_id: plan.customer_id,
      last_activity_at: new Date(plan.last_activity_at),
      consent: plan.consent,
    });

    const toCreate = plans.filter((plan) => !plan.abandoned_cart_id);
    const created = toCreate.length
      ? await service.createAbandonedCarts(
          toCreate.map((plan) => ({ cart_id: plan.cart_id, ...fields(plan) })),
        )
      : [];

    created.forEach((record) => (ids[record.cart_id] = record.id));

    const toUpdate = plans.filter((plan) => plan.abandoned_cart_id);
    const previous = toUpdate.length
      ? ((await service.listAbandonedCarts(
          { id: toUpdate.map((plan) => plan.abandoned_cart_id!) },
          {
            select: [
              "id",
              "email",
              "customer_id",
              "last_activity_at",
              "consent",
            ],
          },
        )) as Previous[])
      : [];

    if (toUpdate.length) {
      await service.updateAbandonedCarts(
        toUpdate.map((plan) => ({
          id: plan.abandoned_cart_id!,
          ...fields(plan),
        })),
      );
    }

    toUpdate.forEach((plan) => (ids[plan.cart_id] = plan.abandoned_cart_id!));

    return new StepResponse(ids, {
      created: created.map((record) => record.id),
      previous,
    });
  },
  async (compensation, { container }) => {
    if (!compensation) {
      return;
    }

    const service = container.resolve<AbandonedCartModuleService>(
      ABANDONED_CART_MODULE,
    );

    if (compensation.created.length) {
      await service.deleteAbandonedCarts(compensation.created);
    }

    if (compensation.previous.length) {
      await service.updateAbandonedCarts(compensation.previous);
    }
  },
);
