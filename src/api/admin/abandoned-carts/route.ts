import type {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http";
import { ContainerRegistrationKeys } from "@medusajs/framework/utils";
import type { GetAdminAbandonedCartsSchemaType } from "./validators";

export const GET = async (
  req: AuthenticatedMedusaRequest<unknown, GetAdminAbandonedCartsSchemaType>,
  res: MedusaResponse,
) => {
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY);
  const { recovered, ...filters } = req.filterableFields as Record<
    string,
    unknown
  >;

  if (recovered !== undefined) {
    filters.recovered_at = recovered ? { $ne: null } : null;
  }

  const { data: abandoned_carts, metadata } = await query.graph({
    entity: "abandoned_cart",
    fields: req.queryConfig.fields,
    filters,
    pagination: req.queryConfig.pagination,
  });

  res.json({
    abandoned_carts,
    count: metadata?.count ?? abandoned_carts.length,
    offset: metadata?.skip ?? 0,
    limit: metadata?.take ?? abandoned_carts.length,
  });
};
