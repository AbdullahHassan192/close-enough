import test, { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  GUESSING,
  REVEALED,
  calculatePolygonCentroid,
  clampScore,
  createAngleTarget,
  createBalanceWeightTarget,
  createCenterTarget,
  createPourTarget,
  createSizeTargetMultiplier,
  createSliderTarget,
  createTimeTargetSeconds,
  formatSeconds,
  getConsolidatedVisual,
  getResultVisual,
  scoreFromPourDifference,
  scoreFromScaleDifference,
  scoreFromTimeDifferenceMs,
  shortestAngleDifference,
} from "../lib/game-utils.ts";

describe("game-utils: clampScore", () => {
  it("clamps scores below 0 to 0", () => {
    assert.equal(clampScore(-10), 0);
    assert.equal(clampScore(-0.01), 0);
  });

  it("clamps scores above 100 to 100", () => {
    assert.equal(clampScore(105), 100);
    assert.equal(clampScore(999), 100);
  });

  it("rounds floating point values to the nearest integer", () => {
    assert.equal(clampScore(84.4), 84);
    assert.equal(clampScore(84.6), 85);
    assert.equal(clampScore(99.5), 100);
  });
});

describe("game-utils: shortestAngleDifference", () => {
  it("calculates standard acute angle differences", () => {
    assert.equal(shortestAngleDifference(30, 75), 45);
    assert.equal(shortestAngleDifference(75, 30), 45);
    assert.equal(shortestAngleDifference(0, 90), 90);
  });

  it("handles boundary wrap around 0 and 360 degrees", () => {
    assert.equal(shortestAngleDifference(355, 5), 10);
    assert.equal(shortestAngleDifference(5, 355), 10);
    assert.equal(shortestAngleDifference(10, 350), 20);
    assert.equal(shortestAngleDifference(359, 1), 2);
  });

  it("handles exact opposite angles and full circles", () => {
    assert.equal(shortestAngleDifference(0, 180), 180);
    assert.equal(shortestAngleDifference(90, 270), 180);
    assert.equal(shortestAngleDifference(0, 360), 0);
    assert.equal(shortestAngleDifference(720, 0), 0);
  });
});

describe("game-utils: scoreFromPourDifference", () => {
  it("returns 100 for exact fills", () => {
    assert.equal(scoreFromPourDifference(500, 500, 1000), 100);
  });

  it("scales score proportionally to relative capacity error", () => {
    // 10% capacity difference: 100 - (10 * 2.5) = 75
    assert.equal(scoreFromPourDifference(500, 600, 1000), 75);
    // 20% capacity difference: 100 - (20 * 2.5) = 50
    assert.equal(scoreFromPourDifference(500, 300, 1000), 50);
  });

  it("clamps extreme errors to 0", () => {
    assert.equal(scoreFromPourDifference(200, 1000, 500), 0);
    assert.equal(scoreFromPourDifference(500, 0, 500), 0);
  });
});

describe("game-utils: scoreFromTimeDifferenceMs", () => {
  it("returns 100 for zero difference", () => {
    assert.equal(scoreFromTimeDifferenceMs(0), 100);
  });

  it("reduces score by 1 point per 30ms difference", () => {
    assert.equal(scoreFromTimeDifferenceMs(300), 90);
    assert.equal(scoreFromTimeDifferenceMs(600), 80);
  });

  it("clamps to 0 for large time offsets", () => {
    assert.equal(scoreFromTimeDifferenceMs(4000), 0);
  });
});

describe("game-utils: scoreFromScaleDifference", () => {
  it("returns 100 when actual scale matches target scale", () => {
    assert.equal(scoreFromScaleDifference(1.5, 1.5), 100);
  });

  it("computes area relative error and clamps to range [0, 100]", () => {
    // Target scale 2.0 (area 4.0), guess 1.8 (area 3.24) -> relative area error = 0.76 / 4 = 0.19 -> 100 - 19 = 81
    assert.equal(scoreFromScaleDifference(2.0, 1.8), 81);
    // Huge error
    assert.equal(scoreFromScaleDifference(1.0, 5.0), 0);
  });
});

describe("game-utils: calculatePolygonCentroid", () => {
  it("computes the exact centroid for a square", () => {
    const square = [
      [10, 10],
      [30, 10],
      [30, 30],
      [10, 30],
    ];
    const { cx, cy, area } = calculatePolygonCentroid(square);
    assert.equal(cx, 20);
    assert.equal(cy, 20);
    assert.equal(area, 400);
  });

  it("computes the exact centroid for a right triangle", () => {
    const triangle = [
      [0, 0],
      [60, 0],
      [0, 60],
    ];
    const { cx, cy, area } = calculatePolygonCentroid(triangle);
    assert.equal(cx, 20);
    assert.equal(cy, 20);
    assert.equal(area, 1800);
  });

  it("falls back to arithmetic mean for degenerate zero-area lines", () => {
    const line = [
      [10, 10],
      [20, 20],
      [30, 30],
    ];
    const { cx, cy } = calculatePolygonCentroid(line);
    assert.equal(Number.isFinite(cx), true);
    assert.equal(Number.isFinite(cy), true);
    assert.equal(cx, 20);
    assert.equal(cy, 20);
  });
});

describe("game-utils: target generators", () => {
  it("createSliderTarget generates integers between 1 and 99, never 50", () => {
    for (let i = 0; i < 200; i++) {
      const val = createSliderTarget();
      assert.equal(Number.isInteger(val), true);
      assert.equal(val >= 1 && val <= 99, true);
      assert.notEqual(val, 50);
    }
  });

  it("createAngleTarget generates integers between 0 and 359", () => {
    for (let i = 0; i < 200; i++) {
      const angle = createAngleTarget();
      assert.equal(Number.isInteger(angle), true);
      assert.equal(angle >= 0 && angle <= 359, true);
    }
  });

  it("createTimeTargetSeconds produces target between 1.00s and 10.00s with 2 decimals", () => {
    for (let i = 0; i < 100; i++) {
      const time = createTimeTargetSeconds();
      assert.equal(time >= 1.0 && time <= 10.0, true);
      assert.equal(Math.abs(Math.round(time * 100) - time * 100) < 1e-9, true);
    }
  });

  it("createSizeTargetMultiplier produces multiplier between 1.30 and 3.50", () => {
    for (let i = 0; i < 100; i++) {
      const size = createSizeTargetMultiplier();
      assert.equal(size >= 1.3 && size <= 3.5, true);
    }
  });

  it("createBalanceWeightTarget produces valid physics balance puzzle", () => {
    for (let i = 0; i < 100; i++) {
      const target = createBalanceWeightTarget();
      assert.equal(target.dLeft, 80);
      assert.equal(target.mLeft >= 30 && target.mLeft <= 80, true);
      assert.equal(target.mRight >= 30 && target.mRight <= 80, true);
      assert.equal(Math.abs(target.mLeft - target.mRight) >= 8, true);
      assert.equal(target.targetDRight >= 25 && target.targetDRight <= 85, true);
      const torqueLeft = target.mLeft * target.dLeft;
      const torqueRight = target.mRight * target.targetDRight;
      assert.equal(Math.abs(torqueLeft - torqueRight) < 0.0001, true);
    }
  });

  it("createPourTarget picks valid capacity and target volume", () => {
    const validCapacities = [400, 500, 600, 750, 800, 1000, 1200];
    for (let i = 0; i < 100; i++) {
      const pour = createPourTarget();
      assert.equal(validCapacities.includes(pour.capacity), true);
      assert.equal(pour.targetVolume >= pour.capacity * 0.22 - 10, true);
      assert.equal(pour.targetVolume <= pour.capacity * 0.85 + 10, true);
      assert.equal(pour.containerStyle >= 0 && pour.containerStyle <= 2, true);
    }
  });

  it("createCenterTarget creates shapes bounded inside the viewBox", () => {
    for (let i = 0; i < 50; i++) {
      const centerTarget = createCenterTarget();
      assert.equal(centerTarget.size, 260);
      assert.equal(centerTarget.cx >= 35 && centerTarget.cx <= 225, true);
      assert.equal(centerTarget.cy >= 35 && centerTarget.cy <= 225, true);
      assert.equal(centerTarget.points.length >= 3, true);

      for (const [px, py] of centerTarget.points) {
        assert.equal(px >= 10 && px <= 250, true);
        assert.equal(py >= 10 && py <= 250, true);
      }
    }
  });
});

describe("game-utils: visual helpers and formatting", () => {
  it("getResultVisual maps score tiers accurately", () => {
    assert.equal(getResultVisual(100).tier, "perfect");
    assert.equal(getResultVisual(95).tier, "near-perfect");
    assert.equal(getResultVisual(90).tier, "excellent");
    assert.equal(getResultVisual(80).tier, "strong");
    assert.equal(getResultVisual(70).tier, "warm");
    assert.equal(getResultVisual(60).tier, "off");
    assert.equal(getResultVisual(45).tier, "far");
    assert.equal(getResultVisual(20).tier, "cold");
  });

  it("getConsolidatedVisual returns labels and remarks for summary", () => {
    const visual = getConsolidatedVisual(96);
    assert.equal(visual.tone, "near-perfect");
    assert.equal(visual.label, "Near Perfect");
    assert.equal(typeof visual.remark, "string");
  });

  it("formatSeconds formats seconds to 2 decimal places", () => {
    assert.equal(formatSeconds(3.5), "3.50s");
    assert.equal(formatSeconds(7), "7.00s");
    assert.equal(formatSeconds(4.128), "4.13s");
  });

  it("exports phase constants", () => {
    assert.equal(GUESSING, "guessing");
    assert.equal(REVEALED, "revealed");
  });
});
