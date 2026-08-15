import { mutation, query, internalMutation } from "./_generated/server";
import { internal, components } from "./_generated/api";
import { v, ConvexError } from "convex/values";
import { RateLimiter, MINUTE, SECOND } from "@convex-dev/rate-limiter";

const INACTIVITY_TIMEOUT_MS = 2 * 60 * 1000; // 2 minutes
const GAME_MAX_AGE_MS = 24 * 60 * 60 * 1000; // 24 hours from creation
const GAME_INACTIVITY_MAX_AGE_MS = 12 * 60 * 60 * 1000; // 12 hours of inactivity

const rateLimiter = new RateLimiter(components.rateLimiter, {
  createGame: { kind: "token bucket", rate: 5, period: 5 * MINUTE, capacity: 5 },
  joinGame: { kind: "token bucket", rate: 10, period: MINUTE, capacity: 10 },
  submitScore: { kind: "token bucket", rate: 2, period: SECOND, capacity: 2 },
});

function getRandomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function generateGameCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let result = "";
  for (let i = 0; i < 6; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

function generatePlayerToken(): string {
  const chars = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  let result = "tok_";
  for (let i = 0; i < 24; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

function createSliderTarget(): number {
  let candidate = getRandomInt(1, 99);
  while (candidate === 50) {
    candidate = getRandomInt(1, 99);
  }
  return candidate;
}

function createAngleTarget(): number {
  return getRandomInt(0, 359);
}

function createTimeTargetSeconds(): number {
  return getRandomInt(100, 1000) / 100;
}

function createSizeTargetMultiplier(): number {
  return getRandomInt(130, 350) / 100;
}

function createBalanceWeightTarget(): { mLeft: number; mRight: number; dLeft: number; targetDRight: number } {
  const dLeft = 80;
  let mLeft = getRandomInt(30, 79);
  let mRight = getRandomInt(30, 79);
  let targetDRight = (mLeft * dLeft) / mRight;

  while (targetDRight < 25 || targetDRight > 85 || Math.abs(mLeft - mRight) < 8) {
    mLeft = getRandomInt(30, 79);
    mRight = getRandomInt(30, 79);
    targetDRight = (mLeft * dLeft) / mRight;
  }

  return { mLeft, mRight, dLeft, targetDRight };
}

function createPourTarget(): { capacity: number; targetVolume: number; containerStyle: number } {
  const capacities = [400, 500, 600, 750, 800, 1000, 1200];
  const capacity = capacities[Math.floor(Math.random() * capacities.length)];
  const targetPct = 0.22 + Math.random() * 0.63;
  const targetVolume = Math.round((capacity * targetPct) / 10) * 10;
  const containerStyle = Math.floor(Math.random() * 3);
  return { capacity, targetVolume, containerStyle };
}

function calculatePolygonCentroid(points: [number, number][]): { cx: number; cy: number; area: number } {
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

interface CenterShapeTarget {
  points: [number, number][];
  cx: number;
  cy: number;
  size: number;
}

function generateSingleCenterShape(size: number): CenterShapeTarget {
  const shapeType = Math.floor(Math.random() * 14);
  const center = size / 2;
  const rotAngle = Math.random() * Math.PI * 2;
  let points: [number, number][] = [];

  if (shapeType === 0) {
    const numVerts = Math.floor(Math.random() * 7) + 3;
    const angleStep = (Math.PI * 2) / numVerts;
    for (let i = 0; i < numVerts; i++) {
      const angle = i * angleStep + (Math.random() * 0.35 - 0.175);
      const r = 40 + Math.random() * 55;
      points.push([Math.round(center + r * Math.cos(angle)), Math.round(center + r * Math.sin(angle))]);
    }
  } else if (shapeType === 1) {
    const numPoints = Math.floor(Math.random() * 6) + 3;
    const angleStep = Math.PI / numPoints;
    const rOuterBase = 70 + Math.random() * 20;
    const rInnerBase = 25 + Math.random() * 20;
    for (let i = 0; i < numPoints * 2; i++) {
      const isOuter = i % 2 === 0;
      const r = isOuter ? rOuterBase + (Math.random() * 16 - 8) : rInnerBase + (Math.random() * 12 - 6);
      const angle = i * angleStep + (Math.random() * 0.12 - 0.06);
      points.push([Math.round(center + r * Math.cos(angle)), Math.round(center + r * Math.sin(angle))]);
    }
  } else if (shapeType === 2) {
    const blockKind = Math.floor(Math.random() * 3);
    const w = 110 + Math.random() * 30;
    const h = 110 + Math.random() * 30;
    const t = 35 + Math.random() * 20;
    const ox = center - w / 2;
    const oy = center - h / 2;
    if (blockKind === 0) {
      points = [[ox, oy], [ox + w, oy], [ox + w, oy + t], [ox + t, oy + t], [ox + t, oy + h], [ox, oy + h]];
    } else if (blockKind === 1) {
      points = [[ox, oy], [ox + w, oy], [ox + w, oy + t], [ox + (w + t) / 2, oy + t], [ox + (w + t) / 2, oy + h], [ox + (w - t) / 2, oy + h], [ox + (w - t) / 2, oy + t], [ox, oy + t]];
    } else {
      points = [[ox, oy], [ox + t, oy], [ox + t, oy + h - t], [ox + w - t, oy + h - t], [ox + w - t, oy], [ox + w, oy], [ox + w, oy + h], [ox, oy + h]];
    }
  } else if (shapeType === 3) {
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

  points = rotatePoints(points, center, center, rotAngle);
  const centroid = calculatePolygonCentroid(points);
  return { points, cx: centroid.cx, cy: centroid.cy, size };
}

function fitAndCenterTarget(
  target: CenterShapeTarget,
  size: number,
  minCentroidMargin: number,
  maxCentroidMargin: number,
  minPointMargin: number,
  maxPointMargin: number
): CenterShapeTarget {
  let { points, cx, cy } = target;
  const center = size / 2;

  if (cx < minCentroidMargin || cx > maxCentroidMargin || cy < minCentroidMargin || cy > maxCentroidMargin) {
    const shiftX = center - cx;
    const shiftY = center - cy;
    points = points.map(([px, py]) => [Math.round(px + shiftX), Math.round(py + shiftY)]);
  }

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
  return { points, cx: newCentroid.cx, cy: newCentroid.cy, size };
}

function createCenterTarget(): CenterShapeTarget {
  const size = 260;
  const minCentroidMargin = 35;
  const maxCentroidMargin = size - 35;
  const minPointMargin = 15;
  const maxPointMargin = size - 15;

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

  const fallback = generateSingleCenterShape(size);
  return fitAndCenterTarget(fallback, size, minCentroidMargin, maxCentroidMargin, minPointMargin, maxPointMargin);
}

function generateTargetForMode(modeKey: string): unknown {
  if (modeKey === "pour") return createPourTarget();
  if (modeKey === "center") return createCenterTarget();
  if (modeKey === "angle") return createAngleTarget();
  if (modeKey === "time") return createTimeTargetSeconds();
  if (modeKey === "balance") return createBalanceWeightTarget();
  if (modeKey === "size") return createSizeTargetMultiplier();
  return createSliderTarget();
}

export const createGame = mutation({
  args: {
    hostName: v.string(),
    selectedModes: v.array(v.string()),
    turnsPerMode: v.optional(v.number()),
    sessionId: v.optional(v.string()),
    playerToken: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    // 1. Rate Limit Check
    const rateKey = args.sessionId || args.hostName.trim() || "global_create";
    await rateLimiter.limit(ctx, "createGame", { key: rateKey, throws: true });

    // 2. Input Sanitization & Guards
    const name = args.hostName.trim().slice(0, 10);
    if (!name) throw new ConvexError("Name is required (max 10 characters)");

    const validModes = ["slider", "pour", "angle", "size", "time", "balance", "center"];
    const modes = args.selectedModes.length > 0
      ? args.selectedModes.filter((m) => validModes.includes(m))
      : ["slider", "pour", "angle", "size", "time"];

    const turnsCount = args.turnsPerMode && args.turnsPerMode > 0 && args.turnsPerMode <= 10
      ? args.turnsPerMode
      : 3;

    // Generate unique 6-char code
    let code = generateGameCode();
    let existing = await ctx.db.query("games").withIndex("by_code", (q) => q.eq("code", code)).first();
    while (existing) {
      code = generateGameCode();
      existing = await ctx.db.query("games").withIndex("by_code", (q) => q.eq("code", code)).first();
    }

    // Build target map for every selected mode & turn
    const targetMap: Record<string, unknown[]> = {};
    for (const mode of modes) {
      targetMap[mode] = [];
      for (let i = 0; i < turnsCount; i++) {
        targetMap[mode].push(generateTargetForMode(mode));
      }
    }

    const now = Date.now();
    const gameId = await ctx.db.insert("games", {
      code,
      hostName: name,
      selectedModes: modes,
      turnsPerMode: turnsCount,
      targets: JSON.stringify(targetMap),
      status: "active",
      createdAt: now,
      lastActiveAt: now,
    });

    const token = args.playerToken?.trim() || generatePlayerToken();

    const playerId = await ctx.db.insert("players", {
      gameId,
      playerName: name,
      playerToken: token,
      scores: [],
      averageScore: 0,
      status: "in_progress",
      lastActiveAt: now,
    });

    await ctx.scheduler.runAfter(INACTIVITY_TIMEOUT_MS, internal.games.checkPlayerTimeout, {
      playerId,
      expectedScoresCount: 0,
    });

    // Schedule 24h creation cutoff and 12h inactivity cutoff checks
    await ctx.scheduler.runAfter(GAME_MAX_AGE_MS, internal.games.deleteExpiredGame, { gameId });
    await ctx.scheduler.runAfter(GAME_INACTIVITY_MAX_AGE_MS, internal.games.deleteExpiredGame, { gameId });

    return { gameId, code, playerId, playerToken: token, playerName: name };
  },
});

export const joinGame = mutation({
  args: {
    code: v.string(),
    playerName: v.string(),
    playerToken: v.optional(v.string()),
    isNewAttempt: v.optional(v.boolean()),
    sessionId: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    // 1. Rate Limit Check
    const rateKey = args.sessionId || args.playerName.trim() || "global_join";
    await rateLimiter.limit(ctx, "joinGame", { key: rateKey, throws: true });

    // 2. Input Sanitization
    const formattedCode = args.code.trim().toUpperCase().slice(0, 10);
    const name = args.playerName.trim().slice(0, 10);
    if (!name) {
      return { success: false as const, error: "INVALID_NAME" as const, message: "Name is required (max 10 characters)" };
    }
    if (!formattedCode) {
      return { success: false as const, error: "INVALID_CODE" as const, message: "Game code is required" };
    }

    const game = await ctx.db.query("games").withIndex("by_code", (q) => q.eq("code", formattedCode)).first();
    if (!game) {
      return {
        success: false as const,
        error: "GAME_NOT_FOUND" as const,
        message: `No active game found with code "${formattedCode}".`,
      };
    }

    const now = Date.now();
    // Touch game activity timestamp
    await ctx.db.patch(game._id, { lastActiveAt: now });

    const providedToken = args.playerToken?.trim();

    // 3. Reconnection Check by Token (if not starting a new attempt)
    if (providedToken && !args.isNewAttempt) {
      const playerByToken = await ctx.db
        .query("players")
        .withIndex("by_gameId_and_playerToken", (q) =>
          q.eq("gameId", game._id).eq("playerToken", providedToken)
        )
        .first();

      if (playerByToken) {
        const totalExpectedTurns = (game.selectedModes?.length || 0) * (game.turnsPerMode || 0);
        const isCompleted =
          playerByToken.status === "completed" ||
          (totalExpectedTurns > 0 && playerByToken.scores.length >= totalExpectedTurns);

        if (isCompleted) {
          if (playerByToken.status !== "completed") {
            await ctx.db.patch(playerByToken._id, { status: "completed" });
          }
          return {
            success: true as const,
            gameId: game._id,
            code: game.code,
            playerId: playerByToken._id,
            playerToken: playerByToken.playerToken,
            playerName: playerByToken.playerName,
            isReconnected: true,
            isCompleted: true,
          };
        }

        await ctx.db.patch(playerByToken._id, { lastActiveAt: now });
        await ctx.scheduler.runAfter(INACTIVITY_TIMEOUT_MS, internal.games.checkPlayerTimeout, {
          playerId: playerByToken._id,
          expectedScoresCount: playerByToken.scores.length,
        });

        return {
          success: true as const,
          gameId: game._id,
          code: game.code,
          playerId: playerByToken._id,
          playerToken: playerByToken.playerToken,
          playerName: playerByToken.playerName,
          isReconnected: true,
          isCompleted: false,
        };
      }
    }

    // 4. Duplicate Name Check in This Room (case-insensitive)
    const existingPlayersInRoom = await ctx.db
      .query("players")
      .withIndex("by_gameId", (q) => q.eq("gameId", game._id))
      .collect();

    const normalizedNewName = name.toLowerCase();
    const collision = existingPlayersInRoom.find(
      (p) => p.playerName.trim().toLowerCase() === normalizedNewName
    );

    if (collision) {
      // If the collision doc has the SAME token as provided, treat as reconnection with same name
      if (providedToken && collision.playerToken === providedToken && !args.isNewAttempt) {
        await ctx.db.patch(collision._id, { lastActiveAt: now });
        return {
          success: true as const,
          gameId: game._id,
          code: game.code,
          playerId: collision._id,
          playerToken: collision.playerToken,
          playerName: collision.playerName,
          isReconnected: true,
          isCompleted: collision.status === "completed",
        };
      }

      // Name is taken by someone else: Generate next available suggestion
      let counter = 2;
      let suggested = `${name.slice(0, 7)} ${counter}`;
      while (existingPlayersInRoom.some((p) => p.playerName.toLowerCase() === suggested.toLowerCase())) {
        counter++;
        suggested = `${name.slice(0, 7)} ${counter}`;
      }

      return {
        success: false as const,
        error: "NAME_TAKEN" as const,
        message: `Name "${name}" is already taken in this room.`,
        suggestedName: suggested,
      };
    }

    // 5. Create New Player (or New Attempt)
    const newToken = args.isNewAttempt || !providedToken ? generatePlayerToken() : providedToken;

    const playerId = await ctx.db.insert("players", {
      gameId: game._id,
      playerName: name,
      playerToken: newToken,
      scores: [],
      averageScore: 0,
      status: "in_progress",
      lastActiveAt: now,
    });

    await ctx.scheduler.runAfter(INACTIVITY_TIMEOUT_MS, internal.games.checkPlayerTimeout, {
      playerId,
      expectedScoresCount: 0,
    });

    return {
      success: true as const,
      gameId: game._id,
      code: game.code,
      playerId,
      playerToken: newToken,
      playerName: name,
      isReconnected: false,
      isCompleted: false,
    };
  },
});

export const getPlayerSession = query({
  args: {
    code: v.string(),
    playerToken: v.string(),
  },
  handler: async (ctx, args) => {
    const formattedCode = args.code.trim().toUpperCase();
    if (!formattedCode || !args.playerToken) return null;

    const game = await ctx.db.query("games").withIndex("by_code", (q) => q.eq("code", formattedCode)).first();
    if (!game) return null;

    const player = await ctx.db
      .query("players")
      .withIndex("by_gameId_and_playerToken", (q) =>
        q.eq("gameId", game._id).eq("playerToken", args.playerToken)
      )
      .first();

    if (!player) return null;

    return {
      gameId: game._id,
      code: game.code,
      playerId: player._id,
      playerName: player.playerName,
      playerToken: player.playerToken,
      status: player.status,
      scoresCount: player.scores.length,
      averageScore: player.averageScore,
    };
  },
});

export const getGameTargets = query({
  args: {
    code: v.string(),
  },
  handler: async (ctx, args) => {
    const formattedCode = args.code.trim().toUpperCase();
    if (!formattedCode) return null;

    const game = await ctx.db.query("games").withIndex("by_code", (q) => q.eq("code", formattedCode)).first();
    if (!game) return null;

    return game.targets;
  },
});

export const getGame = query({
  args: {
    code: v.string(),
  },
  handler: async (ctx, args) => {
    const formattedCode = args.code.trim().toUpperCase();
    if (!formattedCode) return null;

    const game = await ctx.db.query("games").withIndex("by_code", (q) => q.eq("code", formattedCode)).first();
    if (!game) return null;

    const rawPlayers = await ctx.db
      .query("players")
      .withIndex("by_gameId", (q) => q.eq("gameId", game._id))
      .collect();

    // Sort players: completed first, then descending averageScore
    rawPlayers.sort((a, b) => {
      if (b.averageScore !== a.averageScore) {
        return b.averageScore - a.averageScore;
      }
      return (b.scores.length || 0) - (a.scores.length || 0);
    });

    // Sanitize players so private tokens are never exposed over public subscription
    const players = rawPlayers.map(({ playerToken: _token, ...p }) => p);

    // Exclude heavy targets payload from real-time subscription
    const { targets: _targets, ...gameWithoutTargets } = game;
    return { game: gameWithoutTargets, players };
  },
});

export const submitTurnScore = mutation({
  args: {
    playerId: v.id("players"),
    playerToken: v.string(),
    mode: v.string(),
    turnIndex: v.number(),
    score: v.number(),
    guessDisplay: v.string(),
    targetDisplay: v.string(),
  },
  handler: async (ctx, args) => {
    // 1. Rate Limit Check per player
    await rateLimiter.limit(ctx, "submitScore", { key: args.playerId, throws: true });

    const player = await ctx.db.get(args.playerId);
    if (!player) throw new ConvexError("Player not found");

    // 2. Anti-hijacking Session Authorization
    if (player.playerToken !== args.playerToken) {
      throw new ConvexError("Unauthorized: Invalid player session token.");
    }

    const game = await ctx.db.get(player.gameId);
    if (!game) throw new ConvexError("Game not found");

    const now = Date.now();

    const existingScores = [...player.scores];
    
    // Reject if score for this mode & turnIndex already recorded (prevent cheating via refresh)
    const alreadySubmitted = existingScores.some(
      (s) => s.mode === args.mode && s.turnIndex === args.turnIndex
    );

    if (alreadySubmitted) {
      // Silently return success — the score was already recorded
      const totalScore = existingScores.reduce((acc, curr) => acc + curr.score, 0);
      const avg = existingScores.length > 0 ? Math.round(totalScore / existingScores.length) : 0;
      const totalExpectedTurns = game.selectedModes.length * game.turnsPerMode;
      return { success: true, isCompleted: existingScores.length >= totalExpectedTurns, averageScore: avg };
    }

    existingScores.push({
      mode: args.mode,
      turnIndex: args.turnIndex,
      score: args.score,
      guessDisplay: String(args.guessDisplay).slice(0, 50),
      targetDisplay: String(args.targetDisplay).slice(0, 50),
    });

    const totalScore = existingScores.reduce((acc, curr) => acc + curr.score, 0);
    const averageScore = Math.round(totalScore / existingScores.length);
    
    const totalExpectedTurns = game.selectedModes.length * game.turnsPerMode;
    const isCompleted = existingScores.length >= totalExpectedTurns;

    await ctx.db.patch(args.playerId, {
      scores: existingScores,
      averageScore,
      status: isCompleted ? "completed" : "in_progress",
      completedAt: isCompleted ? (player.completedAt || now) : undefined,
      lastActiveAt: now,
    });

    if (!isCompleted) {
      await ctx.scheduler.runAfter(INACTIVITY_TIMEOUT_MS, internal.games.checkPlayerTimeout, {
        playerId: args.playerId,
        expectedScoresCount: existingScores.length,
      });
    }

    return { success: true, isCompleted, averageScore };
  },
});

export const checkPlayerTimeout = internalMutation({
  args: {
    playerId: v.id("players"),
    expectedScoresCount: v.number(),
  },
  handler: async (ctx, args) => {
    const player = await ctx.db.get(args.playerId);
    if (!player) return;

    // Do NOT remove players who are marked completed
    if (player.status === "completed") return;

    // Fetch parent game to verify if total expected turns have been reached
    const game = await ctx.db.get(player.gameId);
    if (!game) {
      await ctx.db.delete(args.playerId);
      return;
    }

    const totalExpectedTurns = (game.selectedModes?.length || 0) * (game.turnsPerMode || 0);

    // If player has submitted all expected turns, mark as completed & do NOT remove
    if (totalExpectedTurns > 0 && player.scores.length >= totalExpectedTurns) {
      if (player.status !== "completed") {
        await ctx.db.patch(player._id, {
          status: "completed",
          completedAt: player.completedAt || Date.now(),
        });
      }
      return;
    }

    // Only remove if player is still in_progress and hasn't submitted a move since this timeout was scheduled
    if (player.scores.length === args.expectedScoresCount) {
      await ctx.db.delete(args.playerId);
    }
  },
});

export const deleteExpiredGame = internalMutation({
  args: {
    gameId: v.id("games"),
  },
  handler: async (ctx, args) => {
    const game = await ctx.db.get(args.gameId);
    if (!game) return;

    const now = Date.now();
    const createdAge = now - game.createdAt;
    const inactivityAge = now - (game.lastActiveAt || game.createdAt);

    // Delete room if either 24h since creation OR 12h since last activity
    if (createdAge >= GAME_MAX_AGE_MS || inactivityAge >= GAME_INACTIVITY_MAX_AGE_MS) {
      const players = await ctx.db
        .query("players")
        .withIndex("by_gameId", (q) => q.eq("gameId", args.gameId))
        .collect();

      for (const player of players) {
        await ctx.db.delete(player._id);
      }

      await ctx.db.delete(args.gameId);
    }
  },
});

export const cleanupAllExpiredGames = internalMutation({
  args: {},
  handler: async (ctx) => {
    const now = Date.now();
    const inactivityCutoff = now - GAME_INACTIVITY_MAX_AGE_MS;

    // Use index to find potentially expired games in batches
    const candidateGames = await ctx.db
      .query("games")
      .withIndex("by_lastActiveAt", (q) => q.lt("lastActiveAt", inactivityCutoff))
      .take(50);

    let deletedCount = 0;

    for (const game of candidateGames) {
      const createdAge = now - game.createdAt;
      const inactivityAge = now - (game.lastActiveAt || game.createdAt);

      if (createdAge >= GAME_MAX_AGE_MS || inactivityAge >= GAME_INACTIVITY_MAX_AGE_MS) {
        const players = await ctx.db
          .query("players")
          .withIndex("by_gameId", (q) => q.eq("gameId", game._id))
          .collect();

        for (const player of players) {
          await ctx.db.delete(player._id);
        }

        await ctx.db.delete(game._id);
        deletedCount++;
      }
    }

    // If we processed a full batch, schedule continuation for more
    if (candidateGames.length === 50) {
      await ctx.scheduler.runAfter(0, internal.games.cleanupAllExpiredGames, {});
    }
  },
});
