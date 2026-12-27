"use client";

import SoundToggle from "@/components/sound-toggle";
import { validationMessage } from "@/lib/validation";
import { playSound } from "@/lib/sound";
import { motion } from "framer-motion";
import React, { useEffect, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { getConsolidatedVisual } from "@/lib/game-utils";
import {
  clearPlayerSession,
  getStoredGlobalPlayerName,
  getStoredPlayerSession,
  savePlayerSession,
} from "@/lib/multiplayer-session";
import type { PlayerId } from "@/lib/types";

interface MultiplayerLobbyProps {
  code: string;
  initialPlayerId?: PlayerId | null;
  initialPlayerToken?: string | null;
  initialName?: string;
  onStartGame: (code: string, playerId: PlayerId, name: string, playerToken: string) => void;
  onBackToHome: () => void;
}

export default function MultiplayerLobby({
  code,
  initialPlayerId,
  initialPlayerToken,
  initialName,
  onStartGame,
  onBackToHome,
}: MultiplayerLobbyProps) {
  const gameData = useQuery(api.games.getGame, { code });
  const joinGameMutation = useMutation(api.games.joinGame);

  const [playerName, setPlayerName] = useState<string>(() => {
    if (initialName) return initialName;
    const session = getStoredPlayerSession(code);
    if (session?.playerName) return session.playerName;
    return getStoredGlobalPlayerName();
  });
  const [playerId, setPlayerId] = useState<PlayerId | null>(() => {
    if (initialPlayerId) return initialPlayerId;
    const session = getStoredPlayerSession(code);
    return session?.playerId || null;
  });
  const [playerToken, setPlayerToken] = useState<string | null>(() => {
    if (initialPlayerToken) return initialPlayerToken;
    const session = getStoredPlayerSession(code);
    return session?.playerToken || null;
  });
  const [copiedLink, setCopiedLink] = useState<boolean>(false);
  const [copiedCode, setCopiedCode] = useState<boolean>(false);
  const [error, setError] = useState<string>("");
  const [suggestedName, setSuggestedName] = useState<string>("");
  const [isJoining, setIsJoining] = useState<boolean>(false);

  const game = gameData?.game;
  const players = gameData?.players || [];
  const currentPlayer = players.find((p) => p._id === playerId);

  const copyLink = () => {
    const url =
      typeof window !== "undefined"
        ? `${window.location.origin}/?game=${code}`
        : `/?game=${code}`;
    navigator.clipboard.writeText(url);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const copyCode = () => {
    navigator.clipboard.writeText(code);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  const handleJoin = async (e: React.FormEvent, overrideName?: string, isNewRun = false) => {
    if (e) e.preventDefault();
    const nameToUse = (overrideName || playerName).trim().slice(0, 10);
    if (!nameToUse) {
      playSound("error");
      setError(validationMessage("emptyName"));
      e?.currentTarget.querySelector("input")?.focus();
      return;
    }
    setIsJoining(true);
    setError("");
    setSuggestedName("");

    try {
      const result = await joinGameMutation({
        code,
        playerName: nameToUse,
        playerToken: isNewRun ? undefined : playerToken || undefined,
        isNewAttempt: isNewRun,
      });

      if (result && "success" in result && !result.success) {
        if (result.error === "NAME_TAKEN") {
          setError(result.message);
          setSuggestedName(result.suggestedName || "");
        } else {
          setError(result.message || "Could not join game.");
        }
        setIsJoining(false);
        return;
      }

      const effectiveToken = ("playerToken" in result && result.playerToken) ? result.playerToken : "";
      const effectivePlayerId = ("playerId" in result ? result.playerId : null) as PlayerId;

      if (!effectivePlayerId) {
        setError("Could not join game. Please try again.");
        setIsJoining(false);
        return;
      }

      savePlayerSession(code, {
        playerId: effectivePlayerId,
        playerToken: effectiveToken,
        playerName: nameToUse,
      });

      setPlayerId(effectivePlayerId);
      setPlayerToken(effectiveToken || null);
      setPlayerName(nameToUse);
      onStartGame(code, effectivePlayerId, nameToUse, effectiveToken);
    } catch (err: unknown) {
      let rawMsg = "";
      if (err && typeof err === "object" && "data" in err && typeof (err as { data: unknown }).data === "string") {
        rawMsg = (err as { data: string }).data;
      } else if (err instanceof Error) {
        rawMsg = err.message;
      } else {
        rawMsg = String(err);
      }

      if (rawMsg.includes("NAME_TAKEN:")) {
        const suggestedMatch = rawMsg.match(/Suggested:\s*"([^"\r\n]+)"/i);
        const suggested = suggestedMatch ? suggestedMatch[1].trim() : "";
        const reasonMatch = rawMsg.match(/NAME_TAKEN:\s*([^.\r\n]+(?:\.|\s|$))/i);
        const mainMsg = reasonMatch ? reasonMatch[1].trim() : `Name "${nameToUse}" is already taken in this room.`;

        setError(mainMsg);
        setSuggestedName(suggested);
      } else {
        console.error("Failed to join game:", err);
        const cleanMsg = rawMsg
          .replace(/^\[CONVEX[^\]]*\]\s*/i, "")
          .replace(/^Uncaught ConvexError:\s*/i, "")
          .replace(/Server Error Called by client/i, "Unable to join room. Please check the code or try again.")
          .trim();
        setError(cleanMsg || "Could not join game.");
      }
      setIsJoining(false);
    }
  };

  const handleStartNewAttempt = () => {
    clearPlayerSession(code);
    setPlayerId(null);
    setPlayerToken(null);
    setError("");
    setSuggestedName("");
    // Suggest a new attempt name
    if (playerName) {
      setPlayerName(`${playerName.slice(0, 7)} 2`.slice(0, 10));
    }
  };

  if (gameData === undefined) {
    return (
      <div className="flex h-full w-full items-center justify-center rounded-[2rem] bg-[#0c0c0c] p-8 ring-1 ring-white/10">
        <p className="animate-pulse font-mono text-xs uppercase tracking-widest text-white/50">
          Loading game lobby...
        </p>
      </div>
    );
  }

  if (gameData === null || !game) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center gap-4 rounded-[2rem] bg-[#0c0c0c] p-8 text-center ring-1 ring-white/10">
        <p className="font-display text-xl text-red-400">Game Not Found</p>
        <p className="text-xs text-white/60">
          No active game found for code <span className="font-mono font-bold text-white">{code}</span>.
        </p>
        <button
          type="button"
          onClick={onBackToHome}
          className="mt-2 rounded-xl bg-white px-6 py-2.5 text-xs font-bold uppercase tracking-wider text-black"
        >
          Back to Home
        </button>
      </div>
    );
  }

  const hasJoined = Boolean(playerId && playerToken && currentPlayer);
  const isCompleted = currentPlayer?.status === "completed";
  const totalExpectedTurns = (game.selectedModes?.length || 5) * (game.turnsPerMode || 3);
  const currentTurnsPlayed = currentPlayer?.scores?.length || 0;

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.97 }}
      animate={{ opacity: 1, scale: 1 }}
      className="flex h-full w-full flex-col justify-between overflow-y-auto rounded-[2rem] bg-[#0c0c0c] p-6 ring-1 ring-white/12 sm:p-8"
    >
      <div className="space-y-6">
        <div className="flex items-center justify-between border-b border-white/10 pb-4">
          <div>
            <p className="text-[0.62rem] font-semibold uppercase tracking-[0.3em] text-white/45">
              Multiplayer Room
            </p>
            <h2 className="font-display text-2xl tracking-tight text-white sm:text-3xl">
              GAME CODE: <span className="text-emerald-400 font-mono tracking-widest">{game.code}</span>
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <SoundToggle />
            <button
              type="button"
              onClick={onBackToHome}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-white/5 text-white/60 hover:bg-white/10 hover:text-white"
            >
              ✕
            </button>
          </div>
        </div>

        {/* Share Section */}
        <div className="space-y-3 rounded-2xl bg-white/[0.04] p-4 ring-1 ring-white/10">
          <p className="text-[0.64rem] font-semibold uppercase tracking-[0.25em] text-white/50">
            Share Code / Invite Friends
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={copyLink}
              className="flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-white text-xs font-bold uppercase tracking-wider text-black transition-transform hover:scale-[1.01]"
            >
              {copiedLink ? "✓ Link Copied!" : "Copy Game Link"}
            </button>
            <button
              type="button"
              onClick={copyCode}
              className="flex h-11 items-center justify-center rounded-xl bg-white/10 px-4 font-mono text-xs font-bold uppercase tracking-widest text-white hover:bg-white/18 ring-1 ring-white/14"
            >
              {copiedCode ? "✓ Copied" : game.code}
            </button>
          </div>
        </div>

        {/* Name Input if not joined yet */}
        {!hasJoined ? (
          <form noValidate onSubmit={(e) => handleJoin(e)} className="space-y-3 rounded-2xl bg-white/[0.04] p-4 ring-1 ring-white/10">
            <label htmlFor="player-name" className="block text-[0.68rem] font-semibold uppercase tracking-[0.25em] text-white/60">
              Enter Your Name <span className="text-white/35">(Max 10 chars)</span>
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                maxLength={10}
                id="player-name"
                aria-required="true"
                aria-invalid={!!error}
                aria-describedby={error ? "player-name-error" : undefined}
                value={playerName}
                onChange={(e) => {
                  setPlayerName(e.target.value.slice(0, 10));
                  setError("");
                  setSuggestedName("");
                }}
                placeholder="e.g. Jordan"
                className="h-12 min-w-0 flex-1 rounded-xl bg-white/[0.06] px-4 font-mono text-sm uppercase tracking-wider text-white placeholder-white/25 outline-none ring-1 ring-white/14 focus:ring-2 focus:ring-white/40"
              />
              <button
                type="submit"
                disabled={isJoining}
                className="font-display h-12 rounded-xl bg-white px-6 text-xs font-black uppercase tracking-wider text-black disabled:opacity-50"
              >
                {isJoining ? "Joining..." : "Join Game"}
              </button>
            </div>

            {/* Collision warning + 1-click suggested nickname button */}
            {error ? (
              <div className="space-y-2 rounded-xl bg-red-500/10 p-3 ring-1 ring-red-500/25">
                <p id="player-name-error" role="alert" className="text-xs font-medium text-rose-300">{error}</p>
                {suggestedName ? (
                  <button
                    type="button"
                    onClick={() => {
                      setPlayerName(suggestedName);
                      setError("");
                      handleJoin(null as unknown as React.FormEvent, suggestedName, false);
                    }}
                    className="flex items-center gap-2 rounded-lg bg-white/15 px-3 py-2 text-xs font-bold text-white ring-1 ring-white/30 transition hover:bg-white/25 active:scale-95"
                  >
                    <span>Use suggested:</span>
                    <span className="font-mono text-emerald-300 font-black tracking-wider">
                      {suggestedName}
                    </span>
                    <span className="text-[0.65rem] text-white/60 font-normal">→ Click to Join</span>
                  </button>
                ) : null}
              </div>
            ) : null}
          </form>
        ) : (
          <div className="flex items-center justify-between rounded-2xl bg-white/[0.05] p-4 ring-1 ring-white/12">
            <div>
              <p className="text-[0.62rem] font-semibold uppercase tracking-[0.25em] text-white/45">
                Connected As
              </p>
              <p className="font-display text-base font-black tracking-wide text-white uppercase">
                {currentPlayer?.playerName}{" "}
                <span className="text-xs font-normal text-emerald-400">
                  {isCompleted ? "• Completed" : `• Playing Turn ${currentTurnsPlayed + 1}/${totalExpectedTurns}`}
                </span>
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  if (currentPlayer) {
                    onStartGame(code, currentPlayer._id, currentPlayer.playerName, playerToken || "");
                  }
                }}
                className="font-display rounded-xl bg-white px-4 py-2 text-xs font-black uppercase tracking-wider text-black transition hover:bg-white/90 active:scale-95 shadow-md"
              >
                {isCompleted ? "View Results" : "Resume Game"}
              </button>
              <button
                type="button"
                onClick={handleStartNewAttempt}
                className="rounded-xl bg-white/10 px-3.5 py-2 text-[0.65rem] font-bold uppercase tracking-wider text-white/80 hover:bg-white/20 ring-1 ring-white/15"
              >
                Change Name
              </button>
            </div>
          </div>
        )}

        {/* Players Joined in Room with Live Scores & Turn Progress */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-[0.68rem] font-semibold uppercase tracking-[0.25em] text-white/60">
              Room Players ({players.length})
            </p>
            <span className="flex items-center gap-1.5 text-[0.6rem] font-medium text-emerald-400">
              <span className="h-1.5 w-1.5 animate-ping rounded-full bg-emerald-400" />
              Live Scores
            </span>
          </div>

          <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
            {players.map((p, index) => {
              const isSelf = p._id === playerId;
              const visual = getConsolidatedVisual(p.averageScore);
              const rank = index + 1;
              const turnsPlayed = p.scores?.length || 0;

              return (
                <motion.div
                  key={p._id}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ type: "spring", stiffness: 160, damping: 20, delay: index * 0.04 }}
                  className={`flex items-center justify-between gap-3 rounded-2xl px-4.5 py-3.5 border transition-all ${
                    isSelf
                      ? "bg-white/[0.08] border-white/20 text-white font-bold"
                      : "bg-white/[0.03] border-white/[0.07] text-white/80"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`flex h-7 w-7 items-center justify-center rounded-lg font-mono text-xs font-black ${
                        rank === 1
                          ? "bg-amber-400 text-black"
                          : rank === 2
                          ? "bg-slate-300 text-black"
                          : rank === 3
                          ? "bg-amber-700 text-white"
                          : "bg-white/10 text-white/50"
                      }`}
                    >
                      {rank}
                    </div>

                    <div>
                      <p className="text-xs font-bold tracking-wide uppercase">
                        {p.playerName}{" "}
                        {isSelf ? <span className="text-[0.6rem] font-normal text-white/45">(You)</span> : null}
                      </p>
                      <p className="text-[0.6rem] font-semibold tracking-widest text-white/35">
                        {p.status === "completed"
                          ? `Completed (${turnsPlayed}/${totalExpectedTurns} Turns)`
                          : turnsPlayed > 0
                          ? `Turn ${turnsPlayed}/${totalExpectedTurns}`
                          : "Ready to Play"}
                      </p>
                    </div>
                  </div>

                  <div className="text-right">
                    <span className={`font-display text-xl font-black ${turnsPlayed > 0 ? visual.scoreClass : "text-white/25"}`}>
                      {turnsPlayed > 0 ? p.averageScore : "-"}
                    </span>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="mt-6 flex items-center gap-3 border-t border-white/10 pt-4">
        <button
          type="button"
          onClick={onBackToHome}
          className="flex h-12 min-h-[3rem] items-center justify-center rounded-xl bg-white/5 px-5 text-xs font-semibold uppercase tracking-[0.2em] text-white/60 hover:bg-white/10 active:scale-[0.98]"
        >
          Home
        </button>

        {hasJoined && playerId && playerToken ? (
          <button
            type="button"
            onClick={() => onStartGame(code, playerId, playerName, playerToken)}
            className="font-display flex h-12 min-h-[3rem] flex-1 items-center justify-center rounded-xl bg-white px-6 text-xs font-black uppercase tracking-[0.18em] text-black transition-transform hover:scale-[1.01] active:scale-[0.98]"
          >
            {isCompleted ? "View Full Standings" : "Continue Playing"}
          </button>
        ) : null}
      </div>
    </motion.div>
  );
}
