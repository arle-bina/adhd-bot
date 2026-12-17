/**
 * Profile avatar border renderer for Discord profile cards.
 *
 * Mirrors the game's ProfileBorder styles (tinted static, animated glows,
 * metallic frames, legacy gradients, and seasonal winter holiday borders)
 * directly onto the node-canvas 2D context around a circular avatar.
 */

import type { CanvasRenderingContext2D } from "canvas";
import { alpha } from "./theme.js";

const DEFAULT_TINT = "#d4a24c";

function resolveTint(tintColor: string | null | undefined, partyAccent: string): string {
  if (tintColor && tintColor.startsWith("#") && tintColor.length === 7) {
    return tintColor;
  }
  return partyAccent || DEFAULT_TINT;
}

function drawRing(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  lineWidth: number,
  stroke: string | CanvasGradient,
  shadow?: { color: string; blur: number },
): void {
  ctx.save();
  if (shadow) {
    ctx.shadowColor = shadow.color;
    ctx.shadowBlur = shadow.blur;
  }
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lineWidth;
  ctx.stroke();
  ctx.restore();
}

function makeDiagonalGradient(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  stops: Array<[number, string]>,
): CanvasGradient {
  const grad = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
  for (const [offset, color] of stops) {
    grad.addColorStop(offset, color);
  }
  return grad;
}

function drawSegmentedRing(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  lineWidth: number,
  colors: readonly string[],
  segments: number,
): void {
  const step = (Math.PI * 2) / segments;
  for (let i = 0; i < segments; i++) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, radius, i * step, (i + 1) * step + 0.02);
    ctx.strokeStyle = colors[i % colors.length];
    ctx.lineWidth = lineWidth;
    ctx.stroke();
    ctx.restore();
  }
}

function drawOrbitDots(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  orbitRadius: number,
  dots: ReadonlyArray<{ angleDeg: number; color: string; glow: string; radius: number }>,
): void {
  for (const dot of dots) {
    const rad = (dot.angleDeg * Math.PI) / 180;
    const x = cx + Math.cos(rad) * orbitRadius;
    const y = cy + Math.sin(rad) * orbitRadius;
    ctx.save();
    ctx.shadowColor = dot.glow;
    ctx.shadowBlur = 7;
    ctx.beginPath();
    ctx.arc(x, y, dot.radius, 0, Math.PI * 2);
    ctx.fillStyle = dot.color;
    ctx.fill();
    ctx.restore();
  }
}

/**
 * Draw the player's equipped profile border around the circular avatar at
 * (cx, cy) with inner avatar radius r. Falls back to the default party ring
 * when borderKey is null or unrecognized.
 */
export function drawAvatarBorder(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  accent: string,
  borderKey?: string | null,
  tintColor?: string | null,
): void {
  if (!borderKey) {
    drawRing(ctx, cx, cy, r + 1.5, 3, accent);
    return;
  }

  const tint = resolveTint(tintColor, DEFAULT_TINT);

  switch (borderKey) {
    case "default-tint": {
      const grad = makeDiagonalGradient(ctx, cx, cy, r + 4, [
        [0, alpha(tint, 0.6)],
        [0.5, tint],
        [1, alpha(tint, 0.85)],
      ]);
      drawRing(ctx, cx, cy, r + 2.5, 5, grad);
      return;
    }

    case "party-sync": {
      const grad = makeDiagonalGradient(ctx, cx, cy, r + 4, [
        [0, alpha(accent, 0.6)],
        [0.5, accent],
        [1, alpha(accent, 0.85)],
      ]);
      drawRing(ctx, cx, cy, r + 2.5, 5, grad);
      return;
    }

    case "soft-glow":
    case "pulse": {
      const grad = makeDiagonalGradient(ctx, cx, cy, r + 4, [
        [0, alpha(tint, 0.45)],
        [1, alpha(tint, 0.95)],
      ]);
      drawRing(ctx, cx, cy, r + 2.5, 5, grad, { color: alpha(tint, 0.65), blur: 12 });
      return;
    }

    case "double-ring": {
      drawRing(ctx, cx, cy, r + 1.8, 3, alpha(tint, 0.95));
      drawRing(ctx, cx, cy, r + 5.8, 1.8, alpha(tint, 0.45));
      return;
    }

    case "etched-band": {
      drawSegmentedRing(ctx, cx, cy, r + 2.5, 5, [alpha(tint, 0.95), alpha(tint, 0.45)], 20);
      return;
    }

    case "comet": {
      drawRing(ctx, cx, cy, r + 2.5, 4.5, alpha(tint, 0.28), { color: alpha(tint, 0.35), blur: 10 });
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, r + 2.5, -Math.PI * 0.75, Math.PI * 0.05);
      ctx.strokeStyle = tint;
      ctx.lineWidth = 4.5;
      ctx.lineCap = "round";
      ctx.shadowColor = tint;
      ctx.shadowBlur = 10;
      ctx.stroke();
      ctx.restore();
      drawOrbitDots(ctx, cx, cy, r + 2.5, [
        { angleDeg: 10, color: "#ffffff", glow: tint, radius: 2.8 },
      ]);
      return;
    }

    case "signal-beacon":
    case "spotlight": {
      drawRing(ctx, cx, cy, r + 2.5, 4.5, alpha(tint, 0.25));
      drawSegmentedRing(
        ctx,
        cx,
        cy,
        r + 2.5,
        4.5,
        [alpha(tint, 0.95), alpha(tint, 0.15), alpha(tint, 0.55), alpha(tint, 0.15)],
        12,
      );
      drawRing(ctx, cx, cy, r + 5.6, 1, alpha(tint, 0.45));
      return;
    }

    case "aurora": {
      const grad = makeDiagonalGradient(ctx, cx, cy, r + 5, [
        [0, tint],
        [0.45, "#67e8f9"],
        [0.8, "#c4b5fd"],
        [1, tint],
      ]);
      drawRing(ctx, cx, cy, r + 2.8, 5.5, grad, { color: "rgba(103,232,249,0.5)", blur: 12 });
      return;
    }

    case "prism": {
      const grad = makeDiagonalGradient(ctx, cx, cy, r + 5, [
        [0, "#f97316"],
        [0.2, "#facc15"],
        [0.4, "#4ade80"],
        [0.6, "#38bdf8"],
        [0.8, "#a78bfa"],
        [1, "#f472b6"],
      ]);
      drawRing(ctx, cx, cy, r + 2.8, 5.5, grad, { color: "rgba(56,189,248,0.45)", blur: 12 });
      return;
    }

    case "ember-crown": {
      const grad = makeDiagonalGradient(ctx, cx, cy, r + 5, [
        [0, "#9a3412"],
        [0.4, "#fb923c"],
        [0.7, "#fbbf24"],
        [1, "#7c2d12"],
      ]);
      drawRing(ctx, cx, cy, r + 2.8, 5.5, grad, { color: "rgba(251,146,60,0.55)", blur: 12 });
      drawOrbitDots(ctx, cx, cy, r + 3, [
        { angleDeg: -90, color: "#fffbeb", glow: "#fb923c", radius: 2.3 },
        { angleDeg: 20, color: "#fde68a", glow: "#fb923c", radius: 1.9 },
        { angleDeg: 155, color: "#fed7aa", glow: "#f97316", radius: 1.9 },
      ]);
      return;
    }

    case "ion-storm": {
      const grad = makeDiagonalGradient(ctx, cx, cy, r + 5, [
        [0, "#1e3a8a"],
        [0.5, "#38bdf8"],
        [1, "#6366f1"],
      ]);
      drawRing(ctx, cx, cy, r + 2.8, 5.5, grad, { color: "rgba(56,189,248,0.55)", blur: 12 });
      drawSegmentedRing(
        ctx,
        cx,
        cy,
        r + 2.8,
        2,
        ["rgba(224,242,254,0.9)", "rgba(56,189,248,0.1)"],
        16,
      );
      return;
    }

    case "starlight": {
      drawRing(ctx, cx, cy, r + 2.5, 5, "#27272a", { color: "rgba(255,255,255,0.22)", blur: 10 });
      drawRing(ctx, cx, cy, r + 5.2, 1, "rgba(255,255,255,0.28)");
      drawOrbitDots(ctx, cx, cy, r + 2.8, [
        { angleDeg: -80, color: "#ffffff", glow: "#ffffff", radius: 2.2 },
        { angleDeg: -10, color: "#fef3c7", glow: "#fef3c7", radius: 1.8 },
        { angleDeg: 65, color: "#bfdbfe", glow: "#93c5fd", radius: 2.0 },
        { angleDeg: 150, color: "#ffffff", glow: "#ffffff", radius: 1.7 },
        { angleDeg: 215, color: "#fef3c7", glow: "#fef3c7", radius: 1.9 },
      ]);
      return;
    }

    case "picture-frame": {
      const grad = makeDiagonalGradient(ctx, cx, cy, r + 6, [
        [0, "#5b3210"],
        [0.25, "#e7c48d"],
        [0.5, "#603612"],
        [0.75, "#f3d3a2"],
        [1, "#6a3c16"],
      ]);
      drawRing(ctx, cx, cy, r + 3.2, 6.5, grad);
      drawRing(ctx, cx, cy, r + 0.8, 1.2, "rgba(255,255,255,0.25)");
      drawRing(ctx, cx, cy, r + 6.2, 1.2, "rgba(84,48,18,0.55)");
      return;
    }

    case "gallery-frame": {
      const grad = makeDiagonalGradient(ctx, cx, cy, r + 6, [
        [0, "#a16207"],
        [0.25, "#f8e7b8"],
        [0.5, "#fef3c7"],
        [0.75, "#b45309"],
        [1, "#7c2d12"],
      ]);
      drawRing(ctx, cx, cy, r + 3.2, 6.5, grad);
      drawRing(ctx, cx, cy, r + 0.8, 1.2, "rgba(255,255,255,0.35)");
      drawRing(ctx, cx, cy, r + 6.2, 1.2, "rgba(120,53,15,0.45)");
      return;
    }

    case "silver-frame": {
      const grad = makeDiagonalGradient(ctx, cx, cy, r + 6, [
        [0, "#475569"],
        [0.25, "#f8fafc"],
        [0.5, "#ffffff"],
        [0.75, "#94a3b8"],
        [1, "#334155"],
      ]);
      drawRing(ctx, cx, cy, r + 3.2, 6.5, grad);
      drawRing(ctx, cx, cy, r + 0.8, 1.2, "rgba(255,255,255,0.45)");
      return;
    }

    case "obsidian-frame": {
      const grad = makeDiagonalGradient(ctx, cx, cy, r + 6, [
        [0, "#020617"],
        [0.3, "#334155"],
        [0.55, "#64748b"],
        [0.8, "#1e293b"],
        [1, "#020617"],
      ]);
      drawRing(ctx, cx, cy, r + 3.2, 6.5, grad);
      drawRing(ctx, cx, cy, r + 6.2, 1, "rgba(226,232,240,0.22)");
      return;
    }

    case "gold-gradient": {
      const grad = makeDiagonalGradient(ctx, cx, cy, r + 4, [
        [0, "#fcd34d"],
        [0.5, "#fde68a"],
        [1, "#f59e0b"],
      ]);
      drawRing(ctx, cx, cy, r + 2.5, 5, grad);
      return;
    }

    case "silver-etched": {
      const grad = makeDiagonalGradient(ctx, cx, cy, r + 4, [
        [0, "#d1d5db"],
        [0.5, "#f8fafc"],
        [1, "#9ca3af"],
      ]);
      drawRing(ctx, cx, cy, r + 2.5, 5, grad);
      return;
    }

    case "platinum-shine": {
      const grad = makeDiagonalGradient(ctx, cx, cy, r + 4, [
        [0, "#e5e7eb"],
        [0.5, "#cbd5e1"],
        [1, "#a1a1aa"],
      ]);
      drawRing(ctx, cx, cy, r + 2.5, 5, grad);
      return;
    }

    case "crimson-gold": {
      const grad = makeDiagonalGradient(ctx, cx, cy, r + 4, [
        [0, "#991b1b"],
        [0.5, "#fbbf24"],
        [1, "#b91c1c"],
      ]);
      drawRing(ctx, cx, cy, r + 2.5, 5, grad);
      return;
    }

    case "midnight-purple": {
      const grad = makeDiagonalGradient(ctx, cx, cy, r + 4, [
        [0, "#312e81"],
        [0.5, "#7c3aed"],
        [1, "#db2777"],
      ]);
      drawRing(ctx, cx, cy, r + 2.5, 5, grad);
      return;
    }

    case "emerald-wave": {
      const grad = makeDiagonalGradient(ctx, cx, cy, r + 4, [
        [0, "#10b981"],
        [0.5, "#6ee7b7"],
        [1, "#047857"],
      ]);
      drawRing(ctx, cx, cy, r + 2.5, 5, grad);
      return;
    }

    case "cosmic-nebula": {
      const grad = makeDiagonalGradient(ctx, cx, cy, r + 4, [
        [0, "#0ea5e9"],
        [0.5, "#6366f1"],
        [1, "#ec4899"],
      ]);
      drawRing(ctx, cx, cy, r + 2.5, 5, grad);
      return;
    }

    // Seasonal Winter Holiday Borders
    case "winter-evergreen": {
      const grad = makeDiagonalGradient(ctx, cx, cy, r + 5, [
        [0, "#14532d"],
        [0.42, "#1d6f42"],
        [0.78, "#991b1b"],
        [1, "#14532d"],
      ]);
      drawRing(ctx, cx, cy, r + 2.8, 5.5, grad, { color: "rgba(22,101,52,0.45)", blur: 10 });
      drawRing(ctx, cx, cy, r + 5.6, 1, "rgba(240,253,244,0.35)");
      return;
    }

    case "frost-glass": {
      const grad = makeDiagonalGradient(ctx, cx, cy, r + 5, [
        [0, "#bae6fd"],
        [0.35, "#f8fafc"],
        [0.7, "#7dd3fc"],
        [1, "#e0f2fe"],
      ]);
      drawRing(ctx, cx, cy, r + 2.8, 5.5, grad, { color: "rgba(125,211,252,0.55)", blur: 12 });
      return;
    }

    case "holiday-gold": {
      const grad = makeDiagonalGradient(ctx, cx, cy, r + 5, [
        [0, "#9f1239"],
        [0.48, "#e6b84c"],
        [0.62, "#fef08a"],
        [1, "#881337"],
      ]);
      drawRing(ctx, cx, cy, r + 2.8, 5.5, grad, { color: "rgba(230,184,76,0.42)", blur: 10 });
      return;
    }

    case "holly-velvet": {
      drawSegmentedRing(ctx, cx, cy, r + 2.8, 5.5, ["#7f1d1d", "#14532d", "#b45309"], 18);
      drawRing(ctx, cx, cy, r + 5.6, 1, "rgba(254,243,199,0.32)");
      return;
    }

    case "candycane-stripe": {
      drawSegmentedRing(ctx, cx, cy, r + 2.8, 5.5, ["#dc2626", "#f8fafc"], 20);
      drawRing(ctx, cx, cy, r + 5.6, 1, "rgba(255,255,255,0.45)");
      return;
    }

    case "snowfall-glow": {
      const grad = makeDiagonalGradient(ctx, cx, cy, r + 5, [
        [0, "#0f172a"],
        [0.5, "#1d4ed8"],
        [1, "#0e7490"],
      ]);
      drawRing(ctx, cx, cy, r + 2.8, 5.5, grad, { color: "rgba(125,211,252,0.55)", blur: 12 });
      drawOrbitDots(ctx, cx, cy, r + 3, [
        { angleDeg: -90, color: "#ffffff", glow: "#bae6fd", radius: 2.3 },
        { angleDeg: -30, color: "#e0f2fe", glow: "#7dd3fc", radius: 1.8 },
        { angleDeg: 30, color: "#ffffff", glow: "#bae6fd", radius: 2.1 },
        { angleDeg: 90, color: "#f0f9ff", glow: "#bae6fd", radius: 2.0 },
        { angleDeg: 150, color: "#e0f2fe", glow: "#7dd3fc", radius: 1.9 },
        { angleDeg: 210, color: "#ffffff", glow: "#bae6fd", radius: 2.2 },
      ]);
      return;
    }

    case "twinkle-lights": {
      drawRing(ctx, cx, cy, r + 2.8, 5.5, "#1e293b", { color: "rgba(251,191,36,0.32)", blur: 10 });
      drawRing(ctx, cx, cy, r + 5.6, 1, "rgba(255,255,255,0.22)");
      drawOrbitDots(ctx, cx, cy, r + 3, [
        { angleDeg: -90, color: "#ef4444", glow: "#f87171", radius: 2.6 },
        { angleDeg: -30, color: "#22c55e", glow: "#4ade80", radius: 2.6 },
        { angleDeg: 30, color: "#fbbf24", glow: "#fde047", radius: 2.6 },
        { angleDeg: 90, color: "#38bdf8", glow: "#7dd3fc", radius: 2.6 },
        { angleDeg: 150, color: "#ef4444", glow: "#f87171", radius: 2.6 },
        { angleDeg: 210, color: "#fbbf24", glow: "#fde047", radius: 2.6 },
      ]);
      return;
    }

    case "gilded-wreath": {
      const grad = makeDiagonalGradient(ctx, cx, cy, r + 6, [
        [0, "#14532d"],
        [0.2, "#e6b84c"],
        [0.4, "#166534"],
        [0.55, "#fef3c7"],
        [0.72, "#991b1b"],
        [0.88, "#d4af37"],
        [1, "#14532d"],
      ]);
      drawRing(ctx, cx, cy, r + 3.2, 6.5, grad, { color: "rgba(212,175,55,0.4)", blur: 10 });
      drawRing(ctx, cx, cy, r + 0.8, 1.2, "rgba(254,243,199,0.45)");
      return;
    }

    case "northern-solstice": {
      const grad = makeDiagonalGradient(ctx, cx, cy, r + 6, [
        [0, "#10b981"],
        [0.35, "#38bdf8"],
        [0.7, "#fbbf24"],
        [1, "#166534"],
      ]);
      drawRing(ctx, cx, cy, r + 3, 6, grad, { color: "rgba(52,211,153,0.58)", blur: 14 });
      drawOrbitDots(ctx, cx, cy, r + 3.2, [
        { angleDeg: -90, color: "#fffbeb", glow: "#fde047", radius: 2.3 },
        { angleDeg: 0, color: "#a7f3d0", glow: "#34d399", radius: 2.1 },
        { angleDeg: 90, color: "#bae6fd", glow: "#38bdf8", radius: 2.1 },
        { angleDeg: 180, color: "#fffbeb", glow: "#fde047", radius: 2.1 },
      ]);
      return;
    }

    default: {
      drawRing(ctx, cx, cy, r + 1.5, 3, accent);
    }
  }
}
