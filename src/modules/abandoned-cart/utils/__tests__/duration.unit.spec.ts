import { parseDuration } from "../duration";

describe("parseDuration", () => {
  it.each([
    ["30m", 30 * 60 * 1000],
    ["1h", 60 * 60 * 1000],
    ["1.5h", 90 * 60 * 1000],
    [" 3D ", 3 * 24 * 60 * 60 * 1000],
    ["2w", 14 * 24 * 60 * 60 * 1000],
    [5000, 5000],
  ])("parses %p", (value, expected) => {
    expect(parseDuration(value)).toBe(expected);
  });

  it.each(["", "1", "h", "1y", "-1h", "0h", 0, -5, Number.NaN])(
    "rejects %p",
    (value) => {
      expect(() => parseDuration(value)).toThrow();
    },
  );
});
