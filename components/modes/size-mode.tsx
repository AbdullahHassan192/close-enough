"use client";

import { playSound } from "@/lib/sound";
import { AnimatePresence, motion } from "framer-motion";
import React, { useEffect, useMemo, useRef, useState } from "react";
import ScoreReveal from "@/components/score-reveal";
import ModeShell from "@/components/modes/mode-shell";
import {
  GUESSING,
  REVEALED,
  createSizeTargetMultiplier,
  getResultVisual,
  scoreFromScaleDifference,
} from "@/lib/game-utils";
import type { RoundScoreRecord } from "@/lib/types";

const MAX_SCALE = 4.8;

interface SizeModeProps {
  initialTarget: number;
  onRoundComplete?: (result: RoundScoreRecord) => void;
  onNextRound?: () => void;
  nextRoundLabel?: string;
}

export default function SizeMode({
  initialTarget,
  onRoundComplete,
  onNextRound,
  nextRoundLabel = "Next Round",
}: SizeModeProps) {
  const [mode, setMode] = useState<string>(GUESSING);
  const [targetScale, setTargetScale] = useState<number>(initialTarget);
  const [currentScale, setCurrentScale] = useState<number>(1);
  const [revealedScale, setRevealedScale] = useState<number | null>(null);
  const [score, setScore] = useState<number | null>(null);
  const [flashKey, setFlashKey] = useState<number>(0);
  const [isGrowing, setIsGrowing] = useState<boolean>(false);
  const frameRef = useRef<number | null>(null);
  const lastTsRef = useRef<number>(0);
  const scaleRef = useRef<number>(1);
  const frameCountRef = useRef<number>(0);

  useEffect(() => {
    return () => {
      if (frameRef.current) {
        cancelAnimationFrame(frameRef.current);
      }
    };
  }, []);

  const resultVisual = useMemo(() => {
    if (score === null) {
      return null;
    }

    return getResultVisual(score);
  }, [score]);

  const isGuessing = mode === GUESSING;

  const stopGrowing = () => {
    if (frameRef.current) {
      cancelAnimationFrame(frameRef.current);
      frameRef.current = null;
    }

    setIsGrowing(false);
  };

  const finalizeGrowth = () => {
    if (!isGuessing || !isGrowing) {
      return;
    }

    stopGrowing();

    const finalScale = scaleRef.current;
    const finalScore = scoreFromScaleDifference(targetScale, finalScale);

    setRevealedScale(finalScale);
    setScore(finalScore);
    setMode(REVEALED);
    setFlashKey((current) => current + 1);
    onRoundComplete?.({ score: finalScore, guessDisplay: `${finalScale.toFixed(2)}x`, targetDisplay: `${targetScale.toFixed(2)}x` });
  };

  const tickGrowth = (timestamp: number) => {
    if (!lastTsRef.current) {
      lastTsRef.current = timestamp;
    }

    const deltaSeconds = (timestamp - lastTsRef.current) / 1000;
    lastTsRef.current = timestamp;

    scaleRef.current = Math.min(MAX_SCALE, scaleRef.current + deltaSeconds * 0.72);

    // Throttle React renders to every 3rd frame (~20fps)
    frameCountRef.current++;
    if (frameCountRef.current % 3 === 0) {
      setCurrentScale(scaleRef.current);
    }

    frameRef.current = requestAnimationFrame(tickGrowth);
  };

  const startGrowing = (event: React.PointerEvent<HTMLButtonElement>) => {
    if (!isGuessing || isGrowing) {
      return;
    }

    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    playSound("pop", 0.8);
    setIsGrowing(true);
    lastTsRef.current = 0;
    frameRef.current = requestAnimationFrame(tickGrowth);
  };

  const onGrowPointerUp = (event: React.PointerEvent<HTMLButtonElement>) => {
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }

    finalizeGrowth();
  };

  const resetRound = () => {
    stopGrowing();
    setTargetScale(createSizeTargetMultiplier());
    setCurrentScale(1);
    setRevealedScale(null);
    setScore(null);
    setMode(GUESSING);
    lastTsRef.current = 0;
    scaleRef.current = 1;
    frameCountRef.current = 0;
  };

  const leftContent = (
    <AnimatePresence mode="wait">
      {isGuessing ? (
        <motion.div
          key="size-guessing"
          initial={{ opacity: 0, y: 26 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -20 }}
          transition={{ type: "spring", stiffness: 140, damping: 20, mass: 0.95 }}
          className="space-y-8"
        >
          <p className="text-xs font-semibold uppercase tracking-[0.34em] text-white/55">Size Match</p>
          <div>
            <p className="mb-3 text-sm font-semibold uppercase tracking-[0.25em] text-white/45">Make It</p>
            <p className="font-display text-[clamp(3.8rem,16vw,10rem)] font-black leading-[0.86] tracking-tight text-white">
              {targetScale.toFixed(2)}x
            </p>
          </div>
          <p className="max-w-md text-sm text-white/55 sm:text-base">
            Hold to inflate the circle. Release when the size feels exactly right.
          </p>
        </motion.div>
      ) : (
        <ScoreReveal
          targetDisplay={`${targetScale.toFixed(2)}x`}
          guessDisplay={`${(revealedScale ?? 0).toFixed(2)}x`}
          score={score ?? 0}
          scoreToneClass={resultVisual?.scoreClass}
          guessToneClass={resultVisual?.guessClass}
          tierLabel={resultVisual?.label}
          remark={resultVisual?.remark}
        />
      )}
    </AnimatePresence>
  );

  const displayedScale = isGuessing ? currentScale : revealedScale;

  const rightContent = (
    <>
      <div className="space-y-5">
        <p className="text-xs font-semibold uppercase tracking-[0.3em] text-white/50">Grow And Release</p>

        <div className="relative mx-auto flex h-[14rem] w-full max-w-[19rem] items-center justify-center overflow-hidden rounded-[1.6rem] bg-white/[0.02] sm:h-[15rem] sm:max-w-[20rem]">
          <div className="absolute z-0 h-16 w-16 rounded-full border border-white/25" />

          {!isGuessing ? (
            <motion.div
              className="absolute z-30 h-16 w-16 rounded-full border-2 border-dashed border-white/55 bg-transparent"
              animate={{ scale: targetScale }}
              transition={{ type: "spring", stiffness: 180, damping: 22, mass: 0.7 }}
            />
          ) : null}

          <motion.div
            className={`absolute z-10 h-16 w-16 rounded-full ${
              isGuessing ? "bg-white/85" : resultVisual?.lineClass ?? "bg-white"
            }`}
            animate={{ scale: displayedScale ?? 1 }}
            transition={{ type: "spring", stiffness: 180, damping: 22, mass: 0.7 }}
          />
        </div>
      </div>

      <AnimatePresence mode="wait" initial={false}>
        {isGuessing ? (
          <motion.button
            key="size-grow"
            type="button"
            onPointerDown={startGrowing}
            onPointerUp={onGrowPointerUp}
            onPointerCancel={onGrowPointerUp}
            onBlur={finalizeGrowth}
            onContextMenu={(event) => event.preventDefault()}
            animate={{ scale: isGrowing ? 1.02 : 1 }}
            transition={{ type: "spring", stiffness: 240, damping: 20, mass: 0.7 }}
            className="font-display h-14 w-full rounded-2xl bg-white text-[0.9rem] font-black uppercase tracking-[0.14em] text-black touch-none select-none [-webkit-user-select:none] [-webkit-touch-callout:none] [-webkit-tap-highlight-color:transparent] sm:h-16 sm:text-base"
          >
            <span className="pointer-events-none">Hold To Grow</span>
          </motion.button>
        ) : onNextRound ? (
          <motion.button
            key="size-next"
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
            key="size-retry"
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
