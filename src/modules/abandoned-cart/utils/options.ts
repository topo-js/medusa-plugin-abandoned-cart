import { MedusaError } from "@medusajs/framework/utils";
import type {
  AbandonedCartModuleOptions,
  ResolvedAbandonedCartOptions,
} from "../types";
import { parseDuration } from "./duration";

export const DEFAULT_RECOVERY_PATH = "/cart/recover/{cart_id}";
export const DEFAULT_TEMPLATE = "abandoned-cart";
export const DEFAULT_REMINDERS = [
  { delay: "1h" },
  { delay: "24h" },
  { delay: "72h" },
];

const invalid = (message: string) =>
  new MedusaError(
    MedusaError.Types.INVALID_DATA,
    `Abandoned cart options: ${message}`,
  );

// Fills in the defaults and checks the options once, at boot.
export const resolveAbandonedCartOptions = (
  options: AbandonedCartModuleOptions = {},
): ResolvedAbandonedCartOptions => {
  const template = options.template || DEFAULT_TEMPLATE;
  const reminderOptions = options.reminders ?? DEFAULT_REMINDERS;

  if (!Array.isArray(reminderOptions) || !reminderOptions.length) {
    throw invalid("reminders must list at least one reminder");
  }

  const reminders = reminderOptions.map((reminder, step) => {
    try {
      return {
        step,
        delay: parseDuration(reminder.delay),
        template: reminder.template || template,
      };
    } catch (e) {
      throw invalid(`reminders[${step}].delay: ${(e as Error).message}`);
    }
  });

  reminders.forEach((reminder, step) => {
    if (step > 0 && reminder.delay <= reminders[step - 1].delay) {
      throw invalid("reminders must be in order of increasing delay");
    }
  });

  let maxAge: number;
  try {
    maxAge = parseDuration(options.maxAge ?? "7d");
  } catch (e) {
    throw invalid(`maxAge: ${(e as Error).message}`);
  }

  if (maxAge <= reminders[reminders.length - 1].delay) {
    throw invalid("maxAge must be longer than the last reminder's delay");
  }

  const recoveryPath = options.recoveryPath || DEFAULT_RECOVERY_PATH;
  if (!recoveryPath.includes("{cart_id}")) {
    throw invalid("recoveryPath must contain {cart_id}");
  }

  return {
    storefrontUrl: (options.storefrontUrl ?? "").replace(/\/+$/, ""),
    recoveryPath,
    reminders,
    channel: options.channel || "email",
    maxAge,
    consent: {
      required: options.consent?.required ?? false,
      metadataKey: options.consent?.metadataKey || "marketing_consent",
    },
    batchSize: options.batchSize ?? 100,
    disabled: options.disabled ?? false,
  };
};
