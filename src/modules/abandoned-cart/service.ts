import type { Logger } from "@medusajs/framework/types";
import { MedusaService } from "@medusajs/framework/utils";
import AbandonedCart from "./models/abandoned-cart";
import AbandonedCartReminder from "./models/abandoned-cart-reminder";
import type {
  AbandonedCartModuleOptions,
  ResolvedAbandonedCartOptions,
} from "./types";
import { resolveAbandonedCartOptions } from "./utils/options";

type InjectedDependencies = {
  logger: Logger;
};

// Generated CRUD: listAbandonedCarts, createAbandonedCarts,
// updateAbandonedCartReminders... The plugin's options (medusa-config.ts) arrive
// here as the module's options, checked at boot.
class AbandonedCartModuleService extends MedusaService({
  AbandonedCart,
  AbandonedCartReminder,
}) {
  protected readonly options_: ResolvedAbandonedCartOptions;

  // Medusa passes (container, options); both go on to MedusaService.
  constructor(
    ...args: [InjectedDependencies, AbandonedCartModuleOptions?, ...unknown[]]
  ) {
    super(...args);
    const [container, options = {}] = args;
    this.options_ = resolveAbandonedCartOptions(options);

    if (!this.options_.storefrontUrl) {
      container.logger.warn(
        "Abandoned cart: storefrontUrl is not set, reminders link to a relative recovery path.",
      );
    }
  }

  // Async like every module method: the module may run out of process.
  async getOptions(): Promise<ResolvedAbandonedCartOptions> {
    return this.options_;
  }
}

export default AbandonedCartModuleService;
