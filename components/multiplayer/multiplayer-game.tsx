"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useCallback, useMemo, useRef, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";

import AngleMode from "@/components/modes/angle-mode";
import BalanceMode from "@/components/modes/balance-mode";
import CenterMode from "@/components/modes/center-mode";
import PourMode from "@/components/modes/pour-mode";
import SizeMode from "@/components/modes/size-mode";
import SliderMode from "@/components/modes/slider-mode";
import TimeMode from "@/components/modes/time-mode";

import MultiplayerLeaderboard from "./multiplayer-leaderboard";
import type {
  BalanceTarget,
  GameDoc,
  GameMode,
  PlayerId,
  PourTarget,
  PublicPlayerDoc,
  RoundScoreRecord,
} from "@/lib/types";
import type { DetailedCenterTarget } from "@/lib/game-utils";

const MODE_LABELS: Record<string, string> = {
  slider: "Slider Match",
  pour: "Volume Pour",
  center: "Center Spot",
  balance: "Balance Match",
  angle: "Angle Match",
  time: "Time Guess",
  size: "Size Match",
};

interface MultiplayerGameSessionProps {
  code: string;
  playerId: PlayerId;
  playerToken: string;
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
  player: PublicPlayerDoc;
  targetsMap: Record<string, unknown[]>;
  initialModeIndex: number;
  initialTurnIndex: number;
  onExit: () => void;
  onPlayAgainInRoom?: () => void;
}

function MultiplayerGameSession({
  code,
  playerId,
  playerToken,
  game,
  players,
  player,
  targetsMap,
  initialModeIndex,
  initialTurnIndex,
  onExit,
  onPlayAgainInRoom,
}: MultiplayerGameSessionProps) {
  const submitTurnScoreMutation = useMutation(api.games.submitTurnScore);

  const [phase, setPhase] = useState<"playing" | "round-result" | "leaderboard">("playing");
  const [currentModeIndex, setCurrentModeIndex] = useState<number>(initialModeIndex);
  const [currentTurnIndex, setCurrentTurnIndex] = useState<number>(initialTurnIndex);

  const selectedModes = game.selectedModes || [];
  const turnsPerMode = game.turnsPerMode || 3;

  const currentModeKey = (selectedModes[currentModeIndex] || "slider") as GameMode;
  const modeTargets = targetsMap[currentModeKey] || [];
  const currentTarget = modeTargets[currentTurnIndex];

  const onRoundComplete = useCallback(
    async (result: RoundScoreRecord) => {
      setPhase("round-result");
      try {
        await submitTurnScoreMutation({
          playerId,
          playerToken,
          mode: currentModeKey,
          turnIndex: currentTurnIndex,
          score: result.score,
          guessDisplay: String(result.guessDisplay),
          targetDisplay: String(result.targetDisplay),
        });
      } catch (err) {
        console.error("Failed to submit score:", err);
      }
    },
    [playerId, playerToken, currentModeKey, currentTurnIndex, submitTurnScoreMutation]
  );

  const advanceTurn = useCallback(() => {
    if (currentTurnIndex + 1 < turnsPerMode) {
      setCurrentTurnIndex((prev) => prev + 1);
      setPhase("playing");
    } else if (currentModeIndex + 1 < selectedModes.length) {
      setCurrentModeIndex((prev) => prev + 1);
      setCurrentTurnIndex(0);
      setPhase("playing");
    } else {
      setPhase("leaderboard");
    }
  }, [currentTurnIndex, turnsPerMode, currentModeIndex, selectedModes.length]);

  if (phase === "leaderboard") {
    return (
      <MultiplayerLeaderboard
        game={game}
        players={players}
        currentPlayerId={playerId}
        onPlayAgain={onExit}
        onPlayAgainInRoom={onPlayAgainInRoom}
      />
    );
  }

  const isRoundResult = phase === "round-result";
  const isLastTurnOfGame =
    currentModeIndex === selectedModes.length - 1 && currentTurnIndex === turnsPerMode - 1;
  const nextRoundLabel = isLastTurnOfGame ? "See Full Standings" : "Next Round";

  const renderActiveMode = () => {
    if (currentTarget === undefined) return null;

    if (currentModeKey === "pour") {
      return (
        <PourMode
          initialTarget={currentTarget as PourTarget}
          onRoundComplete={onRoundComplete}
          onNextRound={isRoundResult ? advanceTurn : undefined}
          nextRoundLabel={isRoundResult ? nextRoundLabel : undefined}
        />
      );
    }

    if (currentModeKey === "center") {
      return (
        <CenterMode
          initialTarget={currentTarget as DetailedCenterTarget}
          onRoundComplete={onRoundComplete}
          onNextRound={isRoundResult ? advanceTurn : undefined}
          nextRoundLabel={isRoundResult ? nextRoundLabel : undefined}
        />
      );
    }

    if (currentModeKey === "angle") {
      return (
        <AngleMode
          initialTarget={currentTarget as number}
          onRoundComplete={onRoundComplete}
          onNextRound={isRoundResult ? advanceTurn : undefined}
          nextRoundLabel={isRoundResult ? nextRoundLabel : undefined}
        />
      );
    }

    if (currentModeKey === "time") {
      return (
        <TimeMode
          initialTarget={currentTarget as number}
          onRoundComplete={onRoundComplete}
          onNextRound={isRoundResult ? advanceTurn : undefined}
          nextRoundLabel={isRoundResult ? nextRoundLabel : undefined}
        />
      );
    }

    if (currentModeKey === "balance") {
      return (
        <BalanceMode
          initialTarget={currentTarget as BalanceTarget}
          onRoundComplete={onRoundComplete}
          onNextRound={isRoundResult ? advanceTurn : undefined}
          nextRoundLabel={isRoundResult ? nextRoundLabel : undefined}
        />
      );
    }

    if (currentModeKey === "size") {
      return (
        <SizeMode
          initialTarget={currentTarget as number}
          onRoundComplete={onRoundComplete}
          onNextRound={isRoundResult ? advanceTurn : undefined}
          nextRoundLabel={isRoundResult ? nextRoundLabel : undefined}
        />
      );
    }

    return (
      <SliderMode
        initialTarget={currentTarget as number}
        onRoundComplete={onRoundComplete}
        onNextRound={isRoundResult ? advanceTurn : undefined}
        nextRoundLabel={isRoundResult ? nextRoundLabel : undefined}
      />
    );
  };

  return (
    <div className="flex h-full flex-col gap-3">
      {/* Header Info Bar */}
      <div className="flex items-center justify-between px-1">
        <div>
          <span className="text-[0.58rem] font-semibold uppercase tracking-[0.3em] text-white/35">
            Mode {currentModeIndex + 1} of {selectedModes.length}: {MODE_LABELS[currentModeKey]}
          </span>
          <p className="font-display text-sm uppercase tracking-wider text-white">
            Turn {currentTurnIndex + 1} of {turnsPerMode}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <span className="rounded-full bg-white/8 px-3 py-1 font-mono text-[0.6rem] tracking-widest text-white/60 ring-1 ring-white/12">
            CODE: {code}
          </span>
          <button
            type="button"
            onClick={onExit}
            className="text-[0.62rem] font-semibold uppercase tracking-[0.2em] text-white/40 hover:text-white"
          >
            Leave
          </button>
        </div>
      </div>

      {/* Mode Viewport */}
      <div className="min-h-0 flex-1">
        <AnimatePresence mode="wait">
          <motion.div
            key={`${currentModeKey}-${currentTurnIndex}`}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ type: "spring", stiffness: 140, damping: 20 }}
            className="h-full"
          >
            {renderActiveMode()}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}

interface MultiplayerGameProps {
  code: string;
  playerId: PlayerId;
  playerToken: string;
  onExit: () => void;
  onPlayAgainInRoom?: () => void;
}

export default function MultiplayerGame({
  code,
  playerId,
  playerToken,
  onExit,
  onPlayAgainInRoom,
}: MultiplayerGameProps) {
  const gameQueryData = useQuery(api.games.getGame, { code });
  const gameTargets = useQuery(api.games.getGameTargets, { code });
  const isCompletedOnEntryRef = useRef<boolean | null>(null);

  const game = gameQueryData?.game;
  const players = gameQueryData?.players || [];
  const player = players.find((p) => p._id === playerId);

  const targetsMap = useMemo<Record<string, unknown[]>>(() => {
    if (!gameTargets) return {};
    try {
      return JSON.parse(gameTargets);
    } catch (e) {
      console.error("Error parsing game targets:", e);
      return {};
    }
  }, [gameTargets]);

  if (!gameQueryData) {
    return (
      <div className="flex h-full w-full items-center justify-center rounded-[2rem] bg-[#0c0c0c] p-8 ring-1 ring-white/10">
        <p className="animate-pulse font-mono text-xs uppercase tracking-widest text-white/50">
          Syncing game room...
        </p>
      </div>
    );
  }

  if (gameQueryData && playerId && !player) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center rounded-[2rem] bg-[#0c0c0c]/90 p-8 text-center backdrop-blur-xl ring-1 ring-white/10">
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="flex max-w-sm flex-col items-center gap-4 rounded-3xl bg-white/5 p-8 ring-1 ring-rose-500/30"
        >
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-rose-500/20 text-rose-400 ring-1 ring-rose-500/40">
            <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <div>
            <h3 className="font-display text-lg uppercase tracking-wider text-white">
              Timed Out Due to Inactivity
            </h3>
            <p className="mt-2 text-xs text-white/60 leading-relaxed">
              You were inactive for 2 minutes without playing a move and have been automatically removed from the game.
            </p>
          </div>
          <button
            type="button"
            onClick={onExit}
            className="mt-2 w-full rounded-2xl bg-white/10 py-3 text-xs font-semibold uppercase tracking-widest text-white transition hover:bg-white/20 active:scale-95 ring-1 ring-white/15"
          >
            Back to Main Menu
          </button>
        </motion.div>
      </div>
    );
  }

  if (!game || !player) {
    return null;
  }

  const selectedModes = game.selectedModes || [];
  const turnsPerMode = game.turnsPerMode || 3;
  const scoresCount = player.scores?.length || 0;
  const totalExpected = selectedModes.length * turnsPerMode;

  if (isCompletedOnEntryRef.current === null) {
    isCompletedOnEntryRef.current = scoresCount >= totalExpected || player.status === "completed";
  }

  if (isCompletedOnEntryRef.current) {
    return (
      <MultiplayerLeaderboard
        game={game}
        players={players}
        currentPlayerId={playerId}
        onPlayAgain={onExit}
        onPlayAgainInRoom={onPlayAgainInRoom}
      />
    );
  }

  const initialModeIndex = Math.min(Math.floor(scoresCount / turnsPerMode), selectedModes.length - 1);
  const initialTurnIndex = Math.min(scoresCount % turnsPerMode, turnsPerMode - 1);

  return (
    <MultiplayerGameSession
      key={`session-${playerId}`}
      code={code}
      playerId={playerId}
      playerToken={playerToken}
      game={game}
      players={players}
      player={player}
      targetsMap={targetsMap}
      initialModeIndex={initialModeIndex}
      initialTurnIndex={initialTurnIndex}
      onExit={onExit}
      onPlayAgainInRoom={onPlayAgainInRoom}
    />
  );
}
