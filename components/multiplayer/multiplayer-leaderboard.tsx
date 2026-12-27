"use client";

import SoundToggle from "@/components/sound-toggle";
import { motion } from "framer-motion";
import React, { useState, useMemo } from "react";
import ResultFlash from "@/components/result-flash";
import { getConsolidatedVisual } from "@/lib/game-utils";
import type { PlayerId, PublicPlayerDoc } from "@/lib/types";

interface MultiplayerLeaderboardProps {
  game: {
    code: string;
    hostName: string;
    selectedModes: string[];
    turnsPerMode: number;
    status: string;
    createdAt: number;
    lastActiveAt?: number;
  };
  players: PublicPlayerDoc[];
  currentPlayerId: PlayerId;
  onPlayAgain: () => void;
  onPlayAgainInRoom?: () => void;
}

export default function MultiplayerLeaderboard({
  game,
  players,
  currentPlayerId,
  onPlayAgain,
  onPlayAgainInRoom,
}: MultiplayerLeaderboardProps) {
  const [copiedLink, setCopiedLink] = useState<boolean>(false);
  const [copiedCode, setCopiedCode] = useState<boolean>(false);

  const currentPlayer = players.find((p) => p._id === currentPlayerId);
  const playerAverage = currentPlayer ? currentPlayer.averageScore : 0;
  const consolidatedVisual = useMemo(() => getConsolidatedVisual(playerAverage), [playerAverage]);

  const copyLink = () => {
    const url =
      typeof window !== "undefined"
        ? `${window.location.origin}/?game=${game.code}`
        : `/?game=${game.code}`;
    navigator.clipboard.writeText(url);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const copyCode = () => {
    navigator.clipboard.writeText(game.code);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  return (
    <section className="relative flex h-full w-full overflow-hidden rounded-[2.1rem] bg-[#0a0a0a] ring-1 ring-white/10 shadow-[0_38px_95px_-45px_rgba(0,0,0,0.95)]">
      <ResultFlash flashKey={1} tone={consolidatedVisual.tone} />

      <div className="relative z-10 flex h-full w-full flex-col lg:grid lg:grid-cols-[1fr_1.2fr] overflow-y-auto">
        {/* Left Side: Personal Result & Snarky Comment */}
        <div className="flex flex-col justify-between border-b border-white/10 p-5 sm:p-7 lg:border-b-0 lg:border-r lg:p-9 xl:p-11">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ type: "spring", stiffness: 130, damping: 18 }}
            className="space-y-4"
          >
            <div className="flex items-center justify-between">
              <span className="text-[0.64rem] font-semibold uppercase tracking-[0.3em] text-white/50">
                Multiplayer Results
              </span>
              <span className="rounded-full bg-white/10 px-3 py-1 text-[0.62rem] font-mono tracking-widest text-white/80">
                ROOM: {game.code}
              </span>
              <SoundToggle />
            </div>

            <div className="space-y-1">
              <p className="text-xs font-semibold uppercase tracking-[0.25em] text-white/45">
                {currentPlayer?.playerName || "Your"} Average
              </p>
              <div
                className={`font-display text-[clamp(3.5rem,12vw,7.5rem)] font-black leading-[0.86] tracking-tight ${consolidatedVisual.scoreClass}`}
              >
                {playerAverage}
              </div>
            </div>

            <div className="space-y-1">
              <p className="text-[0.68rem] font-semibold uppercase tracking-[0.3em] text-white/55">
                {consolidatedVisual.label}
              </p>
            </div>

            <p className="max-w-lg text-xs leading-relaxed text-white/65 sm:text-sm">
              {consolidatedVisual.remark}
            </p>
          </motion.div>

          {/* Share Game Code & Link Box */}
          <div className="mt-6 space-y-3 rounded-2xl bg-white/[0.04] p-4 ring-1 ring-white/10">
            <p className="text-[0.62rem] font-semibold uppercase tracking-[0.25em] text-white/50">
              Invite Friends to This Game
            </p>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={copyLink}
                className="flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-white text-black font-semibold text-xs tracking-wider uppercase transition-transform hover:scale-[1.01]"
              >
                {copiedLink ? "✓ Link Copied!" : "Copy Game Link"}
              </button>

              <button
                type="button"
                onClick={copyCode}
                className="flex h-11 items-center justify-center rounded-xl bg-white/10 px-4 font-mono text-xs font-bold uppercase tracking-widest text-white hover:bg-white/18 ring-1 ring-white/14"
              >
                {copiedCode ? "✓ Code Copied" : game.code}
              </button>
            </div>
          </div>
        </div>

        {/* Right Side: Live Standings / Leaderboard */}
        <div className="flex flex-col justify-between p-5 sm:p-7 lg:p-9 xl:p-11">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-[0.3em] text-white/50">
                Live Game Standings ({players.length} Players)
              </p>
              <span className="flex items-center gap-1.5 text-[0.62rem] font-medium text-emerald-400">
                <span className="h-2 w-2 animate-ping rounded-full bg-emerald-400" />
                Live Sync
              </span>
            </div>

            {/* Standings Table */}
            <div className="space-y-2 max-h-[380px] overflow-y-auto pr-1">
              {players.map((p, index) => {
                const isSelf = p._id === currentPlayerId;
                const visual = getConsolidatedVisual(p.averageScore);
                const rank = index + 1;

                return (
                  <motion.div
                    key={p._id}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ type: "spring", stiffness: 160, damping: 20, delay: index * 0.05 }}
                    className={`flex items-center justify-between gap-3 rounded-2xl px-4.5 py-3.5 border transition-all ${
                      isSelf
                        ? "bg-white/[0.08] border-white/20 text-white shadow-md"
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
                          {p.status === "completed" ? "Completed" : `${p.scores?.length || 0} Turns Played`}
                        </p>
                      </div>
                    </div>

                    <div className="text-right">
                      <span className={`font-display text-xl font-black ${visual.scoreClass}`}>
                        {p.averageScore}
                      </span>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </div>

          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            {onPlayAgainInRoom ? (
              <button
                type="button"
                onClick={onPlayAgainInRoom}
                className="font-display flex h-14 min-h-[3.5rem] w-full flex-1 items-center justify-center rounded-2xl bg-white/12 px-6 py-4 text-xs sm:text-sm font-black uppercase tracking-[0.16em] text-white ring-1 ring-white/20 transition-all hover:bg-white/20 hover:scale-[1.01] active:scale-[0.98]"
              >
                Play Again
              </button>
            ) : null}
            <button
              type="button"
              onClick={onPlayAgain}
              className="font-display flex h-14 min-h-[3.5rem] w-full flex-1 items-center justify-center rounded-2xl bg-white px-6 py-4 text-xs sm:text-sm font-black uppercase tracking-[0.16em] text-black transition-all hover:scale-[1.01] active:scale-[0.98]"
            >
              Main Menu
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
