export const GUESSING = "guessing";
export const REVEALED = "revealed";

const REMARK_POOLS = {
  perfect: [
    "Are you secretly cheating, or just terrifyingly precise?",
    "Perfect. The target should be asking you for advice.",
    "100. Calm down, this is supposed to be hard.",
  ],
  "near-perfect": [
    "So close it almost feels rude.",
    "You missed by a hair. A very expensive hair.",
    "Nearly perfect. The target is sweating.",
  ],
  excellent: [
    "Elite instincts. Mildly unsettling.",
    "That was smooth. Annoyingly smooth.",
    "Excellent read. You might be built for this.",
  ],
  strong: [
    "Solid hit. Respectfully annoying.",
    "That was clean enough to brag about.",
    "Strong score. You are in your estimation arc.",
  ],
  warm: [
    "Warm. Not hot, but definitely not frozen.",
    "You are circling greatness. Slowly.",
    "Decent attempt. Confidence is still allowed.",
  ],
  off: [
    "A little off. Eyeballing is a bold strategy.",
    "Not quite. The target filed a complaint.",
    "Close-ish. Depends how generous we are feeling.",
  ],
  far: [
    "Bold miss. Full commitment though.",
    "You were aiming in spirit, not in reality.",
    "That guess had a strong personality.",
  ],
  cold: [
    "That was not close enough. It was merely enough.",
    "Spectacular miss. The effort was inspirational.",
    "On the bright side, you found the wrong answer quickly.",
  ],
};

function pickRandom(list) {
  return list[Math.floor(Math.random() * list.length)];
}

export function clampScore(value) {
  return Math.max(0, Math.min(100, Math.round(value)));
}

export function getResultVisual(score) {
  if (score === 100) {
    return {
      tier: "perfect",
      scoreClass: "text-emerald-300",
      guessClass: "text-emerald-200",
      lineClass: "bg-emerald-300",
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
      label: "Far",
      remark: pickRandom(REMARK_POOLS.far),
    };
  }

  return {
    tier: "cold",
    scoreClass: "text-red-600",
    guessClass: "text-red-500",
    lineClass: "bg-red-600",
    label: "Way Off",
    remark: pickRandom(REMARK_POOLS.cold),
  };
}

export function createSliderTarget() {
  const candidate = Math.floor(Math.random() * 99) + 1;

  if (candidate === 50) {
    return createSliderTarget();
  }

  return candidate;
}

export function createAngleTarget() {
  return Math.floor(Math.random() * 360);
}

export function createTimeTargetSeconds() {
  return (Math.floor(Math.random() * 901) + 100) / 100;
}

export function createSizeTargetMultiplier() {
  return (Math.floor(Math.random() * 221) + 130) / 100;
}

export function shortestAngleDifference(a, b) {
  const raw = Math.abs(a - b) % 360;
  return raw > 180 ? 360 - raw : raw;
}

export function scoreFromTimeDifferenceMs(diffMs) {
  return clampScore(100 - diffMs / 30);
}

export function scoreFromScaleDifference(targetScale, actualScale) {
  const targetArea = targetScale * targetScale;
  const actualArea = actualScale * actualScale;
  const relativeError = Math.abs(actualArea - targetArea) / targetArea;
  return clampScore(100 - relativeError * 100);
}

export function formatSeconds(seconds) {
  return `${seconds.toFixed(2)}s`;
}
