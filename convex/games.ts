import { mutation, query, internalMutation } from "./_generated/server";
import { internal, components } from "./_generated/api";
import { v, ConvexError } from "convex/values";
import { RateLimiter, MINUTE, SECOND } from "@convex-dev/rate-limiter";
import {
  createAngleTarget,
  createBalanceWeightTarget,
  createCenterTarget,
  createPourTarget,
  createSizeTargetMultiplier,
  createSliderTarget,
  createTimeTargetSeconds,
} from "../lib/game-utils";

const INACTIVITY_TIMEOUT_MS = 2 * 60 * 1000; // 2 minutes
const GAME_MAX_AGE_MS = 24 * 60 * 60 * 1000; // 24 hours from creation
const GAME_INACTIVITY_MAX_AGE_MS = 12 * 60 * 60 * 1000; // 12 hours of inactivity

const rateLimiter = new RateLimiter(components.rateLimiter, {
  createGame: { kind: "token bucket", rate: 5, period: 5 * MINUTE, capacity: 5 },
  joinGame: { kind: "token bucket", rate: 10, period: MINUTE, capacity: 10 },
  submitScore: { kind: "token bucket", rate: 2, period: SECOND, capacity: 2 },
});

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
