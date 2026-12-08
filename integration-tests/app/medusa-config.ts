import { defineConfig, Modules } from "@medusajs/framework/utils";

// A bare Medusa app that loads this plugin from its build in .medusa/server.
// medusaIntegrationTestRunner overrides the database settings. Emails go to the
// local notification provider, which only logs them.
module.exports = defineConfig({
  projectConfig: {
    http: {
      storeCors: "http://localhost:8000",
      adminCors: "http://localhost:9000",
      authCors: "http://localhost:8000,http://localhost:9000",
      jwtSecret: "test-jwt-secret",
      cookieSecret: "test-cookie-secret",
    },
  },
  admin: { disable: true },
  modules: [
    {
      resolve: "@medusajs/medusa/notification",
      key: Modules.NOTIFICATION,
      options: {
        providers: [
          {
            resolve: "@medusajs/medusa/notification-local",
            id: "local",
            options: { channels: ["email"] },
          },
        ],
      },
    },
  ],
  plugins: [
    {
      resolve: "@topo-js/medusa-plugin-abandoned-cart",
      options: {
        storefrontUrl: "https://shop.example.com",
        recoveryPath: "/{country_code}/cart/recover/{cart_id}",
        reminders: [
          { delay: "1h" },
          { delay: "24h", template: "abandoned-cart-last" },
        ],
      },
    },
  ],
});
