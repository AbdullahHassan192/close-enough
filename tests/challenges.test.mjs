import { test } from "node:test";
import assert from "node:assert/strict";
import { scoreCircle } from "../lib/circle.ts";
import { colorToHex, scoreFromColorDifference } from "../lib/color.ts";
import { createDotsTarget, scoreFromDotCount } from "../lib/dots.ts";
import { dropFlightAt, dropSwingAt, DROP_FLIGHT_SECONDS, scoreDropGuess } from "../lib/drop.ts";
import { reflectMirrorPoint, scoreFromMirrorDistance } from "../lib/mirror.ts";
import { polygonArea, splitPolygon, scoreFromSplitAreas } from "../lib/split.ts";
import { tunnelPositionAt, tunnelTimeAt, scoreTunnelGuess } from "../lib/tunnel.ts";
import { createUnravelTarget, getUnravelLength, straightenUnravel, scoreUnravel } from "../lib/unravel.ts";
import { parseDotCount, validationMessage } from "../lib/validation.ts";

test("Dot Count distinguishes blanks from zero and rejects fractional or unsafe estimates", () => {
  assert.equal(parseDotCount("  "), "emptyCount");
  assert.equal(parseDotCount("0"), 0);
  assert.equal(parseDotCount(" 023 "), 23);
  for (const input of ["-1", "2.5", "1e2", "nine", "9007199254740992"]) {
    assert.equal(parseDotCount(input), "invalidCount");
  }
});

test("validation varies the message on consecutive attempts", () => {
  for (const problem of ["emptyCount", "invalidCount", "emptyName", "emptyCode", "invalidCode", "noModes"]) {
    const first = validationMessage(problem);
    assert.ok(first.length);
    assert.notEqual(validationMessage(problem), first);
  }
});

test("Tunnel Vision uses the same clock for the finish and the hidden ball", () => {
  const target = { finishX: 225, speed: 100 };
  const finish = tunnelTimeAt(target, target.finishX);
  assert.equal(tunnelPositionAt(target, finish), target.finishX);
  assert.equal(scoreTunnelGuess(target, target.finishX), 100);
  assert.equal(scoreTunnelGuess(target, 205), scoreTunnelGuess(target, 245));
  assert.equal(scoreTunnelGuess(target, 25), 0);
});

test("Drop Zone preserves launch velocity, with gravity affecting only height", () => {
  const target = { bucketX: 150, amplitude: 80, periodMs: 3200, phase: 0 };
  const release = dropSwingAt(target, 0);
  const start = dropFlightAt(release, 0);
  const halfway = dropFlightAt(release, DROP_FLIGHT_SECONDS / 2);
  const end = dropFlightAt(release, DROP_FLIGHT_SECONDS);
  assert.ok(Math.abs((start.x + end.x) / 2 - halfway.x) < 1e-8);
  assert.ok(Math.abs((end.y - start.y) / 4 - (halfway.y - start.y)) < 1e-8);
  assert.equal(scoreDropGuess(target, target.bucketX), 100);
  assert.equal(scoreDropGuess(target, target.bucketX + 100), 0);
});

test("Dot Count places distinct dots within the board and scores the actual count", () => {
  const dots = createDotsTarget();
  assert.ok(dots.length > 0);
  assert.equal(new Set(dots.map(({ x, y }) => [x, y].join(","))).size, dots.length);
  assert.ok(dots.every(({ x, y }) => x > 0 && y > 0 && x < 100 && y < 100));
  assert.equal(scoreFromDotCount(dots.length, dots.length), 100);
  assert.equal(scoreFromDotCount(dots.length, 0), 0);
});

test("Color Match compares the displayed colors, including hue wraparound", () => {
  const red = { hue: 0, saturation: 100, lightness: 50 };
  assert.equal(colorToHex(red), "#FF0000");
  assert.equal(scoreFromColorDifference(red, red), 100);
  assert.ok(scoreFromColorDifference(red, { ...red, hue: 359 }) > 95);
  assert.equal(scoreFromColorDifference(red, { ...red, hue: 180 }), 0);
});

test("Split Decision preserves area and handles cuts through vertices and along an edge", () => {
  const square = [{ x: 0, y: 0 }, { x: 4, y: 0 }, { x: 4, y: 4 }, { x: 0, y: 4 }];
  for (const [start, end, expected] of [
    [square[0], square[2], 100],
    [square[0], square[1], 0],
    [{ x: 1, y: -1 }, { x: 1, y: 5 }, 50],
  ]) {
    const { positiveArea, negativeArea } = splitPolygon(square, { start, end });
    assert.equal(positiveArea + negativeArea, polygonArea(square));
    assert.equal(scoreFromSplitAreas(positiveArea, negativeArea), expected);
  }
});

test("Mirror Match reflects across an offset diagonal and back", () => {
  const axis = { origin: { x: 10, y: 20 }, angle: 45 };
  const reflected = reflectMirrorPoint({ x: 15, y: 20 }, axis);
  assert.ok(Math.hypot(reflected.x - 10, reflected.y - 25) < 1e-8);
  const original = reflectMirrorPoint(reflected, axis);
  assert.ok(Math.hypot(original.x - 15, original.y - 20) < 1e-8);
  assert.equal(scoreFromMirrorDistance(0), 100);
  assert.equal(scoreFromMirrorDistance(1000), 0);
});

test("Unravel conserves the length of the string throughout its reveal", () => {
  const { points } = createUnravelTarget();
  const length = getUnravelLength(points);
  for (const progress of [0, 0.25, 0.5, 0.75, 1]) {
    const path = straightenUnravel(points, progress, { x: 160, y: 100 });
    assert.ok(Math.abs(getUnravelLength(path) - length) < 1e-8);
    if (progress === 1) assert.ok(path.every(({ y }) => y === 100));
  }
  assert.equal(scoreUnravel(length, length), 100);
  assert.equal(scoreUnravel(length, 0), 0);
});

test("Perfect Circle rewards one closed loop independent of direction, size and drawing speed", () => {
  const arc = (radius, laps) => Array.from({ length: 361 }, (_, i) => {
    const angle = 2 * Math.PI * laps * (i / 360) ** 2;
    return { x: 75 + radius * Math.cos(angle), y: 120 + radius * Math.sin(angle) };
  });
  assert.equal(scoreCircle(arc(60, 1)).score, 100);
  assert.equal(scoreCircle(arc(30, -1)).score, 100);
  assert.equal(scoreCircle(arc(3, 1)).score, 0);
  assert.equal(scoreCircle(arc(60, 2)).score, 0);
  assert.equal(scoreCircle(arc(60, 0.5)).score, 0);
  assert.equal(scoreCircle([]).score, 0);
});
