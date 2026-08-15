"use client";

import { AnimatePresence, LayoutGroup, motion } from "framer-motion";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import AngleMode from "@/components/modes/angle-mode";
import BalanceMode from "@/components/modes/balance-mode";
import CenterMode from "@/components/modes/center-mode";
import PourMode from "@/components/modes/pour-mode";
import SizeMode from "@/components/modes/size-mode";
import SliderMode from "@/components/modes/slider-mode";
import TimeMode from "@/components/modes/time-mode";
import RoundOrchestrator from "@/components/round-orchestrator";
import { useConvexStatus } from "@/components/convex-client-provider";

import MultiplayerSetup from "@/components/multiplayer/multiplayer-setup";
import MultiplayerLobby from "@/components/multiplayer/multiplayer-lobby";
import MultiplayerGame from "@/components/multiplayer/multiplayer-game";

import {
  createAngleTarget,
  createBalanceWeightTarget,
  createCenterTarget,
  createPourTarget,
  createSizeTargetMultiplier,
  createSliderTarget,
  createTimeTargetSeconds,
} from "@/lib/game-utils";
import { getStoredGlobalPlayerName, getStoredPlayerSession } from "@/lib/multiplayer-session";
import type {
  BalanceTarget,
  GameMode,
  InitialTargetsMap,
  MultiplayerViewState,
  PlayerId,
  PourTarget,
  RoundScoreRecord,
} from "@/lib/types";
import type { DetailedCenterTarget } from "@/lib/game-utils";

interface ModeOption {
  key: GameMode;
  label: string;
}

const modeOptions: ModeOption[] = [
  { key: "slider", label: "Slider Match" },
  { key: "pour", label: "Volume Pour" },
  { key: "center", label: "Center Spot" },
  { key: "balance", label: "Balance Match" },
  { key: "angle", label: "Angle Match" },
  { key: "time", label: "Time Guess" },
  { key: "size", label: "Size Match" },
];

interface GameSelectorAppProps {
  initialTargets: InitialTargetsMap;
  initialGameCode?: string;
}

export default function GameSelectorApp({
  initialTargets: _initialTargets,
  initialGameCode,
}: GameSelectorAppProps) {
  const { isConfigured: isConvexConfigured } = useConvexStatus();

  // App view modes: "home" | "solo" | "mp-setup" | "mp-lobby" | "mp-playing"
  const [viewState, setViewState] = useState<MultiplayerViewState>(() =>
    initialGameCode ? "mp-lobby" : "home"
  );
  const [currentGameMode, setCurrentGameMode] = useState<GameMode>("slider");
  const [isMenuOpen, setIsMenuOpen] = useState<boolean>(false);

  // Multiplayer active room state
  const [mpCode, setMpCode] = useState<string>(() => initialGameCode || "");
  const [mpPlayerId, setMpPlayerId] = useState<PlayerId | null>(null);
  const [mpPlayerToken, setMpPlayerToken] = useState<string>("");
  const [mpPlayerName, setMpPlayerName] = useState<string>("");
  const [inputCode, setInputCode] = useState<string>("");
  const [codeError, setCodeError] = useState<string>("");

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsMenuOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const activeModeLabel = useMemo(() => {
    return modeOptions.find((option) => option.key === currentGameMode)?.label ?? "Slider Match";
  }, [currentGameMode]);

  const createModeTarget = useCallback((modeKey: GameMode) => {
    if (modeKey === "pour") return createPourTarget();
    if (modeKey === "center") return createCenterTarget();
    if (modeKey === "angle") return createAngleTarget();
    if (modeKey === "time") return createTimeTargetSeconds();
    if (modeKey === "balance") return createBalanceWeightTarget();
    if (modeKey === "size") return createSizeTargetMultiplier();
    return createSliderTarget();
  }, []);

  const renderMode = useCallback(
    (
      target: unknown,
      onRoundComplete: (result: RoundScoreRecord) => void,
      onNextRound: (() => void) | null,
      nextRoundLabel: string | null
    ) => {
      const mode = currentGameMode;
      if (mode === "pour") {
        return (
          <PourMode
            initialTarget={target as PourTarget}
            onRoundComplete={onRoundComplete}
            onNextRound={onNextRound ?? undefined}
            nextRoundLabel={nextRoundLabel ?? undefined}
          />
        );
      }
      if (mode === "center") {
        return (
          <CenterMode
            initialTarget={target as DetailedCenterTarget}
            onRoundComplete={onRoundComplete}
            onNextRound={onNextRound ?? undefined}
            nextRoundLabel={nextRoundLabel ?? undefined}
          />
        );
      }
      if (mode === "angle") {
        return (
          <AngleMode
            initialTarget={target as number}
            onRoundComplete={onRoundComplete}
            onNextRound={onNextRound ?? undefined}
            nextRoundLabel={nextRoundLabel ?? undefined}
          />
        );
      }
      if (mode === "time") {
        return (
          <TimeMode
            initialTarget={target as number}
            onRoundComplete={onRoundComplete}
            onNextRound={onNextRound ?? undefined}
            nextRoundLabel={nextRoundLabel ?? undefined}
          />
        );
      }
      if (mode === "balance") {
        return (
          <BalanceMode
            initialTarget={target as BalanceTarget}
            onRoundComplete={onRoundComplete}
            onNextRound={onNextRound ?? undefined}
            nextRoundLabel={nextRoundLabel ?? undefined}
          />
        );
      }
      if (mode === "size") {
        return (
          <SizeMode
            initialTarget={target as number}
            onRoundComplete={onRoundComplete}
            onNextRound={onNextRound ?? undefined}
            nextRoundLabel={nextRoundLabel ?? undefined}
          />
        );
      }
      return (
        <SliderMode
          initialTarget={target as number}
          onRoundComplete={onRoundComplete}
          onNextRound={onNextRound ?? undefined}
          nextRoundLabel={nextRoundLabel ?? undefined}
        />
      );
    },
    [currentGameMode]
  );

  const createTargetForCurrentMode = useCallback(() => {
    return createModeTarget(currentGameMode);
  }, [currentGameMode, createModeTarget]);

  const selectMode = (modeKey: GameMode) => {
    setCurrentGameMode(modeKey);
    setIsMenuOpen(false);
  };

  const handleJoinByCode = (e: React.FormEvent) => {
    e.preventDefault();
    const formatted = inputCode.trim().toUpperCase();
    if (!formatted) {
      setCodeError("Enter a code");
      return;
    }
    setCodeError("");
    setMpCode(formatted);
    const session = getStoredPlayerSession(formatted);
    if (session) {
      setMpPlayerId(session.playerId);
      setMpPlayerToken(session.playerToken);
      setMpPlayerName(session.playerName);
      setViewState("mp-playing");
    } else {
      setViewState("mp-lobby");
    }
  };

  const onMpGameCreated = (code: string, playerId: PlayerId, playerName: string, playerToken: string) => {
    setMpCode(code);
    setMpPlayerId(playerId);
    setMpPlayerToken(playerToken);
    setMpPlayerName(playerName);
    setViewState("mp-playing");
  };

  const onStartMpGame = (code: string, playerId: PlayerId, playerName: string, playerToken: string) => {
    setMpCode(code);
    setMpPlayerId(playerId);
    setMpPlayerToken(playerToken);
    setMpPlayerName(playerName);
    setViewState("mp-playing");
  };

  const onPlayAgainInRoom = () => {
    setViewState("mp-lobby");
  };

  const exitMpGame = () => {
    setMpCode("");
    setMpPlayerId(null);
    setMpPlayerToken("");
    setViewState("home");
    if (typeof window !== "undefined" && window.location.search) {
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  };

  return (
    <LayoutGroup>
      <div className="relative flex h-full w-full flex-col">
        <AnimatePresence mode="wait" initial={false}>
          {viewState === "home" && (
            <motion.section
              key="intro"
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ type: "spring", stiffness: 150, damping: 22 }}
              className="flex h-full flex-col items-center justify-center px-4 text-center overflow-y-auto"
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.85 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ type: "spring", stiffness: 180, damping: 22 }}
                className="mb-3 flex items-center justify-center"
              >
                <img src="/logo.svg" alt="Close Enough Logo" className="h-12 w-12 rounded-xl shadow-lg ring-1 ring-white/20 sm:h-14 sm:w-14" />
              </motion.div>

              <motion.p layoutId="brand-title" className="font-display text-[clamp(2.5rem,11vw,6rem)] leading-[0.9] tracking-[-0.055em] text-white">
                CLOSE ENOUGH
              </motion.p>
              <p className="mt-2 text-[0.7rem] font-semibold uppercase tracking-[0.34em] text-white/55 sm:text-[0.8rem]">
                The Art of Estimation
              </p>

              {/* Mode Selection Buttons: Play Solo vs Multiplayer */}
              <div className="mt-8 flex flex-col items-center gap-4 w-full max-w-md">
                <div className="flex items-center gap-3 w-full">
                  <motion.button
                    type="button"
                    onClick={() => setViewState("solo")}
                    whileHover={{ y: -2 }}
                    whileTap={{ scale: 0.985 }}
                    className="font-display flex-1 h-14 rounded-2xl bg-white px-6 text-xs font-black uppercase tracking-[0.18em] text-black shadow-lg"
                  >
                    Play Solo
                  </motion.button>

                  <motion.button
                    type="button"
                    onClick={() => {
                      if (!isConvexConfigured) {
                        setCodeError("Run `npx convex dev` in your terminal to connect Convex first.");
                        return;
                      }
                      setViewState("mp-setup");
                    }}
                    whileHover={{ y: -2 }}
                    whileTap={{ scale: 0.985 }}
                    className="font-display flex-1 h-14 rounded-2xl bg-white/12 px-6 text-xs font-black uppercase tracking-[0.18em] text-white ring-1 ring-white/20 hover:bg-white/20"
                  >
                    Create Game
                  </motion.button>
                </div>

                {/* Join via Game Code Input */}
                <form onSubmit={handleJoinByCode} className="w-full space-y-2 rounded-2xl bg-white/[0.04] p-3.5 ring-1 ring-white/10">
                  <label className="block text-[0.62rem] font-semibold uppercase tracking-[0.25em] text-white/50 text-left">
                    Have a Game Code?
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      maxLength={6}
                      value={inputCode}
                      onChange={(e) => {
                        setInputCode(e.target.value.toUpperCase());
                        setCodeError("");
                      }}
                      placeholder="e.g. 7F3A9K"
                      className="h-11 flex-1 rounded-xl bg-white/[0.06] px-4 font-mono text-xs uppercase tracking-widest text-white placeholder-white/25 outline-none ring-1 ring-white/14 focus:ring-2 focus:ring-white/40"
                    />
                    <button
                      type="submit"
                      onClick={(e) => {
                        if (!isConvexConfigured) {
                          e.preventDefault();
                          setCodeError("Run `npx convex dev` in your terminal to connect Convex first.");
                          return;
                        }
                      }}
                      className="font-display h-11 rounded-xl bg-white/14 px-5 text-xs font-bold uppercase tracking-wider text-white hover:bg-white/25 ring-1 ring-white/18"
                    >
                      Join
                    </button>
                  </div>
                  {codeError ? (
                    <p className="text-left text-[0.68rem] text-red-400 font-medium leading-relaxed">
                      {codeError}
                    </p>
                  ) : null}
                </form>

                {/* Convex Pending Connection Banner if process.env.NEXT_PUBLIC_CONVEX_URL is absent */}
                {!isConvexConfigured ? (
                  <div className="w-full rounded-2xl bg-amber-500/10 p-4 text-left ring-1 ring-amber-500/20">
                    <div className="flex items-center gap-2">
                      <span className="h-2 w-2 rounded-full bg-amber-400 animate-pulse" />
                      <p className="text-[0.68rem] font-bold uppercase tracking-wider text-amber-300">
                        Convex Provider Ready
                      </p>
                    </div>
                    <p className="mt-1 text-[0.72rem] leading-relaxed text-amber-200/80">
                      To enable live multiplayer, run <code className="rounded bg-black/40 px-1.5 py-0.5 font-mono text-amber-300">npx convex dev</code> in your terminal. This creates your backend URL in <code className="rounded bg-black/40 px-1 py-0.5 font-mono text-amber-300">.env.local</code>.
                    </p>
                  </div>
                ) : null}
              </div>
            </motion.section>
          )}

          {viewState === "mp-setup" && (
            <MultiplayerSetup
              initialName={mpPlayerName}
              onGameCreated={onMpGameCreated}
              onCancel={() => setViewState("home")}
            />
          )}

          {viewState === "mp-lobby" && (
            <MultiplayerLobby
              code={mpCode}
              initialPlayerId={mpPlayerId}
              initialPlayerToken={mpPlayerToken}
              initialName={mpPlayerName}
              onStartGame={onStartMpGame}
              onBackToHome={exitMpGame}
            />
          )}

          {viewState === "mp-playing" && mpPlayerId && (
            <MultiplayerGame
              code={mpCode}
              playerId={mpPlayerId}
              playerToken={mpPlayerToken}
              onExit={exitMpGame}
              onPlayAgainInRoom={onPlayAgainInRoom}
            />
          )}

          {viewState === "solo" && (
            <motion.section
              key="experience"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ type: "spring", stiffness: 140, damping: 20 }}
              className="flex h-full min-h-0 flex-col gap-3 sm:gap-4"
            >
              <header className="relative z-30 flex items-center justify-between px-1 sm:px-2">
                <div className="flex items-center gap-2.5 cursor-pointer" onClick={() => setViewState("home")}>
                  <img src="/logo.svg" alt="Logo" className="h-6 w-6 rounded-lg ring-1 ring-white/20 sm:h-7 sm:w-7" />
                  <motion.p layoutId="brand-title" className="font-display text-[1.1rem] leading-none tracking-[-0.045em] text-white sm:text-[1.35rem]">
                    CLOSE ENOUGH
                  </motion.p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setViewState("home")}
                    className="flex h-10 items-center gap-2 rounded-full bg-white/[0.08] px-3.5 ring-1 ring-white/14 text-[0.62rem] font-semibold uppercase tracking-[0.2em] text-white/70 hover:text-white"
                  >
                    Menu
                  </button>

                  <div className="relative">
                    <motion.button
                      type="button"
                      onClick={() => setIsMenuOpen((open) => !open)}
                      whileTap={{ scale: 0.98 }}
                      className="flex h-10 items-center gap-3 rounded-full bg-white/[0.08] px-4 ring-1 ring-white/14"
                    >
                      <span className="text-[0.64rem] font-semibold uppercase tracking-[0.24em] text-white/82">Switch Game</span>
                      <motion.svg
                        width="12"
                        height="8"
                        viewBox="0 0 12 8"
                        fill="none"
                        animate={{ rotate: isMenuOpen ? 180 : 0 }}
                        className="text-white/70"
                      >
                        <path d="M1 1.25L6 6.25L11 1.25" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                      </motion.svg>
                    </motion.button>

                    <AnimatePresence>
                      {isMenuOpen ? (
                        <>
                          <motion.button
                            type="button"
                            onClick={() => setIsMenuOpen(false)}
                            className="fixed inset-0 z-30 bg-transparent"
                          />

                          <motion.div
                            initial={{ opacity: 0, y: -10, scale: 0.98 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, y: -6, scale: 0.98 }}
                            className="absolute right-0 top-[calc(100%+0.6rem)] z-40 w-56 rounded-2xl bg-[#101010] p-1.5 ring-1 ring-white/14"
                          >
                            {modeOptions.map((option) => {
                              const isActive = option.key === currentGameMode;
                              return (
                                <button
                                  key={option.key}
                                  type="button"
                                  onClick={() => selectMode(option.key)}
                                  className={`relative flex h-10 w-full items-center rounded-xl px-3 text-left ${
                                    isActive ? "bg-white/[0.11]" : "bg-transparent hover:bg-white/[0.06]"
                                  }`}
                                >
                                  <span className={`text-[0.68rem] font-semibold uppercase tracking-[0.21em] ${isActive ? "text-white" : "text-white/65"}`}>
                                    {option.label}
                                  </span>
                                </button>
                              );
                            })}
                          </motion.div>
                        </>
                      ) : null}
                    </AnimatePresence>
                  </div>
                </div>
              </header>

              <div className="px-1 sm:px-2 flex items-center justify-between">
                <div>
                  <p className="text-[0.62rem] font-semibold uppercase tracking-[0.3em] text-white/35">Now Playing (Solo)</p>
                  <p className="font-display text-[1.25rem] leading-none tracking-[-0.03em] text-white sm:text-[1.65rem]">{activeModeLabel}</p>
                </div>
              </div>

              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={currentGameMode}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -12 }}
                  className="min-h-0 flex-1"
                >
                  <RoundOrchestrator
                    modeKey={currentGameMode}
                    createTarget={createTargetForCurrentMode}
                    renderMode={renderMode}
                  />
                </motion.div>
              </AnimatePresence>
            </motion.section>
          )}
        </AnimatePresence>
      </div>
    </LayoutGroup>
  );
}
