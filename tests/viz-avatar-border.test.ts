import { describe, expect, it } from "vitest";
import { renderEntityCardSync } from "../src/utils/viz/profile.js";

const SAMPLE_CARD = {
  name: "Ada Lovelace",
  position: "Senator · New York",
  chip: "Reform Party",
  accent: "#4f46e5",
  economic: 25,
  social: 40,
  headline: [
    { label: "Political influence", value: "420" },
    { label: "National influence", value: "128" },
    { label: "Funds", value: "$1.2M" },
  ],
  meters: [
    { label: "Approval", value: 68, display: "68%", color: "#22c55e" },
    { label: "Infamy", value: 12, display: "12 / 100", color: "#ef4444" },
  ],
  rows: [{ label: "Actions", value: "14" }],
};

describe("profile card avatar borders", () => {
  it.each([
    [null, null],
    ["default-tint", "#d4a24c"],
    ["comet", "#38bdf8"],
    ["prism", null],
    ["gallery-frame", null],
    ["winter-evergreen", null],
    ["frost-glass", null],
    ["holiday-gold", null],
    ["holly-velvet", null],
    ["candycane-stripe", null],
    ["snowfall-glow", null],
    ["twinkle-lights", null],
    ["gilded-wreath", null],
    ["northern-solstice", null],
    ["unknown-future-border", "#abcdef"],
  ])("renders a valid PNG profile card for borderKey=%s", (borderKey, tintColor) => {
    const png = renderEntityCardSync({
      ...SAMPLE_CARD,
      borderKey,
      tintColor,
    });
    expect(png.length).toBeGreaterThan(1000);
    // PNG magic bytes: 89 50 4E 47
    expect(png[0]).toBe(0x89);
    expect(png[1]).toBe(0x50);
    expect(png[2]).toBe(0x4e);
    expect(png[3]).toBe(0x47);
  });

  it("changes rendered pixels when a custom border is applied", () => {
    const plain = renderEntityCardSync({ ...SAMPLE_CARD, borderKey: null });
    const holiday = renderEntityCardSync({ ...SAMPLE_CARD, borderKey: "twinkle-lights" });
    expect(plain.equals(holiday)).toBe(false);
  });
});
