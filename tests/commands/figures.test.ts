import { describe, expect, it } from "vitest";
import { buildResultEmbed } from "../../src/commands/blackjack.js";
import { buildReply } from "../../src/commands/marketshare.js";

const result = (kind: "win" | "loss" | "push", previousCash: number, newCash: number, payout?: number) =>
  buildResultEmbed({
    characterName: "Sam",
    wager: 50,
    wagerDisplay: "$50",
    playerCards: [{ rank: "K", suit: "♠" }, { rank: "8", suit: "♠" }],
    dealerCards: [{ rank: "K", suit: "♥" }, { rank: "9", suit: "♥" }],
    kind,
    naturalWin: false,
    resolve: { previousCash, newCash, payout } as Parameters<typeof buildResultEmbed>[0]["resolve"],
    displayCurrency: "USD",
    nativeCc: "USD",
    rates: { USD: 1 },
  }).toJSON().description ?? "";

describe("blackjack result", () => {
  // The game reports the balance after the stake was taken.
  it("counts a lost stake", () => {
    const text = result("loss", 950, 950);
    expect(text).toContain("**LC before:** $1,000");
    expect(text).toContain("**LC after:** $950 (-$50 net)");
  });
  it("shows a push as no change", () => {
    expect(result("push", 950, 1000)).toContain("**LC after:** $1,000 ($0 net)");
  });
  it("shows only the winnings as net", () => {
    expect(result("win", 950, 1047, 47)).toContain("**LC after:** $1,047 (+$47 net)");
  });
});

describe("market share", () => {
  const page = (number: number) =>
    buildReply(
      {
        found: true, scope: {}, sectorLabel: "Retail", page: number, totalPages: 3, pageSize: 15, totalMarket: 100, totalOwnedRevenue: 50,
        companies: [{ corporationName: "Shop", marketSharePercent: 5, revenue: 5, countryId: "US", liquidCurrencyCode: "USD" }],
      } as unknown as Parameters<typeof buildReply>[0],
      "USD",
      { USD: 1 },
    ).embeds[0].toJSON().description ?? "";
  it("names a leader on the first page only", () => {
    expect(page(1)).toContain("Leader Shop 5.00%");
    expect(page(2)).not.toContain("Leader");
    expect(page(2)).toContain("1 shown");
  });
});
