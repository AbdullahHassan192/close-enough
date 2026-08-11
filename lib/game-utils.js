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
    hexColor: "#dc2626",
    label: "Way Off",
    remark: pickRandom(REMARK_POOLS.cold),
  };
}

const CONSOLIDATED_REMARK_POOLS = {
  perfect: [
    "Three perfects? Are you even human, or just vibes in a trench coat?",
    "Flawless run. The algorithm is filing a restraining order.",
    "100 average. Go outside. Touch grass. You've won everything.",
  ],
  "near-perfect": [
    "Almost surgical precision across the board. Mildly terrifying.",
    "Near-perfect average. You were built for meaningless browser games.",
    "So close to perfect it's actually more impressive that you missed.",
  ],
  excellent: [
    "Consistently excellent. Your estimation cortex is firing on all cylinders.",
    "Three rounds, barely a scratch. You might be overqualified for this.",
    "Elite average. The kind that makes other players quietly close the tab.",
  ],
  strong: [
    "Solid across the board. Not flashy, but deeply respectable.",
    "Strong showing. You estimated with your whole chest.",
    "Consistent and clean. The kind of performance that ages well.",
  ],
  warm: [
    "Warm overall. You circled greatness but never quite committed.",
    "Decent average. Not embarrassing, but don't frame the certificate.",
    "You were in the neighborhood. Just never found the house.",
  ],
  off: [
    "A little off across three rounds. Consistency, just not the good kind.",
    "Your average filed a noise complaint. Too many misses.",
    "Three rounds of 'almost.' Participation energy was immaculate though.",
  ],
  far: [
    "Bold guesses across the board. Confidence was never the issue.",
    "You estimated with spirit, not with accuracy. Respect.",
    "Three rounds of strong personality. Zero rounds of strong accuracy.",
  ],
  cold: [
    "Consistently wrong. At least you're committed to the bit.",
    "Three rounds and you found new ways to miss each time. Innovative.",
    "Spectacular average. The wrong kind of spectacular, but spectacular.",
  ],
};

export function getConsolidatedVisual(averageScore) {
  const score = Math.round(averageScore);

  if (score === 100) {
    return {
      tier: "perfect",
      scoreClass: "text-emerald-300",
      lineClass: "bg-emerald-300",
      hexColor: "#6ee7b7",
      label: "Perfect",
      remark: pickRandom(CONSOLIDATED_REMARK_POOLS.perfect),
    };
  }

  if (score >= 95) {
    return {
      tier: "near-perfect",
      scoreClass: "text-emerald-400",
      lineClass: "bg-emerald-400",
      hexColor: "#34d399",
      label: "Near Perfect",
      remark: pickRandom(CONSOLIDATED_REMARK_POOLS["near-perfect"]),
    };
  }

  if (score >= 90) {
    return {
      tier: "excellent",
      scoreClass: "text-lime-400",
      lineClass: "bg-lime-400",
      hexColor: "#a3e635",
      label: "Excellent",
      remark: pickRandom(CONSOLIDATED_REMARK_POOLS.excellent),
    };
  }

  if (score >= 80) {
    return {
      tier: "strong",
      scoreClass: "text-amber-300",
      lineClass: "bg-amber-300",
      hexColor: "#fcd34d",
      label: "Strong",
      remark: pickRandom(CONSOLIDATED_REMARK_POOLS.strong),
    };
  }

  if (score >= 70) {
    return {
      tier: "warm",
      scoreClass: "text-orange-400",
      lineClass: "bg-orange-400",
      hexColor: "#fb923c",
      label: "Warm",
      remark: pickRandom(CONSOLIDATED_REMARK_POOLS.warm),
    };
  }

  if (score >= 60) {
    return {
      tier: "off",
      scoreClass: "text-orange-500",
      lineClass: "bg-orange-500",
      hexColor: "#f97316",
      label: "Off",
      remark: pickRandom(CONSOLIDATED_REMARK_POOLS.off),
    };
  }

  if (score >= 45) {
    return {
      tier: "far",
      scoreClass: "text-red-500",
      lineClass: "bg-red-500",
      hexColor: "#ef4444",
      label: "Far",
      remark: pickRandom(CONSOLIDATED_REMARK_POOLS.far),
    };
  }

  return {
    tier: "cold",
    scoreClass: "text-red-600",
    lineClass: "bg-red-600",
    hexColor: "#dc2626",
    label: "Way Off",
    remark: pickRandom(CONSOLIDATED_REMARK_POOLS.cold),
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

export function createBalancePivotTarget() {
  // Generate random left mass between 20 and 80 (excluding ~50 for interest)
  let mLeft = Math.floor(Math.random() * 61) + 20;
  while (Math.abs(mLeft - 50) < 10) {
    mLeft = Math.floor(Math.random() * 61) + 20;
  }
  const mRight = 100 - mLeft;
  // Fulcrum percentage from left: mLeft * x = mRight * (100 - x) => x = mRight / (mLeft + mRight) * 100
  const targetX = (mRight / (mLeft + mRight)) * 100;
  return { mLeft, mRight, targetX };
}

export function createBalanceWeightTarget() {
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

export function calculatePolygonCentroid(points) {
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
  cx /= 6 * area;
  cy /= 6 * area;

  return { cx: Math.round(cx * 10) / 10, cy: Math.round(cy * 10) / 10, area: Math.abs(area) };
}

function rotatePoints(points, cx, cy, angleRad) {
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

export function createCenterTarget() {
  const shapeType = Math.floor(Math.random() * 8);
  const size = 260; // SVG viewBox size
  const center = size / 2;
  const rotAngle = Math.random() * Math.PI * 2;
  let points = [];

  if (shapeType === 0) {
    // Dynamic Irregular N-Gon (3 to 9 sides)
    const numVerts = Math.floor(Math.random() * 7) + 3;
    const angleStep = (Math.PI * 2) / numVerts;

    for (let i = 0; i < numVerts; i++) {
      const angle = i * angleStep + (Math.random() * 0.35 - 0.175);
      const r = 45 + Math.random() * 65;
      const x = Math.round(center + r * Math.cos(angle));
      const y = Math.round(center + r * Math.sin(angle));
      points.push([x, y]);
    }
  } else if (shapeType === 1) {
    // Dynamic Starburst (3 to 8 points)
    const numPoints = Math.floor(Math.random() * 6) + 3;
    const angleStep = Math.PI / numPoints;
    const rOuterBase = 85 + Math.random() * 25;
    const rInnerBase = 25 + Math.random() * 30;

    for (let i = 0; i < numPoints * 2; i++) {
      const isOuter = i % 2 === 0;
      const r = isOuter ? rOuterBase + (Math.random() * 20 - 10) : rInnerBase + (Math.random() * 15 - 7);
      const angle = i * angleStep + (Math.random() * 0.12 - 0.06);
      const x = Math.round(center + r * Math.cos(angle));
      const y = Math.round(center + r * Math.sin(angle));
      points.push([x, y]);
    }
  } else if (shapeType === 2) {
    // Dynamic Architectural Block (L, T, or Cross)
    const blockKind = Math.floor(Math.random() * 3);
    const w = 130 + Math.random() * 35;
    const h = 130 + Math.random() * 35;
    const t = 40 + Math.random() * 25;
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
    const r1 = 55 + Math.random() * 55;
    const r2 = 55 + Math.random() * 55;
    const r3 = 55 + Math.random() * 55;

    points = [
      [Math.round(center + r1 * Math.cos(a1)), Math.round(center + r1 * Math.sin(a1))],
      [Math.round(center + r2 * Math.cos(a2)), Math.round(center + r2 * Math.sin(a2))],
      [Math.round(center + r3 * Math.cos(a3)), Math.round(center + r3 * Math.sin(a3))],
    ];
  } else if (shapeType === 4) {
    // Arrowhead / Stealth Wing
    const length = 95 + Math.random() * 20;
    const wingSpan = 85 + Math.random() * 25;
    const notchDepth = 30 + Math.random() * 25;

    points = [
      [center, center - length],
      [center + wingSpan, center + length - 20],
      [center, center + length - 20 - notchDepth],
      [center - wingSpan, center + length - 20],
    ];
  } else if (shapeType === 5) {
    // Crescent / Moon arc shape
    const outerR = 90 + Math.random() * 15;
    const innerR = 60 + Math.random() * 20;
    const shiftX = 35 + Math.random() * 15;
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
    const topW = 75 + Math.random() * 30;
    const botW = 75 + Math.random() * 30;
    const waistW = 25 + Math.random() * 20;
    const h = 90 + Math.random() * 20;

    points = [
      [center - topW / 2, center - h],
      [center + topW / 2, center - h],
      [center + waistW / 2, center],
      [center + botW / 2, center + h],
      [center - botW / 2, center + h],
      [center - waistW / 2, center],
    ];
  } else {
    // Asymmetric Trapezoid / Slanted Quad
    const topW = 40 + Math.random() * 60;
    const botW = 110 + Math.random() * 40;
    const h = 80 + Math.random() * 30;
    const slant = Math.random() * 40 - 20;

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
  return { points, cx: centroid.cx, cy: centroid.cy, size };
}

export function createPourTarget() {
  const capacities = [400, 500, 600, 750, 800, 1000, 1200];
  const capacity = capacities[Math.floor(Math.random() * capacities.length)];

  // Random target volume between 22% and 85% of capacity
  const targetPct = 0.22 + Math.random() * 0.63;
  const targetVolume = Math.round((capacity * targetPct) / 10) * 10;

  // Random container shape style: 0 = Beaker, 1 = Conical Flask, 2 = Tall Cylinder
  const containerStyle = Math.floor(Math.random() * 3);

  return { capacity, targetVolume, containerStyle };
}

export function scoreFromPourDifference(targetVol, actualVol, capacity) {
  const error = Math.abs(actualVol - targetVol);
  const errorPct = (error / capacity) * 100;
  return clampScore(100 - errorPct * 2.5);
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



