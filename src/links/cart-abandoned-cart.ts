import { defineLink } from "@medusajs/framework/utils";
import CartModule from "@medusajs/medusa/cart";
import AbandonedCartModule from "../modules/abandoned-cart";

// Read-only, the other way: `abandoned_cart.*` from a cart.
export default defineLink(
  {
    linkable: CartModule.linkable.cart,
    field: "id",
  },
  {
    ...AbandonedCartModule.linkable.abandonedCart.id,
    primaryKey: "cart_id",
  },
  { readOnly: true },
);
