import { z } from "@medusajs/framework/zod";
import {
  createFindParams,
  createSelectParams,
} from "@medusajs/medusa/api/utils/validators";

export const GetAdminAbandonedCartSchema = createSelectParams();

export const GetAdminAbandonedCartsSchema = createFindParams({
  limit: 20,
  offset: 0,
  order: "-last_activity_at",
}).extend({
  // Searches the email.
  q: z.string().optional(),
  id: z.union([z.string(), z.array(z.string())]).optional(),
  cart_id: z.union([z.string(), z.array(z.string())]).optional(),
  customer_id: z.union([z.string(), z.array(z.string())]).optional(),
  // true: only carts that became an order; false: only the ones that didn't.
  recovered: z
    .union([z.boolean(), z.enum(["true", "false"])])
    .transform((value) => value === true || value === "true")
    .optional(),
});

export type GetAdminAbandonedCartsSchemaType = z.infer<
  typeof GetAdminAbandonedCartsSchema
>;
