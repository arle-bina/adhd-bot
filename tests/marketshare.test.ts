import { describe, it, expect } from "vitest";
import {
  formatShareDelta,
  hasTrendHistory,
  buildTrendChart,
  buildChart,
} from "../src/commands/marketshare.js";
import { INK, STATUS } from "../src/utils/viz/index.js";
import type { MarketShareResponse } from "../src/utils/api.js";

const PNG_MAGIC = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

function sampleResponse(): MarketShareResponse {
  return {
    found: true,
    sectorType: "technology",
    sectorLabel: "Technology",
    scope: { country: "US", stateId: null, stateName: null },
    totalMarket: 1_000_000,
    totalOwnedRevenue: 1_000_000,
    unownedRevenue: 0,
    unownedPercent: 0,
    page: 1,
    totalPages: 1,
    totalItems: 2,
    pageSize: 15,
    suggestedCurrencyCode: "USD",
    companies: [
      {
        corporationId: "corp-a",
        corporationName: "Alpha Tech",
        corporationSequentialId: 1,
        brandColor: "#3b82f6",
        countryId: "US",
        liquidCurrencyCode: "USD",
        revenue: 600_000,
        revenueAnchor: 600_000,
        marketSharePercent: 60,
        marketShareChange: 10,
        isNatcorp: false,
      },
      {
        corporationId: "corp-b",
        corporationName: "Beta Corp",
        corporationSequentialId: 2,
        brandColor: "#f59e0b",
        countryId: "US",
        liquidCurrencyCode: "USD",
        revenue: 400_000,
        revenueAnchor: 400_000,
        marketSharePercent: 40,
        marketShareChange: -10,
        isNatcorp: false,
      },
    ],
    history: {
      turns: [10, 11, 12],
      series: [
        {
          corporationId: "corp-a",
          corporationName: "Alpha Tech",
          brandColor: "#3b82f6",
          values: [40, 50, 60],
          changePercent: 10,
        },
        {
          corporationId: "corp-b",
          corporationName: "Beta Corp",
          brandColor: "#f59e0b",
          values: [60, 50, 40],
          changePercent: -10,
        },
      ],
    },
  };
}

describe("marketshare delta formatting & line graph UI", () => {
  it("formats positive deltas in green, negative in red, and zero in muted", () => {
    expect(formatShareDelta(2.35)).toEqual({ text: "+2.35pp", color: STATUS.good });
    expect(formatShareDelta(-1.4)).toEqual({ text: "-1.40pp", color: STATUS.critical });
    expect(formatShareDelta(0)).toEqual({ text: "0.00pp", color: INK.muted });
    expect(formatShareDelta(null)).toBeUndefined();
    expect(formatShareDelta(undefined)).toBeUndefined();
  });

  it("detects when multi-turn history is available", () => {
    const res = sampleResponse();
    expect(hasTrendHistory(res)).toBe(true);
    expect(hasTrendHistory({ ...res, history: { turns: [12], series: res.history!.series } })).toBe(false);
    expect(hasTrendHistory({ ...res, history: undefined })).toBe(false);
  });

  it("renders a valid PNG line graph and rankings bar chart with delta badges", () => {
    const res = sampleResponse();
    const trendPng = buildTrendChart(res, "USD", { USD: 1 });
    expect(trendPng.subarray(0, 8)).toEqual(PNG_MAGIC);
    expect(trendPng.length).toBeGreaterThan(2000);

    const barPng = buildChart(res, false, "USD", { USD: 1 });
    expect(barPng.subarray(0, 8)).toEqual(PNG_MAGIC);
    expect(barPng.length).toBeGreaterThan(2000);
  });
});
