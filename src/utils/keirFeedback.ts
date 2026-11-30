// The ops service verifies the rating from Discord's private interaction reply.
import {
  ActionRowBuilder,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
  type ButtonInteraction,
  type ModalSubmitInteraction,
} from "discord.js";
import { summonApiBase } from "./summon.js";

export const FEEDBACK_PREFIX = "keir_fb:";
export const FEEDBACK_MODAL_PREFIX = "keir_fb_modal:";
export type FeedbackVote = "great" | "up" | "down" | "report";

const BUTTON_ID = /^keir_fb:(great|up|down|report)$/;
const MODAL_ID = /^keir_fb_modal:(down|report)$/;
const LABEL: Record<FeedbackVote, string> = {
  great: "⭐ Great.",
  up: "👍 Helpful.",
  down: "👎 Not helpful.",
  report: "🚩 Problem reported.",
};

export function parseFeedbackButton(customId: string): FeedbackVote | null {
  const m = BUTTON_ID.exec(customId);
  return m ? (m[1] as FeedbackVote) : null;
}

export function feedbackConfirmation(vote: FeedbackVote, reason = ""): string {
  return feedbackMessage("Thanks, feedback recorded", vote, reason);
}

function feedbackMessage(prefix: string, vote: FeedbackVote, reason: string): string {
  const head = `${prefix}: ${LABEL[vote]}`;
  const clean = reason.replace(/\s+/g, " ").trim().slice(0, 1500);
  return clean ? `${head}\nReason: ${clean}` : head;
}

async function sendToOps(token: string): Promise<boolean> {
  try {
    const response = await fetch(`${summonApiBase()}/feedback`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token }),
      signal: AbortSignal.timeout(20_000),
    });
    if (response.ok && (await response.json())?.ok === true) return true;
    console.error(`[keir-feedback] ops could not confirm the vote (HTTP ${response.status})`);
  } catch {
    console.error("[keir-feedback] could not confirm the vote with ops");
  }
  return false;
}

async function submitFeedback(
  interaction: ButtonInteraction | ModalSubmitInteraction,
  vote: FeedbackVote,
  reason = "",
): Promise<void> {
  await interaction.reply({ content: feedbackMessage("Saving feedback", vote, reason), ephemeral: true });
  const saved = await sendToOps(interaction.token);
  await interaction.editReply(saved
    ? feedbackConfirmation(vote, reason)
    : "I couldn't confirm your rating was saved. Please try again.");
}

export async function handleFeedbackButton(interaction: ButtonInteraction): Promise<void> {
  const vote = parseFeedbackButton(interaction.customId);
  if (!vote) return;
  if (interaction.message.author.id !== interaction.client.user.id) return;
  if (vote === "down" || vote === "report") {
    const modal = new ModalBuilder()
      .setCustomId(`${FEEDBACK_MODAL_PREFIX}${vote}`)
      .setTitle(vote === "report" ? "Report a problem with this answer" : "What was wrong with this answer?");
    modal.addComponents(
      new ActionRowBuilder<TextInputBuilder>().addComponents(
        new TextInputBuilder()
          .setCustomId("reason")
          .setLabel(vote === "report" ? "What is the problem?" : "Wrong info, did not help, tone, other?")
          .setPlaceholder(vote === "report" ? "e.g. it gave the wrong number, or said something it should not" : "Optional")
          .setStyle(TextInputStyle.Paragraph)
          .setMaxLength(1000)
          .setRequired(vote === "report"),
      ),
    );
    await interaction.showModal(modal);
    return;
  }
  await submitFeedback(interaction, vote);
}

export async function handleFeedbackModal(interaction: ModalSubmitInteraction): Promise<void> {
  const m = MODAL_ID.exec(interaction.customId);
  if (!m || !interaction.isFromMessage()) return;
  const vote = m[1] as FeedbackVote;
  const reason = interaction.fields.getTextInputValue("reason") || "";
  await submitFeedback(interaction, vote, reason);
}
