"use client";

import { motion } from "framer-motion";
import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { getConsolidatedVisual } from "@/lib/game-utils";

export default function MultiplayerLobby({ code, initialPlayerId, initialName, onStartGame, onBackToHome }) {
  const gameData = useQuery(api.games.getGame, { code });
  const joinGameMutation = useMutation(api.games.joinGame);

  const [playerName, setPlayerName] = useState(() => initialName || "");
  const [playerId, setPlayerId] = useState(() => initialPlayerId || null);
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [error, setError] = useState("");
  const [isJoining, setIsJoining] = useState(false);

  const game = gameData?.game;
  const players = gameData?.players || [];

  const shareableUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/?game=${code}`
      : `/?game=${code}`;

  const copyLink = () => {
    navigator.clipboard.writeText(shareableUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const copyCode = () => {
    navigator.clipboard.writeText(code);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  const handleJoin = async (e) => {
    e.preventDefault();
    const name = playerName.trim().slice(0, 10);
    if (!name) {
      setError("Please enter your name (max 10 chars).");
      return;
    }
    setIsJoining(true);
    setError("");

    try {
      const result = await joinGameMutation({ code, playerName: name });
      if (typeof window !== "undefined") {
        localStorage.setItem("close_enough_player_name", name);
      }
      setPlayerId(result.playerId);
      onStartGame(code, result.playerId, name);
    } catch (err) {
      console.error("Failed to join game:", err);
      setError(err.message || "Could not join game.");
      setIsJoining(false);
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

  if (gameData === null) {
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

  const hasJoined = Boolean(playerId);
  const totalExpectedTurns = (game.selectedModes?.length || 5) * (game.turnsPerMode || 3);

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

          <button
            type="button"
            onClick={onBackToHome}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-white/5 text-white/60 hover:bg-white/10 hover:text-white"
          >
            ✕
          </button>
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
          <form onSubmit={handleJoin} className="space-y-3 rounded-2xl bg-white/[0.04] p-4 ring-1 ring-white/10">
            <label className="block text-[0.68rem] font-semibold uppercase tracking-[0.25em] text-white/60">
              Enter Your Name <span className="text-white/35">(Max 10 chars)</span>
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                maxLength={10}
                value={playerName}
                onChange={(e) => setPlayerName(e.target.value.slice(0, 10))}
                placeholder="e.g. Jordan"
                className="h-12 flex-1 rounded-xl bg-white/[0.06] px-4 font-mono text-sm uppercase tracking-wider text-white placeholder-white/25 outline-none ring-1 ring-white/14 focus:ring-2 focus:ring-white/40"
              />
              <button
                type="submit"
                disabled={isJoining}
                className="font-display h-12 rounded-xl bg-white px-6 text-xs font-black uppercase tracking-wider text-black disabled:opacity-50"
              >
                {isJoining ? "Joining..." : "Join Game"}
              </button>
            </div>
            {error ? <p className="text-xs text-red-400">{error}</p> : null}
          </form>
        ) : null}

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
          className="h-13 rounded-xl bg-white/5 px-5 text-xs font-semibold uppercase tracking-[0.2em] text-white/60 hover:bg-white/10"
        >
          Home
        </button>

        {hasJoined ? (
          <button
            type="button"
            onClick={() => onStartGame(code, playerId, playerName)}
            className="font-display h-13 flex-1 rounded-xl bg-white text-xs font-black uppercase tracking-[0.18em] text-black transition-transform hover:scale-[1.01]"
          >
            Start Playing
          </button>
        ) : null}
      </div>
    </motion.div>
  );
}
