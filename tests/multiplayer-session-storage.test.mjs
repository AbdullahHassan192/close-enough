import test, { describe, it, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import {
  clearPlayerSession,
  generateClientToken,
  getStoredGlobalPlayerName,
  getStoredPlayerSession,
  savePlayerSession,
  saveStoredGlobalPlayerName,
} from "../lib/multiplayer-session.ts";

describe("multiplayer-session: client token generation", () => {
  it("generates client tokens with prefix tok_ and correct length", () => {
    for (let i = 0; i < 50; i++) {
      const token = generateClientToken();
      assert.equal(token.startsWith("tok_"), true);
      assert.equal(token.length >= 28, true);
    }
  });

  it("generates unique tokens on successive calls", () => {
    const tokens = new Set();
    for (let i = 0; i < 100; i++) {
      tokens.add(generateClientToken());
    }
    assert.equal(tokens.size, 100);
  });
});

describe("multiplayer-session: storage and retrieval with mock localStorage", () => {
  let store = {};

  const mockLocalStorage = {
    getItem: (key) => (key in store ? store[key] : null),
    setItem: (key, val) => {
      store[key] = String(val);
    },
    removeItem: (key) => {
      delete store[key];
    },
    clear: () => {
      store = {};
    },
  };

  beforeEach(() => {
    store = {};
    globalThis.window = {
      localStorage: mockLocalStorage,
    };
    globalThis.localStorage = mockLocalStorage;
  });

  afterEach(() => {
    delete globalThis.window;
    delete globalThis.localStorage;
  });

  it("returns null when room code is empty or missing", () => {
    assert.equal(getStoredPlayerSession(""), null);
    assert.equal(getStoredPlayerSession("   "), null);
  });

  it("stores and retrieves player session with case-insensitive code", () => {
    const testSession = {
      playerId: "player_123",
      playerToken: "tok_testtoken123",
      playerName: "Morgan",
    };

    savePlayerSession("room42", testSession);

    // Retrieve using different casing and whitespace
    const retrieved = getStoredPlayerSession("ROOM42");
    assert.deepEqual(retrieved, testSession);

    const retrievedLower = getStoredPlayerSession("  room42  ");
    assert.deepEqual(retrievedLower, testSession);

    // Also verify global player name was updated
    assert.equal(getStoredGlobalPlayerName(), "Morgan");
  });

  it("safely handles corrupted or invalid JSON in storage", () => {
    mockLocalStorage.setItem("close_enough_room_session_BAD123", "{ invalid json");
    const result = getStoredPlayerSession("BAD123");
    assert.equal(result, null);
  });

  it("returns null when session is missing required fields", () => {
    mockLocalStorage.setItem(
      "close_enough_room_session_PARTIAL",
      JSON.stringify({ playerId: "p1", playerName: "Sam" }) // missing playerToken
    );
    const result = getStoredPlayerSession("PARTIAL");
    assert.equal(result, null);
  });

  it("clears stored session for a given room code", () => {
    savePlayerSession("DEL123", {
      playerId: "p1",
      playerToken: "tok_1",
      playerName: "Taylor",
    });
    assert.notEqual(getStoredPlayerSession("DEL123"), null);

    clearPlayerSession("del123");
    assert.equal(getStoredPlayerSession("DEL123"), null);
  });

  it("truncates stored global player names to 10 characters", () => {
    saveStoredGlobalPlayerName("Christopher");
    assert.equal(getStoredGlobalPlayerName(), "Christophe");
    assert.equal(getStoredGlobalPlayerName().length, 10);
  });
});
