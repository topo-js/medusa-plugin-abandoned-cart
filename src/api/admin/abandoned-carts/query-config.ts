export const defaultAdminAbandonedCartFields = [
  "id",
  "cart_id",
  "email",
  "customer_id",
  "last_activity_at",
  "consent",
  "recovered_at",
  "order_id",
  "metadata",
  "created_at",
  "updated_at",
  "reminders.*",
  "cart.currency_code",
  "cart.total",
  "cart.items.id",
  "cart.items.quantity",
];

export const retrieveAdminAbandonedCartFields = [
  ...defaultAdminAbandonedCartFields,
  "cart.subtotal",
  "cart.item_total",
  "cart.locale",
  "cart.shipping_address.*",
  "cart.items.*",
  "order.id",
  "order.display_id",
];

export const adminAbandonedCartQueryConfig = {
  retrieve: { defaults: retrieveAdminAbandonedCartFields, isList: false },
  list: { defaults: defaultAdminAbandonedCartFields, isList: true },
};
