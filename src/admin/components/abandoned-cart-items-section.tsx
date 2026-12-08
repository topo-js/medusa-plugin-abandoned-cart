import { Thumbnail } from "@medusajs/dashboard/components";
import { Container, Heading, Table, Text } from "@medusajs/ui";
import { useTranslation } from "react-i18next";
import type { AbandonedCart } from "../lib/types";
import { formatAmount } from "../lib/utils";

// The cart's items as they are now (the customer may still change them).
export const AbandonedCartItemsSection = ({
  abandonedCart,
}: {
  abandonedCart: AbandonedCart;
}) => {
  const { t, i18n } = useTranslation();
  const items = abandonedCart.cart?.items ?? [];
  const currency = abandonedCart.cart?.currency_code;

  return (
    <Container className="divide-y p-0">
      <div className="px-6 py-4">
        <Heading level="h2">{t("topojsAbandonedCart.items.title")}</Heading>
      </div>
      {items.length ? (
        <Table>
          <Table.Header>
            <Table.Row>
              <Table.HeaderCell>
                {t("topojsAbandonedCart.items.product")}
              </Table.HeaderCell>
              <Table.HeaderCell className="text-right">
                {t("topojsAbandonedCart.items.quantity")}
              </Table.HeaderCell>
              <Table.HeaderCell className="text-right">
                {t("topojsAbandonedCart.items.unitPrice")}
              </Table.HeaderCell>
              <Table.HeaderCell className="text-right">
                {t("topojsAbandonedCart.items.total")}
              </Table.HeaderCell>
            </Table.Row>
          </Table.Header>
          <Table.Body>
            {items.map((item) => (
              <Table.Row key={item.id}>
                <Table.Cell>
                  <div className="flex items-center gap-x-3">
                    <Thumbnail src={item.thumbnail ?? undefined} />
                    <div>
                      <Text size="small" weight="plus">
                        {item.product_title ?? item.title}
                      </Text>
                      {item.variant_title && (
                        <Text size="small" className="text-ui-fg-subtle">
                          {item.variant_title}
                        </Text>
                      )}
                    </div>
                  </div>
                </Table.Cell>
                <Table.Cell className="text-right">{item.quantity}</Table.Cell>
                <Table.Cell className="text-right">
                  {formatAmount(item.unit_price, currency, i18n.language)}
                </Table.Cell>
                <Table.Cell className="text-right">
                  {formatAmount(
                    item.total ??
                      Number(item.unit_price) * Number(item.quantity),
                    currency,
                    i18n.language,
                  )}
                </Table.Cell>
              </Table.Row>
            ))}
          </Table.Body>
        </Table>
      ) : (
        <div className="px-6 py-4">
          <Text size="small" className="text-ui-fg-subtle">
            {t("topojsAbandonedCart.items.empty")}
          </Text>
        </div>
      )}
    </Container>
  );
};
