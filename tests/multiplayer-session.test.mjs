import { ConvexHttpClient } from "convex/browser";
import { api } from "../convex/_generated/api.js";

const CONVEX_URL = process.env.NEXT_PUBLIC_CONVEX_URL || "https://colorful-whale-125.eu-west-1.convex.cloud";
const client = new ConvexHttpClient(CONVEX_URL);

async function runTests() {
  console.log("🚀 Starting Multiplayer Automated Verification Suite...\n");
  console.log(`Target Convex Backend: ${CONVEX_URL}\n`);

  let passed = 0;
  let failed = 0;

  function assert(condition, message) {
    if (condition) {
      console.log(`  ✅ PASS: ${message}`);
      passed++;
    } else {
      console.error(`  ❌ FAIL: ${message}`);
      failed++;
    }
  }

  // --- Test 1: Create Game ---
  console.log("Test 1: Host creates a game room");
  const hostResult = await client.mutation(api.games.createGame, {
    hostName: "HostUser",
    selectedModes: ["slider", "pour"],
    turnsPerMode: 2,
  });

  const roomCode = hostResult.code;
  const hostPlayerId = hostResult.playerId;
  const hostToken = hostResult.playerToken;

  assert(Boolean(roomCode && roomCode.length === 6), `Game created with 6-char code: ${roomCode}`);
  assert(Boolean(hostToken && hostToken.startsWith("tok_")), `Host received private session token: ${hostToken}`);

  // --- Test 2: Player 2 ("Alex") joins room ---
  console.log("\nTest 2: Player 2 ('Alex') joins room");
  const alexResult = await client.mutation(api.games.joinGame, {
    code: roomCode,
    playerName: "Alex",
  });

  const alexPlayerId = alexResult.playerId;
  const alexToken = alexResult.playerToken;

  assert(alexResult.playerName === "Alex", `Alex successfully joined room ${roomCode}`);
  assert(alexResult.isReconnected === false, `Alex is a new player (isReconnected === false)`);
  assert(Boolean(alexToken && alexToken !== hostToken), `Alex has a unique session token: ${alexToken}`);

  // --- Test 3: Duplicate Name Attempt by Imposter in Incognito ---
  console.log("\nTest 3: Imposter in another window tries to join as 'Alex'");
  let duplicateRejected = false;
  let suggestedName = "";

  try {
    const imposterJoinResult = await client.mutation(api.games.joinGame, {
      code: roomCode,
      playerName: "Alex",
    });
    if (imposterJoinResult && imposterJoinResult.success === false && imposterJoinResult.error === "NAME_TAKEN") {
      duplicateRejected = true;
      suggestedName = imposterJoinResult.suggestedName || "";
    }
  } catch (err) {
    duplicateRejected = true;
    const msg = (err && err.data) ? String(err.data) : (err.message || "");
    if (msg.includes("NAME_TAKEN:")) {
      const match = msg.match(/Suggested:\s*"([^"]+)"/i);
      if (match && match[1]) {
        suggestedName = match[1].trim();
      }
    }
  }

  assert(duplicateRejected, "Duplicate name join was properly blocked");
  assert(suggestedName === "Alex 2", `Backend computed suggestion: "${suggestedName}"`);

  // --- Test 4: Imposter Joins with Suggested Name ("Alex 2") ---
  console.log("\nTest 4: Imposter accepts suggested nickname ('Alex 2')");
  const imposterResult = await client.mutation(api.games.joinGame, {
    code: roomCode,
    playerName: suggestedName || "Alex 2",
  });

  assert(imposterResult.playerName === "Alex 2", `Joined with suggested nickname: ${imposterResult.playerName}`);
  assert(imposterResult.playerId !== alexPlayerId, `Imposter has their own separate playerId`);
  assert(imposterResult.playerToken !== alexToken, `Imposter has their own separate playerToken`);

  // --- Test 5: Anti-Hijacking Security Check ---
  console.log("\nTest 5: Anti-Hijacking Check: Imposter attempts to submit a score for Alex");
  let hijackBlocked = false;
  try {
    await client.mutation(api.games.submitTurnScore, {
      playerId: alexPlayerId, // Alex's player ID
      playerToken: imposterResult.playerToken, // Imposter's wrong token
      mode: "slider",
      turnIndex: 0,
      score: 10,
      guessDisplay: "10%",
      targetDisplay: "90%",
    });
  } catch (err) {
    hijackBlocked = true;
    const msg = (err && err.data) ? String(err.data) : (err.message || "");
    assert(msg.includes("Unauthorized") || msg.includes("Invalid player session token"), `Score hijack blocked: ${msg.split("\n")[0]}`);
  }
  assert(hijackBlocked, "Score tampering with wrong token was blocked by server");

  // --- Test 6: Legitimate Score Submission by Real Alex ---
  console.log("\nTest 6: Real Alex submits their actual turn score with valid token");
  const scoreResult = await client.mutation(api.games.submitTurnScore, {
    playerId: alexPlayerId,
    playerToken: alexToken, // Real token
    mode: "slider",
    turnIndex: 0,
    score: 95,
    guessDisplay: "50%",
    targetDisplay: "52%",
  });

  assert(scoreResult.success === true, "Alex successfully submitted turn score");
  assert(scoreResult.averageScore === 95, `Alex's average score recorded as 95`);

  // --- Test 7: Reconnection Verification ---
  console.log("\nTest 7: Alex refreshes browser / reconnects with token");
  const reconnectResult = await client.mutation(api.games.joinGame, {
    code: roomCode,
    playerName: "Alex",
    playerToken: alexToken,
  });

  assert(reconnectResult.isReconnected === true, "Recognized as returning original player");
  assert(reconnectResult.playerId === alexPlayerId, "Retained same playerId");

  const sessionQuery = await client.query(api.games.getPlayerSession, {
    code: roomCode,
    playerToken: alexToken,
  });
  assert(sessionQuery !== null, "getPlayerSession query successfully verified token");
  assert(sessionQuery.scoresCount === 1, `Session state retained (1 score recorded)`);

  // --- Test 8: Multiple Runs / Retries in Same Room ---
  console.log("\nTest 8: Multiple Runs in Same Room: Alex starts a 2nd attempt with new name");
  const secondAttempt = await client.mutation(api.games.joinGame, {
    code: roomCode,
    playerName: "Alex v2",
    isNewAttempt: true,
  });

  assert(secondAttempt.playerName === "Alex v2", "Alex started new run under 'Alex v2'");
  assert(secondAttempt.playerId !== alexPlayerId, "New run has its own independent playerId");

  // Check live room standings
  const roomData = await client.query(api.games.getGame, { code: roomCode });
  const allPlayerNames = roomData.players.map((p) => p.playerName);
  assert(allPlayerNames.includes("Alex"), "Original 'Alex' run is preserved on leaderboard");
  assert(allPlayerNames.includes("Alex v2"), "New 'Alex v2' run is also present on leaderboard");
  assert(allPlayerNames.includes("Alex 2"), "Player 3 ('Alex 2') is also present on leaderboard");

  // Token sanitization check
  const hasLeakedTokens = roomData.players.some((p) => "playerToken" in p && p.playerToken !== undefined);
  assert(!hasLeakedTokens, "Public room subscription cleanly sanitizes out private playerTokens");

  console.log(`\n========================================`);
  console.log(`Verification Summary: ${passed} passed, ${failed} failed.`);
  console.log(`========================================\n`);

  if (failed > 0) {
    process.exit(1);
  }
}

runTests().catch((err) => {
  console.error("Test execution failed:", err);
  process.exit(1);
});
