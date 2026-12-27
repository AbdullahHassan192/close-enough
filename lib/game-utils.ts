import type {
  BalanceTarget,
  CenterTarget,
  ConsolidatedVisual,
  PourTarget,
  ResultTier,
  ResultVisual,
} from "./types";

export const GUESSING = "guessing";
export const REVEALED = "revealed";

const REMARK_POOLS: Record<ResultTier, string[]> = {
  perfect: [
    "Are you secretly cheating, or just terrifyingly precise?",
    "Perfect. The target should be asking you for advice.",
    "100. Calm down, this is supposed to be hard.",
    "You got it exactly right. Now do it with witnesses.",
    "Who brought a tape measure?",
    "Fine. You can say you meant to do that.",
    "I had a whole joke ready. Thanks for nothing.",
    "The replay is going straight to your group chat.",
  ],
  "near-perfect": [
    "So close it almost feels rude.",
    "You missed by a hair. A very expensive hair.",
    "Nearly perfect. The target is sweating.",
    "I’d round that up, but you’d get smug.",
    "That last little bit is going to bother you all day.",
    "A rounding error away from a much better screenshot.",
    "You can almost hear the 100 from here.",
    "A microscopic miss. Enormous personal consequences.",
  ],
  excellent: [
    "Elite instincts. Mildly unsettling.",
    "That was smooth. Annoyingly smooth.",
    "Excellent read. You might be built for this.",
    "Good enough to accuse someone else of cheating.",
    "You’ve earned one extremely casual ‘first try.’",
    "That looked suspiciously deliberate.",
    "Save this one for when your friends start talking.",
    "You can put the ruler back in the drawer.",
  ],
  strong: [
    "Solid hit. Respectfully annoying.",
    "That was clean enough to brag about.",
    "Strong score. You are in your estimation arc.",
    "You’re allowed a small victory lap. Walk it.",
    "That’s a fridge-worthy score. Bottom corner.",
    "Pretty good. Try to act like you’ve been here before.",
    "We’ll accept that with a raised eyebrow.",
    "You’ve earned the right to give questionable advice.",
  ],
  warm: [
    "Warm. Not hot, but definitely not frozen.",
    "You are circling greatness. Slowly.",
    "Decent attempt. Confidence is still allowed.",
    "You had the right idea for most of that.",
    "Close enough for hanging a picture. Maybe a small one.",
    "We can work with this. Bring an eraser.",
    "A perfectly respectable score to keep to yourself.",
    "You’re within shouting distance. Try shouting.",
  ],
  off: [
    "A little off. Eyeballing is a bold strategy.",
    "Not quite. The target filed a complaint.",
    "Close-ish. Depends how generous we are feeling.",
    "I see where you were going. Why there?",
    "The first draft is in. Let’s see the revision.",
    "We’ll call that a practice round. The score stays.",
    "You got the general area. Very general.",
    "Close enough for a weather forecast.",
  ],
  far: [
    "Bold miss. Full commitment though.",
    "You were aiming in spirit, not in reality.",
    "That guess had a strong personality.",
    "The target waved. You kept going.",
    "You left a lot of room for improvement. Open floor plan.",
    "Somewhere, a different target is thrilled.",
    "That’s one way to rule out a number.",
    "I’d love to see the working on that one.",
  ],
  cold: [
    "That was not close enough. It was merely enough.",
    "Spectacular miss. The effort was inspirational.",
    "On the bright side, you found the wrong answer quickly.",
    "The target is safe and well. Thanks for asking.",
    "Were you aiming at the other tab?",
    "Your guess has its own time zone.",
    "We sent a search party. They’re asking for directions.",
    "Quick, say you were testing the controls.",
  ],
};

function pickRandom(list: string[]): string {
  return list[Math.floor(Math.random() * list.length)];
}

export function clampScore(value: number): number {
  return Math.max(0, Math.min(100, Math.round(value)));
}

export interface DetailedResultVisual extends ResultVisual {
  label: string;
  lineClass: string;
  remark: string;
}

export function getResultVisual(score: number): DetailedResultVisual {
  if (score === 100) {
    return {
      tier: "perfect",
      scoreClass: "text-emerald-300",
      guessClass: "text-emerald-200",
      lineClass: "bg-emerald-300",
      borderClass: "border-emerald-400/40",
      badgeClass: "bg-emerald-500/20 text-emerald-300 border-emerald-500/40",
      tone: "perfect",
      hexColor: "#6ee7b7",
      label: "Perfect",
      remark: pickRandom(REMARK_POOLS.perfect),
    };
  }

  if (score >= 95) {
    return {
      tier: "near-perfect",
      scoreClass: "text-emerald-400",
      guessClass: "text-emerald-300",
      lineClass: "bg-emerald-400",
      borderClass: "border-emerald-500/40",
      badgeClass: "bg-emerald-500/20 text-emerald-400 border-emerald-500/40",
      tone: "near-perfect",
      hexColor: "#34d399",
      label: "Near Perfect",
      remark: pickRandom(REMARK_POOLS["near-perfect"]),
    };
  }

  if (score >= 90) {
    return {
      tier: "excellent",
      scoreClass: "text-lime-400",
      guessClass: "text-lime-300",
      lineClass: "bg-lime-400",
      borderClass: "border-lime-500/40",
      badgeClass: "bg-lime-500/20 text-lime-400 border-lime-500/40",
      tone: "excellent",
      hexColor: "#a3e635",
      label: "Excellent",
      remark: pickRandom(REMARK_POOLS.excellent),
    };
  }

  if (score >= 80) {
    return {
      tier: "strong",
      scoreClass: "text-amber-300",
      guessClass: "text-amber-200",
      lineClass: "bg-amber-300",
      borderClass: "border-amber-400/40",
      badgeClass: "bg-amber-500/20 text-amber-300 border-amber-500/40",
      tone: "strong",
      hexColor: "#fcd34d",
      label: "Strong",
      remark: pickRandom(REMARK_POOLS.strong),
    };
  }

  if (score >= 70) {
    return {
      tier: "warm",
      scoreClass: "text-orange-400",
      guessClass: "text-orange-300",
      lineClass: "bg-orange-400",
      borderClass: "border-orange-500/40",
      badgeClass: "bg-orange-500/20 text-orange-400 border-orange-500/40",
      tone: "warm",
      hexColor: "#fb923c",
      label: "Warm",
      remark: pickRandom(REMARK_POOLS.warm),
    };
  }

  if (score >= 60) {
    return {
      tier: "off",
      scoreClass: "text-orange-500",
      guessClass: "text-orange-400",
      lineClass: "bg-orange-500",
      borderClass: "border-orange-600/40",
      badgeClass: "bg-orange-600/20 text-orange-500 border-orange-600/40",
      tone: "off",
      hexColor: "#f97316",
      label: "Off",
      remark: pickRandom(REMARK_POOLS.off),
    };
  }

  if (score >= 45) {
    return {
      tier: "far",
      scoreClass: "text-red-500",
      guessClass: "text-red-400",
      lineClass: "bg-red-500",
      borderClass: "border-red-500/40",
      badgeClass: "bg-red-500/20 text-red-400 border-red-500/40",
      tone: "far",
      hexColor: "#ef4444",
      label: "Far",
      remark: pickRandom(REMARK_POOLS.far),
    };
  }

  return {
    tier: "cold",
    scoreClass: "text-red-600",
    guessClass: "text-red-500",
    lineClass: "bg-red-600",
    borderClass: "border-red-600/40",
    badgeClass: "bg-red-600/20 text-red-500 border-red-600/40",
    tone: "cold",
    hexColor: "#dc2626",
    label: "Way Off",
    remark: pickRandom(REMARK_POOLS.cold),
  };
}

const CONSOLIDATED_REMARK_POOLS: Record<ResultTier, string[]> = {
  perfect: [
    "Perfect average? We’re checking the security footage.",
    "Flawless run. The algorithm is filing a restraining order.",
    "100 average. Go outside. Touch grass. You've won everything.",
    "Full marks. We’ve run out of things to blame.",
    "Your average needs a trophy and a background check.",
    "There goes the rematch invitation.",
    "Please leave a little accuracy for the next player.",
    "Statistically annoying. Personally impressive.",
  ],
  "near-perfect": [
    "Almost surgical precision across the board. Mildly terrifying.",
    "Near-perfect average. You were built for meaningless browser games.",
    "So close to perfect it's actually more impressive that you missed.",
    "You’ll remember the missing points longer than the rest.",
    "So close to a clean sweep. Who left those crumbs?",
    "Even your mistakes were tiny and irritating.",
    "You can stop asking if we round up.",
    "That score is going to cost you one more game.",
  ],
  excellent: [
    "Consistently excellent. Your estimation cortex is firing on all cylinders.",
    "Barely a scratch. You might be overqualified for this.",
    "Elite average. The kind that makes other players quietly close the tab.",
    "A very good time to pretend you barely tried.",
    "The leaderboard just got a little less friendly.",
    "You made a habit of being right. Dangerous.",
    "An excellent average and a terrible day for your rivals.",
    "You’re going to be insufferable about this, aren’t you?",
  ],
  strong: [
    "Solid across the board. Not flashy, but deeply respectable.",
    "Strong showing. You estimated with your whole chest.",
    "Consistent and clean. The kind of performance that ages well.",
    "A good run. Keep the screenshot, crop the details.",
    "That average will hold up in friendly company.",
    "You’ve got a system. We’re surprised too.",
    "A solid case for trusting your gut occasionally.",
    "You can brag a little. Indoor voice.",
  ],
  warm: [
    "Warm overall. You circled greatness but never quite committed.",
    "Decent average. Not embarrassing, but don't frame the certificate.",
    "You were in the neighborhood. Just never found the house.",
    "Enough good guesses to keep the dream alive.",
    "Your average has potential. It keeps mentioning it.",
    "Good enough to play again with unjustified confidence.",
    "There’s a decent score in there trying to get out.",
    "I’d give it a polite little clap.",
  ],
  off: [
    "A little off across the board. Consistency, just not the good kind.",
    "Your average filed a noise complaint. Too many misses.",
    "A whole game of 'almost.' Participation energy was immaculate though.",
    "The highlights reel will be short.",
    "A few loose ends. Most of them were guesses.",
    "At least the average softened the blow.",
    "You got your money’s worth out of the word ‘roughly.’",
    "Your instincts would like a second opinion.",
  ],
  far: [
    "Bold guesses across the board. Confidence was never the issue.",
    "You estimated with spirit, not with accuracy. Respect.",
    "Full marks for personality. Accuracy took the day off.",
    "We checked the arithmetic. That made it worse.",
    "Your best guess deserves better company.",
    "An ambitious collection of alternative answers.",
    "The average tried to help. It really did.",
    "Maybe give the gut a day off.",
  ],
  cold: [
    "Consistently wrong. At least you're committed to the bit.",
    "So many ways to miss. You should teach a class.",
    "Spectacular average. The wrong kind of spectacular, but spectacular.",
    "You’ve made the next personal best very achievable.",
    "Good news. Nobody was recording. Probably.",
    "The scoreboard would like a quiet word.",
    "Your guesses have agreed to see other targets.",
    "Let’s clear the board before anyone walks in.",
  ],
};

export interface DetailedConsolidatedVisual extends ConsolidatedVisual {
  label: string;
  lineClass: string;
  remark: string;
}

export function getConsolidatedVisual(averageScore: number): DetailedConsolidatedVisual {
  const score = Math.round(averageScore);

  if (score === 100) {
    return {
      scoreClass: "text-emerald-300",
      badgeClass: "bg-emerald-500/20 text-emerald-300 border-emerald-500/40",
      lineClass: "bg-emerald-300",
      tone: "perfect",
      hexColor: "#6ee7b7",
      label: "Perfect",
      remark: pickRandom(CONSOLIDATED_REMARK_POOLS.perfect),
    };
  }

  if (score >= 95) {
    return {
      scoreClass: "text-emerald-400",
      badgeClass: "bg-emerald-500/20 text-emerald-400 border-emerald-500/40",
      lineClass: "bg-emerald-400",
      tone: "near-perfect",
      hexColor: "#34d399",
      label: "Near Perfect",
      remark: pickRandom(CONSOLIDATED_REMARK_POOLS["near-perfect"]),
    };
  }

  if (score >= 90) {
    return {
      scoreClass: "text-lime-400",
      badgeClass: "bg-lime-500/20 text-lime-400 border-lime-500/40",
      lineClass: "bg-lime-400",
      tone: "excellent",
      hexColor: "#a3e635",
      label: "Excellent",
      remark: pickRandom(CONSOLIDATED_REMARK_POOLS.excellent),
    };
  }

  if (score >= 80) {
    return {
      scoreClass: "text-amber-300",
      badgeClass: "bg-amber-500/20 text-amber-300 border-amber-500/40",
      lineClass: "bg-amber-300",
      tone: "strong",
      hexColor: "#fcd34d",
      label: "Strong",
      remark: pickRandom(CONSOLIDATED_REMARK_POOLS.strong),
    };
  }

  if (score >= 70) {
    return {
      scoreClass: "text-orange-400",
      badgeClass: "bg-orange-500/20 text-orange-400 border-orange-500/40",
      lineClass: "bg-orange-400",
      tone: "warm",
      hexColor: "#fb923c",
      label: "Warm",
      remark: pickRandom(CONSOLIDATED_REMARK_POOLS.warm),
    };
  }

  if (score >= 60) {
    return {
      scoreClass: "text-orange-500",
      badgeClass: "bg-orange-600/20 text-orange-500 border-orange-600/40",
      lineClass: "bg-orange-500",
      tone: "off",
      hexColor: "#f97316",
      label: "Off",
      remark: pickRandom(CONSOLIDATED_REMARK_POOLS.off),
    };
  }

  if (score >= 45) {
    return {
      scoreClass: "text-red-500",
      badgeClass: "bg-red-500/20 text-red-400 border-red-500/40",
      lineClass: "bg-red-500",
      tone: "far",
      hexColor: "#ef4444",
      label: "Far",
      remark: pickRandom(CONSOLIDATED_REMARK_POOLS.far),
    };
  }

  return {
    scoreClass: "text-red-600",
    badgeClass: "bg-red-600/20 text-red-500 border-red-600/40",
    lineClass: "bg-red-600",
    tone: "cold",
    hexColor: "#dc2626",
    label: "Way Off",
    remark: pickRandom(CONSOLIDATED_REMARK_POOLS.cold),
  };
}

export function createSliderTarget(): number {
  const candidate = Math.floor(Math.random() * 99) + 1;

  if (candidate === 50) {
    return createSliderTarget();
  }

  return candidate;
}

export function createAngleTarget(): number {
  return Math.floor(Math.random() * 360);
}

export function createTimeTargetSeconds(): number {
  return (Math.floor(Math.random() * 901) + 100) / 100;
}

export function createSizeTargetMultiplier(): number {
  return (Math.floor(Math.random() * 221) + 130) / 100;
}

export function createBalanceWeightTarget(): BalanceTarget {
  const dLeft = 80; // fixed left distance
  let mLeft = Math.floor(Math.random() * 50) + 30;
  let mRight = Math.floor(Math.random() * 50) + 30;
  let targetDRight = (mLeft * dLeft) / mRight;

  while (targetDRight < 25 || targetDRight > 85 || Math.abs(mLeft - mRight) < 8) {
    mLeft = Math.floor(Math.random() * 50) + 30;
    mRight = Math.floor(Math.random() * 50) + 30;
    targetDRight = (mLeft * dLeft) / mRight;
  }

  return { mLeft, mRight, dLeft, targetDRight };
}

export function calculatePolygonCentroid(points: [number, number][]): { cx: number; cy: number; area: number } {
  let area = 0;
  let cx = 0;
  let cy = 0;
  const n = points.length;

  for (let i = 0; i < n; i++) {
    const p1 = points[i];
    const p2 = points[(i + 1) % n];
    const cross = p1[0] * p2[1] - p2[0] * p1[1];
    area += cross;
    cx += (p1[0] + p2[0]) * cross;
    cy += (p1[1] + p2[1]) * cross;
  }

  area /= 2;

  // Fallback to arithmetic mean if polygon area is degenerate/near zero or values are invalid
  if (Math.abs(area) < 50 || !isFinite(cx) || !isFinite(cy)) {
    let sumX = 0;
    let sumY = 0;
    for (let i = 0; i < n; i++) {
      sumX += points[i][0];
      sumY += points[i][1];
    }
    const avgX = Math.round((sumX / n) * 10) / 10;
    const avgY = Math.round((sumY / n) * 10) / 10;
    return { cx: avgX, cy: avgY, area: Math.abs(area) };
  }

  cx /= 6 * area;
  cy /= 6 * area;

  if (!isFinite(cx) || !isFinite(cy)) {
    let sumX = 0;
    let sumY = 0;
    for (let i = 0; i < n; i++) {
      sumX += points[i][0];
      sumY += points[i][1];
    }
    cx = sumX / n;
    cy = sumY / n;
  }

  return { cx: Math.round(cx * 10) / 10, cy: Math.round(cy * 10) / 10, area: Math.abs(area) };
}

function rotatePoints(points: [number, number][], cx: number, cy: number, angleRad: number): [number, number][] {
  const cos = Math.cos(angleRad);
  const sin = Math.sin(angleRad);
  return points.map(([x, y]) => {
    const dx = x - cx;
    const dy = y - cy;
    return [
      Math.round(cx + dx * cos - dy * sin),
      Math.round(cy + dx * sin + dy * cos),
    ];
  });
}

export interface DetailedCenterTarget extends CenterTarget {
  points: [number, number][];
  cx: number;
  cy: number;
  size: number;
}

function generateSingleCenterShape(size: number): DetailedCenterTarget {
  const shapeType = Math.floor(Math.random() * 14);
  const center = size / 2;
  const rotAngle = Math.random() * Math.PI * 2;
  let points: [number, number][] = [];

  if (shapeType === 0) {
    // Dynamic Irregular N-Gon (3 to 9 sides)
    const numVerts = Math.floor(Math.random() * 7) + 3;
    const angleStep = (Math.PI * 2) / numVerts;

    for (let i = 0; i < numVerts; i++) {
      const angle = i * angleStep + (Math.random() * 0.35 - 0.175);
      const r = 40 + Math.random() * 55;
      const x = Math.round(center + r * Math.cos(angle));
      const y = Math.round(center + r * Math.sin(angle));
      points.push([x, y]);
    }
  } else if (shapeType === 1) {
    // Dynamic Starburst (3 to 8 points)
    const numPoints = Math.floor(Math.random() * 6) + 3;
    const angleStep = Math.PI / numPoints;
    const rOuterBase = 70 + Math.random() * 20;
    const rInnerBase = 25 + Math.random() * 20;

    for (let i = 0; i < numPoints * 2; i++) {
      const isOuter = i % 2 === 0;
      const r = isOuter ? rOuterBase + (Math.random() * 16 - 8) : rInnerBase + (Math.random() * 12 - 6);
      const angle = i * angleStep + (Math.random() * 0.12 - 0.06);
      const x = Math.round(center + r * Math.cos(angle));
      const y = Math.round(center + r * Math.sin(angle));
      points.push([x, y]);
    }
  } else if (shapeType === 2) {
    // Dynamic Architectural Block (L, T, or U-Channel)
    const blockKind = Math.floor(Math.random() * 3);
    const w = 110 + Math.random() * 30;
    const h = 110 + Math.random() * 30;
    const t = 35 + Math.random() * 20;
    const ox = center - w / 2;
    const oy = center - h / 2;

    if (blockKind === 0) {
      // L-shape
      points = [
        [ox, oy],
        [ox + w, oy],
        [ox + w, oy + t],
        [ox + t, oy + t],
        [ox + t, oy + h],
        [ox, oy + h],
      ];
    } else if (blockKind === 1) {
      // T-shape
      points = [
        [ox, oy],
        [ox + w, oy],
        [ox + w, oy + t],
        [ox + (w + t) / 2, oy + t],
        [ox + (w + t) / 2, oy + h],
        [ox + (w - t) / 2, oy + h],
        [ox + (w - t) / 2, oy + t],
        [ox, oy + t],
      ];
    } else {
      // U-channel
      points = [
        [ox, oy],
        [ox + t, oy],
        [ox + t, oy + h - t],
        [ox + w - t, oy + h - t],
        [ox + w - t, oy],
        [ox + w, oy],
        [ox + w, oy + h],
        [ox, oy + h],
      ];
    }
  } else if (shapeType === 3) {
    // Dynamic Asymmetric Triangle
    const a1 = Math.random() * 1.5;
    const a2 = a1 + 1.8 + Math.random() * 1.2;
    const a3 = a2 + 1.8 + Math.random() * 1.2;
    const r1 = 45 + Math.random() * 50;
    const r2 = 45 + Math.random() * 50;
    const r3 = 45 + Math.random() * 50;

    points = [
      [Math.round(center + r1 * Math.cos(a1)), Math.round(center + r1 * Math.sin(a1))],
      [Math.round(center + r2 * Math.cos(a2)), Math.round(center + r2 * Math.sin(a2))],
      [Math.round(center + r3 * Math.cos(a3)), Math.round(center + r3 * Math.sin(a3))],
    ];
  } else if (shapeType === 4) {
    // Arrowhead / Stealth Wing
    const length = 80 + Math.random() * 18;
    const wingSpan = 70 + Math.random() * 20;
    const notchDepth = 25 + Math.random() * 20;

    points = [
      [center, center - length],
      [center + wingSpan, center + length - 20],
      [center, center + length - 20 - notchDepth],
      [center - wingSpan, center + length - 20],
    ];
  } else if (shapeType === 5) {
    // Crescent / Moon arc shape
    const outerR = 75 + Math.random() * 20;
    const innerR = 45 + Math.random() * 15;
    const shiftX = 15 + Math.random() * 15;
    const steps = 6;

    for (let i = 0; i <= steps; i++) {
      const a = -Math.PI / 2 + (Math.PI * i) / steps;
      points.push([Math.round(center + outerR * Math.cos(a)), Math.round(center + outerR * Math.sin(a))]);
    }
    for (let i = steps; i >= 0; i--) {
      const a = -Math.PI / 2 + (Math.PI * i) / steps;
      points.push([Math.round(center + shiftX + innerR * Math.cos(a)), Math.round(center + innerR * Math.sin(a))]);
    }
  } else if (shapeType === 6) {
    // Hourglass / Dumbbell
    const topW = 65 + Math.random() * 25;
    const botW = 65 + Math.random() * 25;
    const waistW = 20 + Math.random() * 15;
    const h = 75 + Math.random() * 18;

    points = [
      [center - topW / 2, center - h],
      [center + topW / 2, center - h],
      [center + waistW / 2, center],
      [center + botW / 2, center + h],
      [center - botW / 2, center + h],
      [center - waistW / 2, center],
    ];
  } else if (shapeType === 7) {
    // Plus / Cross Badge (12 Vertices)
    const armL = 65 + Math.random() * 20;
    const armW = 25 + Math.random() * 15;
    const c = center;

    points = [
      [c - armW / 2, c - armL],
      [c + armW / 2, c - armL],
      [c + armW / 2, c - armW / 2],
      [c + armL, c - armW / 2],
      [c + armL, c + armW / 2],
      [c + armW / 2, c + armW / 2],
      [c + armW / 2, c + armL],
      [c - armW / 2, c + armL],
      [c - armW / 2, c + armW / 2],
      [c - armL, c + armW / 2],
      [c - armL, c - armW / 2],
      [c - armW / 2, c - armW / 2],
    ];
  } else if (shapeType === 8) {
    // Spiral Hook / Arc
    const rStart = 75 + Math.random() * 15;
    const rEnd = 30 + Math.random() * 10;
    const thickness = 22 + Math.random() * 12;
    const steps = 5;

    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const angle = -Math.PI / 3 + t * (Math.PI * 1.3);
      const r = rStart - t * (rStart - rEnd);
      points.push([Math.round(center + r * Math.cos(angle)), Math.round(center + r * Math.sin(angle))]);
    }
    for (let i = steps; i >= 0; i--) {
      const t = i / steps;
      const angle = -Math.PI / 3 + t * (Math.PI * 1.3);
      const r = Math.max(15, rStart - t * (rStart - rEnd) - thickness);
      points.push([Math.round(center + r * Math.cos(angle)), Math.round(center + r * Math.sin(angle))]);
    }
  } else if (shapeType === 9) {
    // Lightning Bolt / Zig-Zag
    const w = 45 + Math.random() * 20;
    const h = 75 + Math.random() * 20;

    points = [
      [center - w / 2, center - h],
      [center + w / 2 + 10, center - h],
      [center - 5, center - 10],
      [center + w / 2, center - 10],
      [center - w / 2 - 10, center + h],
      [center + 5, center + 10],
      [center - w / 2, center + 10],
    ];
  } else if (shapeType === 10) {
    // Organic Wavy Amoeba / Blob
    const numLobs = 5;
    const steps = numLobs * 2;
    const angleStep = (Math.PI * 2) / steps;
    const rBase = 50 + Math.random() * 15;
    const amp = 18 + Math.random() * 15;

    for (let i = 0; i < steps; i++) {
      const angle = i * angleStep;
      const r = rBase + (i % 2 === 0 ? amp : -amp * 0.6) + (Math.random() * 8 - 4);
      points.push([Math.round(center + r * Math.cos(angle)), Math.round(center + r * Math.sin(angle))]);
    }
  } else if (shapeType === 11) {
    // Double Chevron / V-Badge
    const w = 80 + Math.random() * 20;
    const h = 70 + Math.random() * 20;
    const vDepth = 30 + Math.random() * 15;

    points = [
      [center - w / 2, center - h / 2],
      [center, center - h / 2 + vDepth],
      [center + w / 2, center - h / 2],
      [center + w / 2, center + h / 2],
      [center, center + h / 2 + vDepth],
      [center - w / 2, center + h / 2],
    ];
  } else if (shapeType === 12) {
    // Mushroom / Keyhole
    const capR = 45 + Math.random() * 15;
    const stemW = 30 + Math.random() * 15;
    const stemH = 45 + Math.random() * 15;
    const stepsCap = 4;

    for (let i = 0; i <= stepsCap; i++) {
      const a = Math.PI + (Math.PI * i) / stepsCap;
      points.push([Math.round(center + capR * Math.cos(a)), Math.round(center - 10 + capR * Math.sin(a))]);
    }
    points.push([center + stemW / 2, center - 10]);
    points.push([center + stemW / 2, center - 10 + stemH]);
    points.push([center - stemW / 2, center - 10 + stemH]);
    points.push([center - stemW / 2, center - 10]);
  } else {
    // Asymmetric Trapezoid / Slanted Quad
    const topW = 35 + Math.random() * 50;
    const botW = 90 + Math.random() * 35;
    const h = 70 + Math.random() * 25;
    const slant = Math.random() * 30 - 15;

    points = [
      [center - topW / 2 + slant, center - h],
      [center + topW / 2 + slant, center - h],
      [center + botW / 2, center + h],
      [center - botW / 2, center + h],
    ];
  }

  // Rotate points for extra randomness
  points = rotatePoints(points, center, center, rotAngle);
  const centroid = calculatePolygonCentroid(points);
  return {
    points,
    cx: centroid.cx,
    cy: centroid.cy,
    targetX: centroid.cx,
    targetY: centroid.cy,
    size,
  };
}

function fitAndCenterTarget(
  target: DetailedCenterTarget,
  size: number,
  minCentroidMargin: number,
  maxCentroidMargin: number,
  minPointMargin: number,
  maxPointMargin: number
): DetailedCenterTarget {
  let { points, cx, cy } = target;
  const center = size / 2;

  // 1. Shift points so centroid moves to center if out of centroid margin
  if (cx < minCentroidMargin || cx > maxCentroidMargin || cy < minCentroidMargin || cy > maxCentroidMargin) {
    const shiftX = center - cx;
    const shiftY = center - cy;
    points = points.map(([px, py]) => [Math.round(px + shiftX), Math.round(py + shiftY)]);
  }

  // 2. Scale points relative to center if any point is out of point margin
  const minX = Math.min(...points.map((p) => p[0]));
  const maxX = Math.max(...points.map((p) => p[0]));
  const minY = Math.min(...points.map((p) => p[1]));
  const maxY = Math.max(...points.map((p) => p[1]));

  if (minX < minPointMargin || maxX > maxPointMargin || minY < minPointMargin || maxY > maxPointMargin) {
    const scaleX = Math.min(1, (center - minPointMargin) / Math.max(1, center - minX), (maxPointMargin - center) / Math.max(1, maxX - center));
    const scaleY = Math.min(1, (center - minPointMargin) / Math.max(1, center - minY), (maxPointMargin - center) / Math.max(1, maxY - center));
    const scale = Math.min(scaleX, scaleY);

    points = points.map(([px, py]) => [
      Math.round(center + (px - center) * scale),
      Math.round(center + (py - center) * scale),
    ]);
  }

  const newCentroid = calculatePolygonCentroid(points);
  return {
    points,
    cx: newCentroid.cx,
    cy: newCentroid.cy,
    targetX: newCentroid.cx,
    targetY: newCentroid.cy,
    size,
  };
}

export function createCenterTarget(): DetailedCenterTarget {
  const size = 260; // SVG viewBox size
  const minCentroidMargin = 35;
  const maxCentroidMargin = size - 35; // 225
  const minPointMargin = 15;
  const maxPointMargin = size - 15; // 245

  for (let attempt = 0; attempt < 50; attempt++) {
    const target = generateSingleCenterShape(size);
    const { points, cx, cy } = target;

    if (cx < minCentroidMargin || cx > maxCentroidMargin || cy < minCentroidMargin || cy > maxCentroidMargin) {
      continue;
    }

    const allPointsInBounds = points.every(
      ([px, py]) => px >= minPointMargin && px <= maxPointMargin && py >= minPointMargin && py <= maxPointMargin
    );

    if (allPointsInBounds) {
      return target;
    }
  }

  // Fallback: center and fit shape mathematically
  const fallback = generateSingleCenterShape(size);
  return fitAndCenterTarget(fallback, size, minCentroidMargin, maxCentroidMargin, minPointMargin, maxPointMargin);
}

export function createPourTarget(): PourTarget {
  const capacities = [400, 500, 600, 750, 800, 1000, 1200];
  const capacity = capacities[Math.floor(Math.random() * capacities.length)];

  // Random target volume between 22% and 85% of capacity
  const targetPct = 0.22 + Math.random() * 0.63;
  const targetVolume = Math.round((capacity * targetPct) / 10) * 10;

  // Random container shape style: 0 = Beaker, 1 = Conical Flask, 2 = Tall Cylinder
  const containerStyle = Math.floor(Math.random() * 3);

  return { capacity, targetVolume, containerStyle };
}

export function scoreFromPourDifference(targetVol: number, actualVol: number, capacity: number): number {
  const error = Math.abs(actualVol - targetVol);
  const errorPct = (error / capacity) * 100;
  return clampScore(100 - errorPct * 2.5);
}

export function shortestAngleDifference(a: number, b: number): number {
  const raw = Math.abs(a - b) % 360;
  return raw > 180 ? 360 - raw : raw;
}

export function scoreFromTimeDifferenceMs(diffMs: number): number {
  return clampScore(100 - diffMs / 30);
}

export function scoreFromScaleDifference(targetScale: number, actualScale: number): number {
  const targetArea = targetScale * targetScale;
  const actualArea = actualScale * actualScale;
  const relativeError = Math.abs(actualArea - targetArea) / targetArea;
  return clampScore(100 - relativeError * 100);
}

export function formatSeconds(seconds: number): string {
  return `${seconds.toFixed(2)}s`;
}
