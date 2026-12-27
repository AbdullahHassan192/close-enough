"use client";

import { playSound } from "@/lib/sound";
import { AnimatePresence, motion } from "framer-motion";
import React, { useEffect, useMemo, useRef, useState } from "react";
import ScoreReveal from "@/components/score-reveal";
import ModeShell from "@/components/modes/mode-shell";
import {
  GUESSING,
  REVEALED,
  clampScore,
  createAngleTarget,
  getResultVisual,
  shortestAngleDifference,
} from "@/lib/game-utils";
import type { RoundScoreRecord } from "@/lib/types";

function angleFromPointer(event: React.PointerEvent<HTMLDivElement>, dialElement: HTMLDivElement): number {
  const rect = dialElement.getBoundingClientRect();
  const centerX = rect.left + rect.width / 2;
  const centerY = rect.top + rect.height / 2;
  const deltaX = event.clientX - centerX;
  const deltaY = event.clientY - centerY;
  const degrees = (Math.atan2(deltaY, deltaX) * 180) / Math.PI;

  return (degrees + 90 + 360) % 360;
}

interface AngleModeProps {
  initialTarget: number;
  onRoundComplete?: (result: RoundScoreRecord) => void;
  onNextRound?: () => void;
  nextRoundLabel?: string;
}

export default function AngleMode({
  initialTarget,
  onRoundComplete,
  onNextRound,
  nextRoundLabel = "Next Round",
}: AngleModeProps) {
  const [mode, setMode] = useState<string>(GUESSING);
  const [targetAngle, setTargetAngle] = useState<number>(initialTarget);
  const [guessAngle, setGuessAngle] = useState<number>(0);
  const [revealedAngle, setRevealedAngle] = useState<number | null>(null);
  const [score, setScore] = useState<number | null>(null);
  const [flashKey, setFlashKey] = useState<number>(0);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const dialRef = useRef<HTMLDivElement>(null);
  const pendingAngleRef = useRef<number | null>(null);
  const rafIdRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (rafIdRef.current) cancelAnimationFrame(rafIdRef.current);
    };
  }, []);

  const resultVisual = useMemo(() => {
    if (score === null) {
      return null;
    }

    return getResultVisual(score);
  }, [score]);

  const isGuessing = mode === GUESSING;

  const lockGuess = () => {
    const finalGuess = Math.round(guessAngle);
    const difference = shortestAngleDifference(targetAngle, finalGuess);
    const finalScore = clampScore(100 - difference);

    setRevealedAngle(finalGuess);
    setScore(finalScore);
    setMode(REVEALED);
    setFlashKey((current) => current + 1);
    onRoundComplete?.({ score: finalScore, guessDisplay: `${finalGuess}°`, targetDisplay: `${targetAngle}°` });
  };

  const resetRound = () => {
    setTargetAngle(createAngleTarget());
    setGuessAngle(0);
    setRevealedAngle(null);
    setScore(null);
    setMode(GUESSING);
    setIsDragging(false);
  };

  const onDialPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!isGuessing || !dialRef.current) {
      return;
    }

    event.currentTarget.setPointerCapture(event.pointerId);
    playSound("tick");
    setIsDragging(true);
    setGuessAngle(angleFromPointer(event, dialRef.current));
  };

  const onDialPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!isGuessing || !isDragging || !dialRef.current) {
      return;
    }

    pendingAngleRef.current = angleFromPointer(event, dialRef.current);

    if (!rafIdRef.current) {
      rafIdRef.current = requestAnimationFrame(() => {
        if (pendingAngleRef.current !== null) {
          setGuessAngle(pendingAngleRef.current);
          pendingAngleRef.current = null;
        }
        rafIdRef.current = null;
      });
    }
  };

  const onDialPointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }

    setIsDragging(false);
  };

  const displayGuessAngle = isGuessing ? guessAngle : revealedAngle;

  const leftContent = (
    <AnimatePresence mode="wait">
      {isGuessing ? (
        <motion.div
          key="angle-guessing"
          initial={{ opacity: 0, y: 26 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -20 }}
          transition={{ type: "spring", stiffness: 140, damping: 20, mass: 0.95 }}
          className="space-y-8"
        >
          <p className="text-xs font-semibold uppercase tracking-[0.34em] text-white/55">Angle Match</p>
          <div>
            <p className="mb-3 text-sm font-semibold uppercase tracking-[0.25em] text-white/45">Match</p>
            <p className="font-display text-[clamp(4.2rem,19vw,12rem)] font-black leading-[0.86] tracking-tight text-white">{targetAngle}°</p>
          </div>
          <p className="max-w-md text-sm text-white/55 sm:text-base">
            Rotate the pointer from center and commit your angle when it feels right.
          </p>
        </motion.div>
      ) : (
        <ScoreReveal
          targetDisplay={`${targetAngle}°`}
          guessDisplay={`${revealedAngle}°`}
          score={score ?? 0}
          scoreToneClass={resultVisual?.scoreClass}
          guessToneClass={resultVisual?.guessClass}
          tierLabel={resultVisual?.label}
          remark={resultVisual?.remark}
        />
      )}
    </AnimatePresence>
  );

  const rightContent = (
    <>
      <div className="space-y-5">
        <p className="text-xs font-semibold uppercase tracking-[0.3em] text-white/50">Rotate From Center</p>

        <div
          ref={dialRef}
          className="relative mx-auto aspect-square w-full max-w-[16rem] touch-none rounded-full bg-white/[0.03] ring-1 ring-white/12 sm:max-w-[17.5rem]"
          onPointerDown={onDialPointerDown}
          onPointerMove={onDialPointerMove}
          onPointerUp={onDialPointerUp}
          onPointerCancel={onDialPointerUp}
        >
          <div className="absolute inset-[12%] rounded-full ring-1 ring-white/10" />

          {!isGuessing ? (
            <div className="absolute left-1/2 top-1/2 h-0 w-0">
              <motion.div
                className="absolute left-[-0.16rem] top-[-6.1rem] h-[6.1rem] w-[0.32rem] rounded-full bg-white/35"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1, rotate: targetAngle }}
                transition={{ type: "spring", stiffness: 120, damping: 18, mass: 0.8 }}
                style={{ transformOrigin: "50% 100%" }}
              />
            </div>
          ) : null}

          <div className="absolute left-1/2 top-1/2 h-0 w-0">
            <motion.div
              className={`absolute left-[-0.2rem] top-[-6.6rem] h-[6.6rem] w-[0.4rem] rounded-full ${
                isGuessing ? "bg-white/90" : resultVisual?.lineClass ?? "bg-white"
              }`}
              animate={{ rotate: displayGuessAngle ?? 0 }}
              transition={{ type: "spring", stiffness: 240, damping: 22, mass: 0.75 }}
              style={{ transformOrigin: "50% 100%" }}
            />
          </div>

          <div className="absolute left-1/2 top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white" />
        </div>
      </div>

      <AnimatePresence mode="wait" initial={false}>
        {isGuessing ? (
          <motion.button
            key="angle-lock"
            type="button"
            onClick={lockGuess}
            whileHover={{ y: -2 }}
            whileTap={{ scale: 0.985, y: 0 }}
            transition={{ type: "spring", stiffness: 280, damping: 20, mass: 0.7 }}
            className="font-display h-14 w-full rounded-2xl bg-white text-[0.9rem] font-black uppercase tracking-[0.14em] text-black sm:h-16 sm:text-base"
          >
            Lock It In
          </motion.button>
        ) : onNextRound ? (
          <motion.button
            key="angle-next"
            type="button"
            onClick={onNextRound}
            whileHover={{ y: -2 }}
            whileTap={{ scale: 0.985, y: 0 }}
            transition={{ type: "spring", stiffness: 280, damping: 20, mass: 0.7 }}
            className="font-display h-14 w-full rounded-2xl bg-white text-[0.9rem] font-black uppercase tracking-[0.14em] text-black sm:h-16 sm:text-base"
          >
            {nextRoundLabel}
          </motion.button>
        ) : !onRoundComplete ? (
          <motion.button
            key="angle-retry"
            type="button"
            onClick={resetRound}
            whileHover={{ y: -2 }}
            whileTap={{ scale: 0.985, y: 0 }}
            transition={{ type: "spring", stiffness: 280, damping: 20, mass: 0.7 }}
            className="font-display h-14 w-full rounded-2xl bg-white text-[0.9rem] font-black uppercase tracking-[0.14em] text-black sm:h-16 sm:text-base"
          >
            Try Again
          </motion.button>
        ) : null}
      </AnimatePresence>
    </>
  );

  return <ModeShell flashKey={flashKey} tone={resultVisual?.tier ?? null} leftContent={leftContent} rightContent={rightContent} />;
}
