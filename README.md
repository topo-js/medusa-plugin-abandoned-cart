# @topo-js/medusa-plugin-abandoned-cart

Abandoned cart reminders for [Medusa](https://medusajs.com) 2.23+. A scheduled job finds carts left with an email and items, and emails each one a series of reminders (1 hour, 24 hours and 72 hours by default) with a link that brings the cart back. It sends them through Medusa's Notification Module, so any email provider works ([@topo-js/medusa-plugin-resend](https://github.com/topo-js/medusa-plugin-resend), SendGrid, Medusa Emails…). It respects marketing consent and opt-outs, marks a cart recovered when it becomes an order, and lists every abandoned cart and its reminders in the admin.

Medusa's [abandoned cart tutorial](https://docs.medusajs.com/resources/how-to-tutorials/tutorials/abandoned-cart) sends one email a day and flags the cart in its `metadata`, which also bumps the cart's `updated_at`. This plugin starts from the same idea and adds:

- several reminders, each with its own delay and template;
- its own tables instead of cart metadata, so the cart is never touched and delays count from the customer's real last change (cart or items);
- no email for a cart the customer left for a newer one, or already ordered from another cart;
- marketing consent and opt-outs;
- recoveries tracked per cart, with the order;
- an admin page, workflow hooks and read-only links for your own code.

## Install

```bash
npm install @topo-js/medusa-plugin-abandoned-cart
```

```ts
// medusa-config.ts
module.exports = defineConfig({
  // ...
  plugins: [
    {
      resolve: "@topo-js/medusa-plugin-abandoned-cart",
      options: {
        storefrontUrl: process.env.STOREFRONT_URL, // https://shop.example.com
      },
    },
  ],
});
```

```bash
npx medusa db:migrate
```

The plugin needs a Notification Module provider for the `email` channel (or the `channel` you set). Without one, every reminder is recorded as failed. In development, Medusa's [local provider](https://docs.medusajs.com/resources/infrastructure-modules/notification/local) logs the emails instead of sending them.

### Options

| Option                | Default                   | What                                                                                                                         |
| --------------------- | ------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `storefrontUrl`       |                           | The storefront's base URL, used for the recovery link. Without it the link is a bare path (a warning at boot)                |
| `recoveryPath`        | `/cart/recover/{cart_id}` | Path of the storefront's recovery route. `{cart_id}` is required; `{country_code}` is the shipping address's country, if any |
| `reminders`           | `1h`, `24h`, `72h`        | `{ delay, template? }[]`, in order of increasing delay. `delay` counts from the cart's last change: `"30m"`, `"1h"`, `"3d"`… |
| `template`            | `abandoned-cart`          | Notification template of every reminder without its own `template`                                                           |
| `channel`             | `email`                   | Notification channel                                                                                                         |
| `maxAge`              | `7d`                      | Carts idle for longer are left alone. Must be longer than the last delay                                                     |
| `consent.required`    | `false`                   | Only email carts whose cart or customer metadata gives consent (see [Consent](#consent))                                     |
| `consent.metadataKey` | `marketing_consent`       | Metadata key read on the cart, then on the customer                                                                          |
| `batchSize`           | `100`                     | Carts read per query                                                                                                         |
| `disabled`            | `false`                   | Stops the scheduled job (the workflow still runs when you call it)                                                           |

Invalid options (a delay like `"soon"`, delays out of order, a `recoveryPath` without `{cart_id}`) stop Medusa at boot with a clear message.

For example, two reminders with their own templates, only for customers who agreed to marketing emails:

```ts
options: {
  storefrontUrl: process.env.STOREFRONT_URL,
  recoveryPath: "/{country_code}/cart/recover/{cart_id}",
  reminders: [
    { delay: "2h", template: "abandoned-cart" },
    { delay: "2d", template: "abandoned-cart-discount" },
  ],
  consent: { required: true, metadataKey: "newsletter" },
},
```

## How it works

Every 15 minutes, the `send-abandoned-cart-reminders` job runs `sendAbandonedCartRemindersWorkflow`. A cart is **abandoned** when:

- it has an email and at least one item, and is not completed;
- its last change (the cart or any of its items) is older than the first reminder's delay and younger than `maxAge`;
- no other cart with the same email changed after it (the customer came back with a new cart, or ordered).

The first time the job sees an abandoned cart, it records it (`topojs_abandoned_cart`). Then each reminder is sent once its delay has passed since the cart's last change, and recorded (`topojs_abandoned_cart_reminder`):

- **One at a time.** If several reminders are due at once (the server was down, or the plugin was just installed), only the latest is sent and the earlier ones are recorded as `skipped`.
- **Never twice.** A reminder is sent at most once per cart and steps never go backwards: a customer who comes back and leaves again gets the next reminder, counted from the new last change. The Notification Module's idempotency key (`abandoned-cart-reminder:<cart_id>:<step>`) guards against two servers running the job at once.
- **Failures are retried.** A provider error records the reminder as `failed` (with the error) without stopping the others, and it is retried on the next runs, up to 3 times.

When an order is placed from an abandoned cart, the `order.placed` subscriber marks it recovered, with the order. Carts bought before the first delay are never recorded.

## Email templates

Each reminder is a notification with `template` (from the options), `to` (the cart's email), `resource_type: "cart"`, `resource_id` (the cart id), `trigger_type: "abandoned-cart-reminder"`, and this `data`:

```ts
type AbandonedCartNotificationData = {
  cart_id: string;
  email: string;
  first_name: string | null; // the customer's, else the shipping address's
  last_name: string | null;
  currency_code: string;
  locale: string | null; // the cart's locale, e.g. "es-ES"
  recovery_url: string; // https://shop.example.com/cart/recover/cart_01...
  items: {
    id: string;
    title: string | null;
    product_id: string | null;
    product_title: string | null;
    product_handle: string | null;
    variant_id: string | null;
    variant_title: string | null;
    thumbnail: string | null;
    quantity: number;
    unit_price: number;
    total: number | null;
  }[];
  item_total: number | null;
  subtotal: number | null;
  total: number | null;
  reminder: { number: number; count: number }; // 1 of 3, 2 of 3…
};
```

The type is exported from `@topo-js/medusa-plugin-abandoned-cart/workflows`. With [@topo-js/medusa-plugin-resend](https://github.com/topo-js/medusa-plugin-resend), add a React Email template under the same name:

```tsx
// src/emails/abandoned-cart.tsx
import type { AbandonedCartNotificationData } from "@topo-js/medusa-plugin-abandoned-cart/workflows";
import { Button, Html, Img, Text } from "@react-email/components";

export const AbandonedCartEmail = (data: AbandonedCartNotificationData) => (
  <Html>
    <Text>Hi {data.first_name ?? "there"}, you left these in your cart:</Text>
    {data.items.map((item) => (
      <Text key={item.id}>
        {item.thumbnail && <Img src={item.thumbnail} width={64} />}
        {item.quantity} × {item.product_title} {item.variant_title}
      </Text>
    ))}
    <Button href={data.recovery_url}>Back to my cart</Button>
  </Html>
);

// src/emails/templates.ts
export const templates = {
  "abandoned-cart": {
    component: AbandonedCartEmail,
    subject: (data: AbandonedCartNotificationData) =>
      data.reminder.number === data.reminder.count
        ? "Last chance: your cart is about to expire"
        : "You left something in your cart",
  },
};
```

## Storefront: the recovery route

The reminder links to `{storefrontUrl}{recoveryPath}`. The storefront route sets the cart cookie and sends the customer to the cart. In Medusa's Next.js starter (the same route as the tutorial):

```ts
// src/app/[countryCode]/(main)/cart/recover/[id]/route.tsx
import { NextRequest } from "next/server";
import { notFound, redirect } from "next/navigation";
import { retrieveCart } from "@lib/data/cart";
import { setCartId } from "@lib/data/cookies";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string; countryCode: string }> },
) {
  const { id, countryCode } = await params;
  const cart = await retrieveCart(id);

  if (!cart || cart.completed_at) {
    redirect(`/${countryCode}/cart`);
  }

  await setCartId(id);
  redirect(`/${countryCode}/cart`);
}
```

The starter's middleware adds the country code to `/cart/recover/<id>`, so the default `recoveryPath` works as is. Use `recoveryPath: "/{country_code}/cart/recover/{cart_id}"` to send the customer straight to their country.

## Consent

The plugin reads `consent.metadataKey` (default `marketing_consent`) on the cart's `metadata`, then on its customer's:

- `false` (or `"false"`) on either is an **opt-out**: the cart is still listed in the admin, but never emailed. The storefront can offer "don't remind me" by updating the cart's metadata (`POST /store/carts/:id` with `{ metadata: { marketing_consent: false } }`).
- `true` (or `"true"`) on either is consent.
- Neither: no email when `consent.required` is `true`, emails otherwise.

Whether an abandoned cart email needs prior consent depends on your country and the relationship with the customer (in the EU it usually does for customers who haven't bought before). Set `consent.required: true` when in doubt, and point `metadataKey` at whatever your storefront already stores, e.g. the newsletter consent on the customer.

## Admin

**Orders > Abandoned carts** lists the abandoned carts: email, items, total, last activity, reminders sent and status (Pending, Reminded, Recovered, No consent), with search by email, a Recovered filter and sorting. Each cart's page shows its customer, contact details, consent, items, every reminder (with the error of failed ones), the order it was recovered with, and the recovery link to copy. Labels are in English and Spanish.

## API

| Route                            | What                                                                                                                                          |
| -------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /admin/abandoned-carts`     | List. `q` (email), `recovered` (`true`/`false`), `cart_id`, `customer_id`, `fields`, `limit`, `offset`, `order` (default `-last_activity_at`) |
| `GET /admin/abandoned-carts/:id` | One abandoned cart with its cart, items, reminders, order and `recovery_url`                                                                  |

Both accept `fields` like core routes, including the linked `cart.*` and `order.*`.

## Workflows and hooks

| Workflow                             | Input                     | What                                                                             |
| ------------------------------------ | ------------------------- | -------------------------------------------------------------------------------- |
| `sendAbandonedCartRemindersWorkflow` | `{ cart_ids?: string[] }` | What the job runs. `cart_ids` limits it to some carts (every rule still applies) |
| `recoverAbandonedCartsWorkflow`      | `{ order_ids: string[] }` | What the `order.placed` subscriber runs: marks the orders' carts recovered       |

Both are exported from `@topo-js/medusa-plugin-abandoned-cart/workflows`, with their hooks:

| Hook                         | Receives                                                                                                              |
| ---------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| `abandonedCartRemindersSent` | `{ reminders }`: each reminder recorded in the run (`cart_id`, `email`, `step`, `status`, `notification_id`, `error`) |
| `abandonedCartsRecovered`    | `{ abandoned_carts }`: `id`, `cart_id`, `order_id`, `recovered_at`                                                    |

### Extend

Count recoveries in your analytics, or tell the team in Slack when a reminder fails:

```ts
// src/workflows/hooks/abandoned-cart.ts
import {
  recoverAbandonedCartsWorkflow,
  sendAbandonedCartRemindersWorkflow,
} from "@topo-js/medusa-plugin-abandoned-cart/workflows";

recoverAbandonedCartsWorkflow.hooks.abandonedCartsRecovered(
  async ({ abandoned_carts }, { container }) => {
    const logger = container.resolve("logger");
    abandoned_carts.forEach((cart) =>
      logger.info(`Cart ${cart.cart_id} recovered with order ${cart.order_id}`),
    );
  },
);

sendAbandonedCartRemindersWorkflow.hooks.abandonedCartRemindersSent(
  async ({ reminders }) => {
    const failed = reminders.filter((reminder) => reminder.status === "failed");
    // ...
  },
);
```

### Query

The plugin defines read-only links (no tables), so `query.graph` reads across them:

```ts
const { data } = await query.graph({
  entity: "cart",
  fields: ["id", "abandoned_cart.*", "abandoned_cart.reminders.*"],
  filters: { id: cartId },
});

const { data: recovered } = await query.graph({
  entity: "abandoned_cart",
  fields: ["id", "email", "recovered_at", "order.display_id", "cart.total"],
  filters: { recovered_at: { $ne: null } },
});
```

## Data model

| Table                            | Entity                    | Fields                                                                                                                                             |
| -------------------------------- | ------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `topojs_abandoned_cart`          | `abandoned_cart`          | `cart_id` (unique), `email`, `customer_id`, `last_activity_at`, `consent`, `recovered_at`, `order_id`, `metadata`                                  |
| `topojs_abandoned_cart_reminder` | `abandoned_cart_reminder` | `abandoned_cart_id`, `step` (0 for the first reminder), `status` (`sent`, `failed`, `skipped`), `template`, `notification_id`, `error`, `metadata` |

## Licence

MIT
