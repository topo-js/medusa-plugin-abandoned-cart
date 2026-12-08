import { SectionRow } from "@medusajs/dashboard/components";
import { Container, Copy, Heading, Text } from "@medusajs/ui";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import type { AbandonedCart } from "../lib/types";
import { formatAmount, formatDate } from "../lib/utils";
import { AbandonedCartStatusBadge } from "./abandoned-cart-status-badge";

type Props = {
  abandonedCart: AbandonedCart;
};

// Header and fields of the abandoned cart page, like the dashboard's *GeneralSection.
export const AbandonedCartGeneralSection = ({ abandonedCart }: Props) => {
  const { t, i18n } = useTranslation();
  const { cart, order } = abandonedCart;
  const address = cart?.shipping_address;
  const name = [address?.first_name, address?.last_name]
    .filter(Boolean)
    .join(" ");

  const consent =
    abandonedCart.consent === true
      ? t("topojsAbandonedCart.fields.consentYes")
      : abandonedCart.consent === false
        ? t("topojsAbandonedCart.fields.consentNo")
        : t("topojsAbandonedCart.fields.consentUnknown");

  return (
    <Container className="divide-y p-0">
      <div className="flex items-center justify-between px-6 py-4">
        <div>
          <Heading>{abandonedCart.email}</Heading>
          <Text size="small" className="text-ui-fg-subtle">
            {abandonedCart.cart_id}
          </Text>
        </div>
        <AbandonedCartStatusBadge abandonedCart={abandonedCart} />
      </div>
      <SectionRow
        title={t("topojsAbandonedCart.fields.customer")}
        value={
          abandonedCart.customer_id ? (
            <Link
              to={`/customers/${abandonedCart.customer_id}`}
              className="text-ui-fg-interactive hover:text-ui-fg-interactive-hover"
            >
              {abandonedCart.email}
            </Link>
          ) : (
            t("topojsAbandonedCart.fields.guest")
          )
        }
      />
      <SectionRow
        title={t("topojsAbandonedCart.fields.name")}
        value={name || "-"}
      />
      <SectionRow
        title={t("topojsAbandonedCart.fields.phone")}
        value={address?.phone || "-"}
      />
      <SectionRow
        title={t("topojsAbandonedCart.fields.total")}
        value={formatAmount(cart?.total, cart?.currency_code, i18n.language)}
      />
      <SectionRow
        title={t("topojsAbandonedCart.fields.lastActivity")}
        value={formatDate(abandonedCart.last_activity_at, i18n.language)}
      />
      <SectionRow
        title={t("topojsAbandonedCart.fields.detectedAt")}
        value={formatDate(abandonedCart.created_at, i18n.language)}
      />
      <SectionRow
        title={t("topojsAbandonedCart.fields.consent")}
        value={consent}
      />
      {abandonedCart.recovered_at && (
        <SectionRow
          title={t("topojsAbandonedCart.fields.recoveredAt")}
          value={formatDate(abandonedCart.recovered_at, i18n.language)}
        />
      )}
      {abandonedCart.order_id && (
        <SectionRow
          title={t("topojsAbandonedCart.fields.order")}
          value={
            <Link
              to={`/orders/${abandonedCart.order_id}`}
              className="text-ui-fg-interactive hover:text-ui-fg-interactive-hover"
            >
              {order?.display_id
                ? `#${order.display_id}`
                : abandonedCart.order_id}
            </Link>
          }
        />
      )}
      {abandonedCart.recovery_url && (
        <SectionRow
          title={t("topojsAbandonedCart.fields.recoveryUrl")}
          value={
            <div className="flex items-center gap-x-2">
              <Text size="small" className="truncate">
                {abandonedCart.recovery_url}
              </Text>
              <Copy content={abandonedCart.recovery_url} />
            </div>
          }
        />
      )}
    </Container>
  );
};
