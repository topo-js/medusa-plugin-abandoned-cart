import {
  JsonViewSection,
  LayoutComposer,
} from "@medusajs/dashboard/components";
import {
  type LoaderFunctionArgs,
  type UIMatch,
  useLoaderData,
  useParams,
} from "react-router-dom";
import { AbandonedCartGeneralSection } from "../../../components/abandoned-cart-general-section";
import { AbandonedCartItemsSection } from "../../../components/abandoned-cart-items-section";
import { AbandonedCartRemindersSection } from "../../../components/abandoned-cart-reminders-section";
import {
  abandonedCartDetailQuery,
  useAbandonedCart,
} from "../../../lib/queries";
import type { AbandonedCartResponse } from "../../../lib/types";

// Same layout as the dashboard's detail pages.
const AbandonedCartDetailPage = () => {
  const { id } = useParams();
  const initialData = useLoaderData() as AbandonedCartResponse | undefined;
  const { data, isError, error } = useAbandonedCart(id!, initialData);

  if (isError) {
    throw error;
  }

  if (!data) {
    return null;
  }

  const { abandoned_cart: abandonedCart } = data;

  return (
    <LayoutComposer
      widgetsZonePrefix="abandoned_cart.details"
      preferredLayoutId="core:single-column"
      data={abandonedCart}
      sections={{
        main: (
          <>
            <LayoutComposer.Entry id="AbandonedCartGeneralSection">
              <AbandonedCartGeneralSection abandonedCart={abandonedCart} />
            </LayoutComposer.Entry>
            <LayoutComposer.Entry id="AbandonedCartItemsSection">
              <AbandonedCartItemsSection abandonedCart={abandonedCart} />
            </LayoutComposer.Entry>
            <LayoutComposer.Entry id="AbandonedCartRemindersSection">
              <AbandonedCartRemindersSection abandonedCart={abandonedCart} />
            </LayoutComposer.Entry>
            <LayoutComposer.Entry id="JsonViewSection">
              <JsonViewSection data={abandonedCart} />
            </LayoutComposer.Entry>
          </>
        ),
      }}
    />
  );
};

export const loader = async ({ params }: LoaderFunctionArgs) =>
  abandonedCartDetailQuery(params.id!).queryFn();

export const handle = {
  breadcrumb: (match: UIMatch<AbandonedCartResponse>) =>
    match.data?.abandoned_cart.email ?? match.params.id,
};

export default AbandonedCartDetailPage;
