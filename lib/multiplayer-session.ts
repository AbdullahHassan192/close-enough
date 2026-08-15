import type { PlayerId, PlayerSession } from "./types";

const ROOM_SESSION_PREFIX = "close_enough_room_session_";
const GLOBAL_NAME_KEY = "close_enough_player_name";

export function getStoredPlayerSession(code: string): PlayerSession | null {
  if (typeof window === "undefined" || !code) return null;
  try {
    const raw = localStorage.getItem(`${ROOM_SESSION_PREFIX}${code.toUpperCase().trim()}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && parsed.playerId && parsed.playerToken && parsed.playerName) {
      return parsed as PlayerSession;
    }
    return null;
  } catch (e) {
    console.error("Error reading stored player session:", e);
    return null;
  }
}

export function savePlayerSession(code: string, session: PlayerSession): void {
  if (typeof window === "undefined" || !code) return;
  try {
    const formattedCode = code.toUpperCase().trim();
    localStorage.setItem(`${ROOM_SESSION_PREFIX}${formattedCode}`, JSON.stringify(session));
    if (session.playerName) {
      localStorage.setItem(GLOBAL_NAME_KEY, session.playerName);
    }
  } catch (e) {
    console.error("Error saving player session:", e);
  }
}

export function clearPlayerSession(code: string): void {
  if (typeof window === "undefined" || !code) return;
  try {
    const formattedCode = code.toUpperCase().trim();
    localStorage.removeItem(`${ROOM_SESSION_PREFIX}${formattedCode}`);
  } catch (e) {
    console.error("Error clearing player session:", e);
  }
}

export function getStoredGlobalPlayerName(): string {
  if (typeof window === "undefined") return "";
  return (localStorage.getItem(GLOBAL_NAME_KEY) || "").slice(0, 10);
}

export function saveStoredGlobalPlayerName(name: string): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(GLOBAL_NAME_KEY, name.slice(0, 10));
}

export function generateClientToken(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `tok_${crypto.randomUUID().replace(/-/g, "")}`;
  }
  const chars = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  let result = "tok_";
  for (let i = 0; i < 24; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}
