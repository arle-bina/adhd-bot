import type { ButtonInteraction } from "discord.js";
import { afterEach, describe, expect, it, vi } from "vitest";
import { feedbackConfirmation, handleFeedbackButton, parseFeedbackButton } from "../../src/utils/keirFeedback.js";

// The ops box (lakeside-ops apps/agent/lib/operator/feedback.js) parses this line.
const OPS_RECORDED = /^Thanks, feedback recorded: (⭐|👍|👎|🚩) /u;

describe("Keir feedback", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("parses only the four buttons", () => {
    expect(parseFeedbackButton("keir_fb:great")).toBe("great");
    expect(parseFeedbackButton("keir_fb:report")).toBe("report");
    expect(parseFeedbackButton("keir_fb:other")).toBeNull();
    expect(parseFeedbackButton("keir_decision:approve:abcdefabcdef")).toBeNull();
  });

  it("keeps the confirmation the ops box parses", () => {
    for (const vote of ["great", "up", "down", "report"] as const) expect(feedbackConfirmation(vote)).toMatch(OPS_RECORDED);
    expect(feedbackConfirmation("down", "  wrong\n tax rate ")).toBe("Thanks, feedback recorded: 👎 Not helpful.\nReason: wrong tax rate");
    expect(feedbackConfirmation("up", "")).toBe("Thanks, feedback recorded: 👍 Helpful.");
  });
  it.each([true, false])("reports the result of persistence (success: %s)", async (saved) => {
    const reply = vi.fn().mockResolvedValue(undefined);
    const editReply = vi.fn().mockResolvedValue(undefined);
    const interaction = {
      customId: "keir_fb:up", token: "test-interaction-token",
      message: { author: { id: "bot" } }, client: { user: { id: "bot" } },
      reply, editReply,
    } as unknown as ButtonInteraction;
    const forward = vi.fn(async () => {
      expect(reply).toHaveBeenCalledWith({ content: "Saving feedback: 👍 Helpful.", ephemeral: true });
      expect(editReply).not.toHaveBeenCalled();
      return Response.json({ ok: saved }, { status: saved ? 200 : 503 });
    });
    vi.stubGlobal("fetch", forward);
    await handleFeedbackButton(interaction);
    expect(forward).toHaveBeenCalledOnce();
    expect(editReply).toHaveBeenCalledWith(saved
      ? "Thanks, feedback recorded: 👍 Helpful."
      : "I couldn't confirm your rating was saved. Please try again.");
  });
});
