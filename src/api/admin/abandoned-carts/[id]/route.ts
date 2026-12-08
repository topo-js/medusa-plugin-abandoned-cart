import type {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http";
import { ContainerRegistrationKeys } from "@medusajs/framework/utils";
import { ABANDONED_CART_MODULE } from "../../../../modules/abandoned-cart";
import type AbandonedCartModuleService from "../../../../modules/abandoned-cart/service";
import { buildRecoveryUrl } from "../../../../workflows/utils/build-reminder-notification";

export const GET = async (
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse,
) => {
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY);
  const service = req.scope.resolve<AbandonedCartModuleService>(
    ABANDONED_CART_MODULE,
  );

  const {
    data: [abandoned_cart],
  } = await query.graph(
    {
      entity: "abandoned_cart",
      fields: req.queryConfig.fields,
      filters: { id: req.params.id },
    },
    { throwIfKeyNotFound: true },
  );

  // The link the reminders carry, for the admin to copy and send by hand.
  const recovery_url = buildRecoveryUrl(
    {
      id: abandoned_cart.cart_id,
      email: abandoned_cart.email,
      currency_code: "",
      shipping_address: abandoned_cart.cart?.shipping_address,
    },
    await service.getOptions(),
  );

  res.json({ abandoned_cart: { ...abandoned_cart, recovery_url } });
};
