import {
  type MiddlewareRoute,
  validateAndTransformQuery,
} from "@medusajs/framework/http";
import { adminAbandonedCartQueryConfig } from "./query-config";
import {
  GetAdminAbandonedCartSchema,
  GetAdminAbandonedCartsSchema,
} from "./validators";

export const adminAbandonedCartRoutesMiddlewares: MiddlewareRoute[] = [
  {
    method: ["GET"],
    matcher: "/admin/abandoned-carts",
    middlewares: [
      validateAndTransformQuery(
        GetAdminAbandonedCartsSchema,
        adminAbandonedCartQueryConfig.list,
      ),
    ],
  },
  {
    method: ["GET"],
    matcher: "/admin/abandoned-carts/:id",
    middlewares: [
      validateAndTransformQuery(
        GetAdminAbandonedCartSchema,
        adminAbandonedCartQueryConfig.retrieve,
      ),
    ],
  },
];
