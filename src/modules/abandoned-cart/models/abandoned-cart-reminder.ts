import { model } from "@medusajs/framework/utils";
import { ABANDONED_CART_REMINDER_STATUSES } from "../types";
import AbandonedCart from "./abandoned-cart";

// One attempt at one reminder of the plugin's `reminders` option. `step` is its
// index there (0 for the first). A reminder that was due while an earlier one
// was still pending is recorded as "skipped".
const AbandonedCartReminder = model
  .define(
    {
      name: "abandoned_cart_reminder",
      tableName: "topojs_abandoned_cart_reminder",
    },
    {
      id: model.id({ prefix: "acrem" }).primaryKey(),
      step: model.number(),
      status: model.enum([...ABANDONED_CART_REMINDER_STATUSES]),
      template: model.text().nullable(),
      // The Notification Module's record of the email, when one was created.
      notification_id: model.text().nullable(),
      error: model.text().nullable(),
      metadata: model.json().nullable(),
      abandoned_cart: model.belongsTo(() => AbandonedCart, {
        mappedBy: "reminders",
      }),
    },
  )
  .indexes([{ on: ["abandoned_cart_id", "step"] }]);

export default AbandonedCartReminder;
