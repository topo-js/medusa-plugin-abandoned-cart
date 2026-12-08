import { defineLink } from "@medusajs/framework/utils";
import OrderModule from "@medusajs/medusa/order";
import AbandonedCartModule from "../modules/abandoned-cart";

// Read-only: abandoned_cart.order_id -> the order it was recovered with.
export default defineLink(
  {
    linkable: AbandonedCartModule.linkable.abandonedCart,
    field: "order_id",
  },
  OrderModule.linkable.order,
  { readOnly: true },
);
