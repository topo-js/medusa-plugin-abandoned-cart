import { MedusaError } from "@medusajs/framework/utils";

const UNITS: Record<string, number> = {
  m: 60 * 1000,
  h: 60 * 60 * 1000,
  d: 24 * 60 * 60 * 1000,
  w: 7 * 24 * 60 * 60 * 1000,
};

// "30m", "1h", "1.5d", "2w" or a number of milliseconds, to milliseconds.
export const parseDuration = (value: string | number): number => {
  if (typeof value === "number") {
    if (!Number.isFinite(value) || value <= 0) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        `Invalid duration: ${value}`,
      );
    }

    return value;
  }

  const match = /^\s*(\d+(?:\.\d+)?)\s*([mhdw])\s*$/i.exec(value);
  if (!match || Number(match[1]) <= 0) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      `Invalid duration "${value}": use a number with m, h, d or w, like "1h" or "3d"`,
    );
  }

  return Math.round(Number(match[1]) * UNITS[match[2].toLowerCase()]);
};
