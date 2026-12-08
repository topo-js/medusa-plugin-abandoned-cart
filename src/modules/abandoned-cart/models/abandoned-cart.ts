import { model } from "@medusajs/framework/utils";
import AbandonedCartReminder from "./abandoned-cart-reminder";

// A cart left with an email and items for longer than the first reminder's
// delay. Created by the reminders job the first time it sees the cart, and
// marked recovered when the cart becomes an order.
// Table prefixed with "topojs_" so it never clashes with a project's own table;
// the entity stays "abandoned_cart" (query.graph, links).
const AbandonedCart = model
  .define(
    { name: "abandoned_cart", tableName: "topojs_abandoned_cart" },
    {
      id: model.id({ prefix: "acart" }).primaryKey(),
      cart_id: model.text().unique(),
      email: model.text().searchable(),
      customer_id: model.text().nullable(),
      // The last change to the cart or its items. Reminder delays count from it.
      last_activity_at: model.dateTime(),
      // Marketing consent read from the cart or customer metadata: null when
      // neither says.
      consent: model.boolean().nullable(),
      recovered_at: model.dateTime().nullable(),
      order_id: model.text().nullable(),
      metadata: model.json().nullable(),
      reminders: model.hasMany(() => AbandonedCartReminder, {
        mappedBy: "abandoned_cart",
      }),
    },
  )
  .cascades({ delete: ["reminders"] })
  .indexes([{ on: ["last_activity_at"] }, { on: ["recovered_at"] }]);

export default AbandonedCart;
