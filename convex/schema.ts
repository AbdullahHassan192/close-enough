import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  games: defineTable({
    code: v.string(),
    hostName: v.string(),
    selectedModes: v.array(v.string()),
    turnsPerMode: v.number(),
    targets: v.string(), // JSON serialized target data per mode and turn
    status: v.string(), // "active" | "completed"
    createdAt: v.number(),
    lastActiveAt: v.optional(v.number()),
  }).index("by_code", ["code"])
    .index("by_lastActiveAt", ["lastActiveAt"]),

  players: defineTable({
    gameId: v.id("games"),
    playerName: v.string(),
    playerToken: v.optional(v.string()),
    scores: v.array(
      v.object({
        mode: v.string(),
        turnIndex: v.number(),
        score: v.number(),
        guessDisplay: v.string(),
        targetDisplay: v.string(),
      })
    ),
    averageScore: v.number(),
    status: v.string(), // "in_progress" | "completed"
    completedAt: v.optional(v.number()),
    lastActiveAt: v.optional(v.number()),
  }).index("by_gameId", ["gameId"])
    .index("by_gameId_and_playerToken", ["gameId", "playerToken"])
    .index("by_gameId_and_playerName", ["gameId", "playerName"]),
});
