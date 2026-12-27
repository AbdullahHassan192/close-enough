import test, { describe, it } from "node:test";
import assert from "node:assert/strict";
import { setTimeout as delay } from "node:timers/promises";
import { ConvexHttpClient } from "convex/browser";
import { api } from "../convex/_generated/api.js";

const CONVEX_URL =
  process.env.CONVEX_URL ||
  process.env.NEXT_PUBLIC_CONVEX_URL ||
  "https://colorful-whale-125.eu-west-1.convex.cloud";

const client = new ConvexHttpClient(CONVEX_URL);

describe("multiplayer backend: room lifecycle and player sessions", () => {
  let roomCode = "";
  let hostPlayerId = "";
  let hostToken = "";
  let alexPlayerId = "";
  let alexToken = "";
  let imposterPlayerId = "";
  let imposterToken = "";

  it("creates a game room with 6-character code and private host token", async () => {
    const hostResult = await client.mutation(api.games.createGame, {
      hostName: "HostUser",
      selectedModes: ["slider", "pour"],
      turnsPerMode: 1,
    });

    assert.ok(hostResult.code, "Game code must be returned");
    assert.equal(hostResult.code.length, 6, "Game code must be exactly 6 characters");
    assert.ok(hostResult.playerToken.startsWith("tok_"), "Host token must start with tok_");
    assert.ok(hostResult.playerId, "Host playerId must be returned");

    roomCode = hostResult.code;
    hostPlayerId = hostResult.playerId;
    hostToken = hostResult.playerToken;
  });

  it("truncates names longer than 10 characters", async () => {
    const longNameResult = await client.mutation(api.games.joinGame, {
      code: roomCode,
      playerName: "ExtraLongPlayerName",
    });

    assert.equal(longNameResult.success, true);
    assert.equal(longNameResult.playerName.length <= 10, true);
    assert.equal(longNameResult.playerName, "ExtraLongP");
  });

  it("allows a second player to join with unique session credentials", async () => {
    const alexResult = await client.mutation(api.games.joinGame, {
      code: roomCode,
      playerName: "Alex",
    });

    assert.equal(alexResult.success, true);
    assert.equal(alexResult.playerName, "Alex");
    assert.equal(alexResult.isReconnected, false);
    assert.ok(alexResult.playerToken.startsWith("tok_"));
    assert.notEqual(alexResult.playerToken, hostToken);
    assert.notEqual(alexResult.playerId, hostPlayerId);

    alexPlayerId = alexResult.playerId;
    alexToken = alexResult.playerToken;
  });

  it("blocks duplicate player name and suggests available nickname", async () => {
    let rejected = false;
    let suggested = "";

    try {
      const imposterResult = await client.mutation(api.games.joinGame, {
        code: roomCode,
        playerName: "Alex",
      });
      if (imposterResult && imposterResult.success === false && imposterResult.error === "NAME_TAKEN") {
        rejected = true;
        suggested = imposterResult.suggestedName || "";
      }
    } catch (err) {
      rejected = true;
      const msg = err && err.data ? String(err.data) : err.message || "";
      const match = msg.match(/Suggested:\s*"([^"]+)"/i);
      if (match && match[1]) suggested = match[1].trim();
    }

    assert.equal(rejected, true, "Duplicate name join must be rejected");
    assert.equal(suggested, "Alex 2");
  });

  it("allows joining with the suggested nickname", async () => {
    const imposterResult = await client.mutation(api.games.joinGame, {
      code: roomCode,
      playerName: "Alex 2",
    });

    assert.equal(imposterResult.success, true);
    assert.equal(imposterResult.playerName, "Alex 2");
    assert.notEqual(imposterResult.playerId, alexPlayerId);
    assert.notEqual(imposterResult.playerToken, alexToken);

    imposterPlayerId = imposterResult.playerId;
    imposterToken = imposterResult.playerToken;
  });

  it("blocks score submission when session token does not match player ID", async () => {
    let hijackBlocked = false;

    try {
      await client.mutation(api.games.submitTurnScore, {
        playerId: alexPlayerId,
        playerToken: imposterToken, // wrong token
        mode: "slider",
        turnIndex: 0,
        score: 10,
        guessDisplay: "10%",
        targetDisplay: "90%",
      });
    } catch (err) {
      hijackBlocked = true;
      const msg = err && err.data ? String(err.data) : err.message || "";
      assert.ok(
        msg.includes("Unauthorized") || msg.includes("Invalid player session token"),
        `Expected auth error, got: ${msg}`
      );
    }

    assert.equal(hijackBlocked, true, "Score tampering with mismatched token must be rejected");
  });

  it("records legitimate turn score and updates player average", async () => {
    const scoreResult = await client.mutation(api.games.submitTurnScore, {
      playerId: alexPlayerId,
      playerToken: alexToken,
      mode: "slider",
      turnIndex: 0,
      score: 95,
      guessDisplay: "50%",
      targetDisplay: "52%",
    });

    assert.equal(scoreResult.success, true);
    assert.equal(scoreResult.averageScore, 95);
    assert.equal(scoreResult.isCompleted, false);
  });

  it("handles duplicate score submissions idempotently without inflating score", async () => {
    // Submit same mode and turnIndex a second time
    const resubmit = await client.mutation(api.games.submitTurnScore, {
      playerId: alexPlayerId,
      playerToken: alexToken,
      mode: "slider",
      turnIndex: 0,
      score: 40, // Different score should be ignored
      guessDisplay: "20%",
      targetDisplay: "52%",
    });

    assert.equal(resubmit.success, true);
    assert.equal(resubmit.averageScore, 95, "Average score must remain 95, ignoring resubmission");
  });

  it("reconnects an existing player with their valid session token", async () => {
    const reconnectResult = await client.mutation(api.games.joinGame, {
      code: roomCode,
      playerName: "Alex",
      playerToken: alexToken,
    });

    assert.equal(reconnectResult.success, true);
    assert.equal(reconnectResult.isReconnected, true);
    assert.equal(reconnectResult.playerId, alexPlayerId);

    const sessionQuery = await client.query(api.games.getPlayerSession, {
      code: roomCode,
      playerToken: alexToken,
    });

    assert.notEqual(sessionQuery, null);
    assert.equal(sessionQuery.playerName, "Alex");
    assert.equal(sessionQuery.scoresCount, 1);
  });

  it("completes the match when all expected mode turns are submitted", async () => {
    // The previous two submissions exhaust the two-per-second burst on a local backend.
    await delay(550);
    // Room was created with 2 modes (slider, pour) and 1 turn per mode = 2 turns total
    const finalTurnResult = await client.mutation(api.games.submitTurnScore, {
      playerId: alexPlayerId,
      playerToken: alexToken,
      mode: "pour",
      turnIndex: 0,
      score: 85,
      guessDisplay: "480ml",
      targetDisplay: "500ml",
    });

    assert.equal(finalTurnResult.success, true);
    assert.equal(finalTurnResult.isCompleted, true);
    // (95 + 85) / 2 = 90
    assert.equal(finalTurnResult.averageScore, 90);

    const session = await client.query(api.games.getPlayerSession, {
      code: roomCode,
      playerToken: alexToken,
    });
    assert.equal(session.status, "completed");
  });

  it("starts a fresh attempt in the same room using isNewAttempt", async () => {
    const secondAttempt = await client.mutation(api.games.joinGame, {
      code: roomCode,
      playerName: "Alex v2",
      isNewAttempt: true,
    });

    assert.equal(secondAttempt.success, true);
    assert.equal(secondAttempt.playerName, "Alex v2");
    assert.notEqual(secondAttempt.playerId, alexPlayerId);
  });

  it("sanitizes playerTokens from the public getGame room query", async () => {
    const roomData = await client.query(api.games.getGame, { code: roomCode });
    assert.ok(roomData.players.length >= 3);

    const playerNames = roomData.players.map((p) => p.playerName);
    assert.ok(playerNames.includes("Alex"));
    assert.ok(playerNames.includes("Alex 2"));
    assert.ok(playerNames.includes("Alex v2"));

    const hasLeakedTokens = roomData.players.some(
      (p) => "playerToken" in p && p.playerToken !== undefined
    );
    assert.equal(hasLeakedTokens, false, "Private tokens must never leak in getGame query");
  });
});

test("multiplayer assigns each new game a shared target per turn", async () => {
  const selectedModes = ["tunnel", "dots", "split", "unravel", "color", "drop", "mirror", "circle"];
  const { code } = await client.mutation(api.games.createGame, {
    hostName: "ModesTest",
    selectedModes,
    turnsPerMode: 3,
  });
  const { game } = await client.query(api.games.getGame, { code });
  assert.deepEqual(game.selectedModes, selectedModes);
  const targets = JSON.parse(await client.query(api.games.getGameTargets, { code }));
  for (const mode of selectedModes) {
    assert.equal(targets[mode].length, 3);
    assert.ok(targets[mode].every((target) => target !== null && typeof target === "object"));
  }
});
