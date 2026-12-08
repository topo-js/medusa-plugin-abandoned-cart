import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk";
import { ContainerRegistrationKeys } from "@medusajs/framework/utils";
import { ABANDONED_CART_MODULE } from "../../modules/abandoned-cart";
import type AbandonedCartModuleService from "../../modules/abandoned-cart/service";
import type {
  AbandonedCartCandidate,
  AbandonedCartHistory,
  AbandonedCartPlan,
  SendAbandonedCartRemindersWorkflowInput,
} from "../types";
import {
  getLastActivityAt,
  planAbandonedCartReminders,
} from "../utils/plan-abandoned-cart-reminders";

export const getAbandonedCartsStepId = "get-abandoned-carts";

const chunk = <T>(list: T[], size: number): T[][] =>
  Array.from({ length: Math.ceil(list.length / size) }, (_, i) =>
    list.slice(i * size, (i + 1) * size),
  );

// Every abandoned cart, with the reminder it is due now (if any).
export const getAbandonedCartsStep = createStep(
  getAbandonedCartsStepId,
  async (input: SendAbandonedCartRemindersWorkflowInput, { container }) => {
    const service = container.resolve<AbandonedCartModuleService>(
      ABANDONED_CART_MODULE,
    );

    const query = container.resolve(ContainerRegistrationKeys.QUERY);
    const options = await service.getOptions();
    const now = new Date();

    // The cart row's updated_at is never later than the last activity, so this
    // window holds every cart idle long enough; the plan checks the items too.
    const filters: Record<string, unknown> = {
      completed_at: null,
      email: { $ne: null },
      updated_at: {
        $lte: new Date(now.getTime() - options.reminders[0].delay),
        $gte: new Date(now.getTime() - options.maxAge),
      },
    };

    if (input.cart_ids) {
      filters.id = input.cart_ids;
    }

    const carts: AbandonedCartCandidate[] = [];
    for (let skip = 0; ; skip += options.batchSize) {
      const { data, metadata } = await query.graph({
        entity: "cart",
        fields: [
          "id",
          "email",
          "customer_id",
          "updated_at",
          "completed_at",
          "metadata",
          "customer.metadata",
          "items.updated_at",
        ],
        filters,
        pagination: {
          skip,
          take: options.batchSize,
          order: { updated_at: "ASC" },
        },
      });

      carts.push(...(data as AbandonedCartCandidate[]));
      if (!data.length || skip + data.length >= (metadata?.count ?? 0)) {
        break;
      }
    }

    if (!carts.length) {
      return new StepResponse([] as AbandonedCartPlan[]);
    }

    // Newer carts of the same customers: a cart left for a newer one (or for
    // one that became an order) is not abandoned.
    const oldest = Math.min(
      ...carts.map((cart) => getLastActivityAt(cart).getTime()),
    );

    const emails = [...new Set(carts.map((cart) => cart.email!))];
    const newerCarts: AbandonedCartCandidate[] = [];
    for (const batch of chunk(emails, options.batchSize)) {
      const { data } = await query.graph({
        entity: "cart",
        fields: ["id", "email", "updated_at"],
        filters: { email: batch, updated_at: { $gt: new Date(oldest) } },
      });

      newerCarts.push(...(data as AbandonedCartCandidate[]));
    }

    const history: AbandonedCartHistory[] = [];
    for (const batch of chunk(
      carts.map((cart) => cart.id),
      options.batchSize,
    )) {
      const records = await service.listAbandonedCarts(
        { cart_id: batch },
        {
          select: ["id", "cart_id", "reminders.step", "reminders.status"],
          relations: ["reminders"],
        },
      );

      history.push(...(records as AbandonedCartHistory[]));
    }

    return new StepResponse(
      planAbandonedCartReminders({
        carts,
        history,
        newerCarts,
        options,
        now,
      }),
    );
  },
);
