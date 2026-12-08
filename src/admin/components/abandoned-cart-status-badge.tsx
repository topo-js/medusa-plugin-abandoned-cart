import { StatusBadge } from "@medusajs/ui";
import { useTranslation } from "react-i18next";
import type { AbandonedCart, AbandonedCartStatus } from "../lib/types";
import { getAbandonedCartStatus } from "../lib/utils";

const COLORS: Record<
  AbandonedCartStatus,
  "green" | "grey" | "blue" | "orange"
> = {
  recovered: "green",
  opted_out: "grey",
  reminded: "blue",
  pending: "orange",
};

export const AbandonedCartStatusBadge = ({
  abandonedCart,
}: {
  abandonedCart: AbandonedCart;
}) => {
  const { t } = useTranslation();
  const status = getAbandonedCartStatus(abandonedCart);

  return (
    <StatusBadge color={COLORS[status]}>
      {t(`topojsAbandonedCart.status.${status}`)}
    </StatusBadge>
  );
};
