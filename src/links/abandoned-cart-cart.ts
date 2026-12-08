import { defineLink } from "@medusajs/framework/utils";
import CartModule from "@medusajs/medusa/cart";
import AbandonedCartModule from "../modules/abandoned-cart";

// Read-only (no link table): abandoned_cart.cart_id -> cart, so query.graph
// can read `cart.*` from an abandoned cart.
export default defineLink(
  {
    linkable: AbandonedCartModule.linkable.abandonedCart,
    field: "cart_id",
  },
  CartModule.linkable.cart,
  { readOnly: true },
);
