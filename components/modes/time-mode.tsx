"use client";

import { playSound } from "@/lib/sound";
import { AnimatePresence, motion } from "framer-motion";
import React, { useMemo, useRef, useState } from "react";
import ScoreReveal from "@/components/score-reveal";
import ModeShell from "@/components/modes/mode-shell";
import {
  GUESSING,
  REVEALED,
  createTimeTargetSeconds,
  formatSeconds,
  getResultVisual,
  scoreFromTimeDifferenceMs,
} from "@/lib/game-utils";
import type { RoundScoreRecord } from "@/lib/types";

interface TimeModeProps {
  initialTarget: number;
  onRoundComplete?: (result: RoundScoreRecord) => void;
  onNextRound?: () => void;
  nextRoundLabel?: string;
}

export default function TimeMode({
  initialTarget,
  onRoundComplete,
  onNextRound,
  nextRoundLabel = "Next Round",
}: TimeModeProps) {
  const [mode, setMode] = useState<string>(GUESSING);
  const [targetSeconds, setTargetSeconds] = useState<number>(initialTarget);
  const [heldSeconds, setHeldSeconds] = useState<number | null>(null);
  const [score, setScore] = useState<number | null>(null);
  const [flashKey, setFlashKey] = useState<number>(0);
  const [isHolding, setIsHolding] = useState<boolean>(false);
  const holdStartRef = useRef<number>(0);

  const resultVisual = useMemo(() => {
    if (score === null) {
      return null;
    }

    return getResultVisual(score);
  }, [score]);

  const isGuessing = mode === GUESSING;

  const finishHold = () => {
    if (!isGuessing || !isHolding) {
      return;
    }

    const elapsedSeconds = (performance.now() - holdStartRef.current) / 1000;
    const diffMs = Math.abs(elapsedSeconds - targetSeconds) * 1000;
    const finalScore = scoreFromTimeDifferenceMs(diffMs);

    setHeldSeconds(elapsedSeconds);
    setScore(finalScore);
    setMode(REVEALED);
    setIsHolding(false);
    setFlashKey((current) => current + 1);
    onRoundComplete?.({ score: finalScore, guessDisplay: `${elapsedSeconds.toFixed(2)}s`, targetDisplay: `${targetSeconds.toFixed(2)}s` });
  };

  const startHold = (event: React.PointerEvent<HTMLButtonElement>) => {
    if (!isGuessing) {
      return;
    }

    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    playSound("tick", 0.9);
    holdStartRef.current = performance.now();
    setIsHolding(true);
  };

  const endHold = (event: React.PointerEvent<HTMLButtonElement>) => {
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }

    finishHold();
  };

  const resetRound = () => {
    setTargetSeconds(createTimeTargetSeconds());
    setHeldSeconds(null);
    setScore(null);
    setMode(GUESSING);
    setIsHolding(false);
  };

  const leftContent = (
    <AnimatePresence mode="wait">
      {isGuessing ? (
        <motion.div
          key="time-guessing"
          initial={{ opacity: 0, y: 26 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -20 }}
          transition={{ type: "spring", stiffness: 140, damping: 20, mass: 0.95 }}
          className="space-y-8"
        >
          <p className="text-xs font-semibold uppercase tracking-[0.34em] text-white/55">Time Guess</p>
          <div>
            <p className="mb-3 text-sm font-semibold uppercase tracking-[0.25em] text-white/45">Hold For</p>
            <p className="font-display text-[clamp(3.8rem,16vw,10rem)] font-black leading-[0.86] tracking-tight text-white">
              {targetSeconds.toFixed(2)}s
            </p>
          </div>
          <p className="max-w-md text-sm text-white/55 sm:text-base">
            Press and hold. Release exactly when your internal clock says done.
          </p>
        </motion.div>
      ) : (
        <ScoreReveal
          targetDisplay={formatSeconds(targetSeconds)}
          score={score ?? 0}
          scoreToneClass={resultVisual?.scoreClass}
          guessToneClass={resultVisual?.guessClass}
          tierLabel={resultVisual?.label}
          remark={resultVisual?.remark}
          animateGuess
          animatedGuessValue={heldSeconds ?? 0}
          guessFormatter={(value: number) => formatSeconds(value)}
        />
      )}
    </AnimatePresence>
  );

  const rightContent = (
    <>
      <div className="space-y-5">
        <p className="text-xs font-semibold uppercase tracking-[0.3em] text-white/50">Hold, Then Release</p>

        <div className={`hold-glow relative rounded-[1.8rem] ${isHolding ? "is-active" : ""}`}>
          {isGuessing ? (
            <button
              type="button"
              onPointerDown={startHold}
              onPointerUp={endHold}
              onPointerCancel={endHold}
              onBlur={finishHold}
              onContextMenu={(event) => event.preventDefault()}
              disabled={!isGuessing}
              className={`font-display relative z-10 h-[10.5rem] w-full overflow-hidden rounded-[1.8rem] text-2xl font-black uppercase tracking-[0.22em] text-black transition-all duration-120 ease-out disabled:cursor-default disabled:bg-white/12 disabled:text-white sm:h-[11.25rem] ${
                isHolding ? "scale-[1.01] bg-[#e6e6e6]" : "scale-100 bg-white"
              } touch-none select-none [-webkit-user-select:none] [-webkit-touch-callout:none] [-webkit-tap-highlight-color:transparent]`}
            >
              <span className="pointer-events-none relative">Hold</span>
            </button>
          ) : (
            <motion.div
              className="font-display relative z-10 flex h-[10.5rem] w-full items-center justify-center rounded-[1.8rem] bg-white text-2xl font-black uppercase tracking-[0.18em] text-black sm:h-[11.25rem]"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ type: "spring", stiffness: 180, damping: 22, mass: 0.8 }}
            >
              {formatSeconds(heldSeconds ?? 0)}
            </motion.div>
          )}
        </div>
      </div>

      <AnimatePresence mode="wait" initial={false}>
        {isGuessing ? (
          <div className="h-16 sm:h-[4.5rem]" />
        ) : onNextRound ? (
          <motion.button
            key="time-next"
            type="button"
            onClick={onNextRound}
            whileHover={{ y: -2 }}
            whileTap={{ scale: 0.985, y: 0 }}
            transition={{ type: "spring", stiffness: 280, damping: 20, mass: 0.7 }}
            className="font-display h-16 w-full rounded-2xl bg-white text-base font-black uppercase tracking-[0.14em] text-black sm:h-[4.5rem] sm:text-lg"
          >
            {nextRoundLabel}
          </motion.button>
        ) : !onRoundComplete ? (
          <motion.button
            key="time-retry"
            type="button"
            onClick={resetRound}
            whileHover={{ y: -2 }}
            whileTap={{ scale: 0.985, y: 0 }}
            transition={{ type: "spring", stiffness: 280, damping: 20, mass: 0.7 }}
            className="font-display h-16 w-full rounded-2xl bg-white text-base font-black uppercase tracking-[0.14em] text-black sm:h-[4.5rem] sm:text-lg"
          >
            Try Again
          </motion.button>
        ) : null}
      </AnimatePresence>
    </>
  );

  return <ModeShell flashKey={flashKey} tone={resultVisual?.tier ?? null} leftContent={leftContent} rightContent={rightContent} />;
}
