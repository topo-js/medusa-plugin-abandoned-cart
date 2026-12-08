import path from "path";
import { medusaIntegrationTestRunner } from "@medusajs/test-utils";
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils";
// Import the workflow files directly: the workflows index would load the
// plugin's links a second time, which breaks the app's links.
import { recoverAbandonedCartsWorkflow } from "@topo-js/medusa-plugin-abandoned-cart/workflows/recover-abandoned-carts";
import { sendAbandonedCartRemindersWorkflow } from "@topo-js/medusa-plugin-abandoned-cart/workflows/send-abandoned-cart-reminders";
import { createAdminHeaders } from "../helpers/auth";

jest.setTimeout(120 * 1000);

type Headers = { headers: Record<string, string> };

const HOUR = 60 * 60 * 1000;

// What a project's hooks would receive, see the plugin README.
const sentHookCalls: { cart_id: string; step: number; status: string }[] = [];
const recoveredHookCalls: string[] = [];

sendAbandonedCartRemindersWorkflow.hooks.abandonedCartRemindersSent(
  ({ reminders }) => {
    sentHookCalls.push(
      ...reminders.map(({ cart_id, step, status }) => ({
        cart_id,
        step,
        status,
      })),
    );
  },
);

recoverAbandonedCartsWorkflow.hooks.abandonedCartsRecovered(
  ({ abandoned_carts }) => {
    recoveredHookCalls.push(...abandoned_carts.map((cart) => cart.cart_id));
  },
);

medusaIntegrationTestRunner({
  cwd: path.join(__dirname, "../app"),
  env: {},
  testSuite: ({ api, getContainer }) => {
    describe("Abandoned carts", () => {
      let admin: Headers;

      beforeEach(async () => {
        admin = await createAdminHeaders(getContainer());
        sentHookCalls.length = 0;
        recoveredHookCalls.length = 0;
      });

      // A cart with an item, last changed `hoursAgo` hours ago.
      const createCart = async (
        email: string | null,
        hoursAgo: number,
        extra: Record<string, unknown> = {},
      ) => {
        const container = getContainer();
        const cart = await container.resolve(Modules.CART).createCarts({
          currency_code: "eur",
          email,
          shipping_address: { first_name: "Ana", country_code: "es" },
          items: [
            {
              title: "Shirt",
              product_title: "Shirt",
              variant_title: "M",
              quantity: 2,
              unit_price: 1500,
            },
          ],
          ...extra,
        });

        await age(cart.id, hoursAgo);

        return cart;
      };

      const age = async (cartId: string, hoursAgo: number) => {
        const pg = getContainer().resolve(
          ContainerRegistrationKeys.PG_CONNECTION,
        );
        const at = new Date(Date.now() - hoursAgo * HOUR);

        await pg.raw(`update "cart" set updated_at = ? where id = ?`, [
          at,
          cartId,
        ]);
        await pg.raw(
          `update "cart_line_item" set updated_at = ? where cart_id = ?`,
          [at, cartId],
        );
      };

      const run = (cartIds: string[]) =>
        sendAbandonedCartRemindersWorkflow(getContainer()).run({
          input: { cart_ids: cartIds },
        });

      const notificationsFor = (cartId: string) =>
        getContainer()
          .resolve(Modules.NOTIFICATION)
          .listNotifications({ resource_id: cartId });

      it("sends each reminder once, when its delay has passed", async () => {
        const cart = await createCart("ana@example.com", 0.5);

        expect((await run([cart.id])).result).toEqual([]);

        await age(cart.id, 2);
        const first = await run([cart.id]);

        expect(first.result).toEqual([
          expect.objectContaining({
            cart_id: cart.id,
            email: "ana@example.com",
            step: 0,
            status: "sent",
            template: "abandoned-cart",
            notification_id: expect.any(String),
          }),
        ]);
        expect(sentHookCalls).toEqual([
          { cart_id: cart.id, step: 0, status: "sent" },
        ]);

        const [notification] = await notificationsFor(cart.id);
        expect(notification).toMatchObject({
          to: "ana@example.com",
          channel: "email",
          template: "abandoned-cart",
          resource_type: "cart",
          data: {
            cart_id: cart.id,
            first_name: "Ana",
            currency_code: "eur",
            recovery_url: `https://shop.example.com/es/cart/recover/${cart.id}`,
            items: [
              expect.objectContaining({
                product_title: "Shirt",
                quantity: 2,
                unit_price: 1500,
              }),
            ],
            total: 3000,
            reminder: { number: 1, count: 2 },
          },
        });

        // Already sent: nothing new.
        expect((await run([cart.id])).result).toEqual([]);

        await age(cart.id, 30);
        expect((await run([cart.id])).result).toEqual([
          expect.objectContaining({
            step: 1,
            status: "sent",
            template: "abandoned-cart-last",
          }),
        ]);
        expect(await notificationsFor(cart.id)).toHaveLength(2);
      });

      it("skips straight to the latest due reminder", async () => {
        const cart = await createCart("late@example.com", 30);

        expect(
          (await run([cart.id])).result.map(({ step, status }) => [
            step,
            status,
          ]),
        ).toEqual([
          [0, "skipped"],
          [1, "sent"],
        ]);
        expect(await notificationsFor(cart.id)).toHaveLength(1);
      });

      it("leaves out carts without email, opted out, or left for a newer cart", async () => {
        const noEmail = await createCart(null, 2);
        const optedOut = await createCart("out@example.com", 2, {
          metadata: { marketing_consent: false },
        });
        const old = await createCart("back@example.com", 5);
        await createCart("back@example.com", 1.5);

        const { result } = await run([noEmail.id, optedOut.id, old.id]);
        expect(result).toEqual([]);

        // The opted out cart is still listed as abandoned.
        const { data } = await api.get(
          "/admin/abandoned-carts?q=out@example.com",
          admin,
        );
        expect(data.abandoned_carts).toEqual([
          expect.objectContaining({
            cart_id: optedOut.id,
            consent: false,
            reminders: [],
          }),
        ]);
      });

      it("lists and shows abandoned carts", async () => {
        const cart = await createCart("list@example.com", 2);
        await run([cart.id]);

        const list = await api.get("/admin/abandoned-carts", admin);
        expect(list.data).toMatchObject({ count: 1, offset: 0, limit: 20 });
        expect(list.data.abandoned_carts[0]).toMatchObject({
          cart_id: cart.id,
          email: "list@example.com",
          recovered_at: null,
          reminders: [expect.objectContaining({ step: 0, status: "sent" })],
          cart: { currency_code: "eur", total: 3000 },
        });

        const { id } = list.data.abandoned_carts[0];
        const detail = await api.get(`/admin/abandoned-carts/${id}`, admin);
        expect(detail.data.abandoned_cart).toMatchObject({
          id,
          recovery_url: `https://shop.example.com/es/cart/recover/${cart.id}`,
          cart: {
            items: [expect.objectContaining({ title: "Shirt", quantity: 2 })],
            shipping_address: expect.objectContaining({ first_name: "Ana" }),
          },
        });

        // The read-only links work both ways in query.graph.
        const query = getContainer().resolve(ContainerRegistrationKeys.QUERY);
        const {
          data: [linked],
        } = await query.graph({
          entity: "cart",
          fields: ["id", "abandoned_cart.id", "abandoned_cart.reminders.step"],
          filters: { id: cart.id },
        });
        expect(linked.abandoned_cart).toMatchObject({
          id,
          reminders: [{ step: 0 }],
        });

        const missing = await api
          .get("/admin/abandoned-carts/acart_missing", admin)
          .catch((e) => e.response);
        expect(missing.status).toBe(404);
      });

      it("marks a cart recovered when it becomes an order", async () => {
        const container = getContainer();
        const cart = await createCart("buyer@example.com", 2);
        await run([cart.id]);

        const order = await container.resolve(Modules.ORDER).createOrders({
          currency_code: "eur",
          email: "buyer@example.com",
        });
        await container.resolve(ContainerRegistrationKeys.LINK).create({
          [Modules.ORDER]: { order_id: order.id },
          [Modules.CART]: { cart_id: cart.id },
        });

        const { result } = await recoverAbandonedCartsWorkflow(container).run({
          input: { order_ids: [order.id] },
        });
        expect(result).toEqual([
          expect.objectContaining({ cart_id: cart.id, order_id: order.id }),
        ]);
        expect(recoveredHookCalls).toEqual([cart.id]);

        const recovered = await api.get(
          "/admin/abandoned-carts?recovered=true",
          admin,
        );
        expect(recovered.data.abandoned_carts).toEqual([
          expect.objectContaining({ cart_id: cart.id, order_id: order.id }),
        ]);

        const pending = await api.get(
          "/admin/abandoned-carts?recovered=false",
          admin,
        );
        expect(pending.data.abandoned_carts).toEqual([]);
      });

      it("requires an admin", async () => {
        const response = await api
          .get("/admin/abandoned-carts")
          .catch((e) => e.response);

        expect(response.status).toBe(401);
      });
    });
  },
});
