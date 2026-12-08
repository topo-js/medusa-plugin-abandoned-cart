import { defineMiddlewares } from "@medusajs/framework/http";
import { adminAbandonedCartRoutesMiddlewares } from "./admin/abandoned-carts/middlewares";

export default defineMiddlewares({
  routes: [...adminAbandonedCartRoutesMiddlewares],
});
