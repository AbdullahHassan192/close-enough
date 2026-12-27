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
  createBalanceWeightTarget,
  getResultVisual,
} from "@/lib/game-utils";
import type { BalanceTarget, RoundScoreRecord } from "@/lib/types";

function distFromPointer(event: React.PointerEvent<HTMLDivElement>, rightArmElement: HTMLDivElement): number {
  const rect = rightArmElement.getBoundingClientRect();
  const relX = event.clientX - rect.left;
  const percentage = (relX / rect.width) * 100;
  return Math.max(10, Math.min(92, percentage));
}

interface BalanceModeProps {
  initialTarget: BalanceTarget;
  onRoundComplete?: (result: RoundScoreRecord) => void;
  onNextRound?: () => void;
  nextRoundLabel?: string;
}

export default function BalanceMode({
  initialTarget,
  onRoundComplete,
  onNextRound,
  nextRoundLabel = "Next Round",
}: BalanceModeProps) {
  const [mode, setMode] = useState<string>(GUESSING);
  const [targetConfig, setTargetConfig] = useState<BalanceTarget>(initialTarget);
  const [dRight, setDRight] = useState<number>(50);
  const [revealedD, setRevealedD] = useState<number | null>(null);
  const [score, setScore] = useState<number | null>(null);
  const [flashKey, setFlashKey] = useState<number>(0);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const armRef = useRef<HTMLDivElement>(null);
  const pendingDRef = useRef<number | null>(null);
  const rafIdRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (rafIdRef.current) cancelAnimationFrame(rafIdRef.current);
    };
  }, []);

  const resultVisual = useMemo(() => {
    if (score === null) return null;
    return getResultVisual(score);
  }, [score]);

  const isGuessing = mode === GUESSING;
  const { mLeft, mRight, dLeft, targetDRight } = targetConfig;

  // Sleek, compact weight box sizes for increased precision room
  const leftSize = Math.max(26, Math.min(46, Math.sqrt(mLeft) * 5.2));
  const rightSize = Math.max(26, Math.min(46, Math.sqrt(mRight) * 5.2));

  const lockGuess = () => {
    const finalGuess = Math.round(dRight * 10) / 10;
    const relError = Math.abs(finalGuess - targetDRight) / targetDRight;
    const finalScore = clampScore(100 - relError * 100);

    setRevealedD(finalGuess);
    setScore(finalScore);
    setMode(REVEALED);
    setFlashKey((current) => current + 1);
    onRoundComplete?.({ score: finalScore, guessDisplay: `${finalGuess.toFixed(1)}cm`, targetDisplay: `${targetDRight.toFixed(1)}cm` });
  };

  const resetRound = () => {
    setTargetConfig(createBalanceWeightTarget());
    setDRight(50);
    setRevealedD(null);
    setScore(null);
    setMode(GUESSING);
    setIsDragging(false);
  };

  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!isGuessing || !armRef.current) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    playSound("click", 0.8);
    setIsDragging(true);
    setDRight(distFromPointer(event, armRef.current));
  };

  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!isGuessing || !isDragging || !armRef.current) return;

    pendingDRef.current = distFromPointer(event, armRef.current);

    if (!rafIdRef.current) {
      rafIdRef.current = requestAnimationFrame(() => {
        if (pendingDRef.current !== null) {
          setDRight(pendingDRef.current);
          pendingDRef.current = null;
        }
        rafIdRef.current = null;
      });
    }
  };

  const onPointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    setIsDragging(false);
  };

  // Torque simulation
  const displayD = isGuessing ? dRight : (revealedD ?? dRight);
  const torqueLeft = mLeft * dLeft;
  const torqueRight = mRight * displayD;
  const torqueDiff = torqueRight - torqueLeft;
  const calculatedTilt = Math.max(-25, Math.min(25, torqueDiff / 140));
  const finalTilt = !isGuessing && (score ?? 0) >= 98 ? 0 : isGuessing ? 0 : calculatedTilt;

  const leftContent = (
    <AnimatePresence mode="wait">
      {isGuessing ? (
        <motion.div
          key="balance-guessing"
          initial={{ opacity: 0, y: 26 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -20 }}
          transition={{ type: "spring", stiffness: 140, damping: 20, mass: 0.95 }}
          className="space-y-6"
        >
          <p className="text-xs font-semibold uppercase tracking-[0.34em] text-white/55">Balance Match</p>
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-[0.25em] text-white/45">Goal</p>
            <p className="font-display text-[clamp(2.5rem,9vw,5rem)] font-black leading-[0.92] tracking-tight text-white">
              Balance The Beam
            </p>
          </div>
          <p className="max-w-md text-sm text-white/55 sm:text-base">
            Drag the white counterweight along the right arm until it balances the left weight.
          </p>
        </motion.div>
      ) : (
        <ScoreReveal
          targetDisplay={`${targetDRight.toFixed(1)}cm`}
          guessDisplay={`${(revealedD ?? 0).toFixed(1)}cm`}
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
      <div className="space-y-4">
        <p className="text-xs font-semibold uppercase tracking-[0.3em] text-white/50">
          {isGuessing ? "Drag Counterweight Along Arm" : "Physics Simulation"}
        </p>

        {/* Interactive Seesaw Arena */}
        <div className="relative mx-auto flex h-[15.5rem] w-full max-w-[24rem] touch-none select-none flex-col items-center justify-center rounded-[1.8rem] border border-white/10 bg-white/[0.02] p-4 sm:h-[17rem] sm:max-w-[26rem]">
          {/* Background grid */}
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-10">
            <div className="h-full w-px bg-white" />
            <div className="h-px w-full bg-white" />
          </div>

          {/* Pivot Stand connected directly to the underside of the beam */}
          <div className="absolute top-[calc(50%+4px)] z-0 flex flex-col items-center">
            {/* Triangular Pivot Apex touching the beam */}
            <div className="h-0 w-0 border-l-[14px] border-r-[14px] border-b-[22px] border-l-transparent border-r-transparent border-b-white drop-shadow-[0_0_8px_rgba(255,255,255,0.6)]" />
            {/* Pillar stand */}
            <div className="h-16 w-3 rounded-b-lg bg-gradient-to-b from-white/40 via-white/20 to-white/5" />
            <div className="h-2 w-10 rounded-full bg-white/20" />
          </div>

          {/* Seesaw Assembly (Beam + Weights) */}
          <div className="relative z-10 h-14 w-full">
            <motion.div
              className="absolute inset-x-0 top-1/2 h-2.5 -translate-y-1/2 rounded-full bg-gradient-to-r from-white/90 via-white to-white/90 shadow-lg"
              style={{ transformOrigin: "50% 50%" }}
              animate={{ rotate: finalTilt }}
              transition={{ type: "spring", stiffness: 120, damping: 14, mass: 0.85 }}
            >
              {/* Left Fixed Target Weight (Static reference weight, solid fill, no glow) */}
              <div
                className="absolute top-1/2 flex -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-xl bg-zinc-200 border border-zinc-400/40 shadow-md"
                style={{
                  left: `${(100 - dLeft) / 2}%`,
                  width: `${leftSize}px`,
                  height: `${leftSize}px`,
                }}
              >
                <span className="text-[0.6rem] font-black text-zinc-900">{mLeft}kg</span>
              </div>

              {/* Right Arm Interactive Drag Zone */}
              <div
                ref={armRef}
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={onPointerUp}
                onPointerCancel={onPointerUp}
                className={`absolute right-0 top-1/2 h-14 w-1/2 -translate-y-1/2 ${
                  isGuessing ? "cursor-ew-resize" : ""
                }`}
              >
                {/* Draggable Right Counterweight (Interactive Glowing Handle) */}
                <motion.div
                  className={`absolute top-1/2 flex -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-xl shadow-lg transition-colors duration-300 ${
                    !isGuessing
                      ? `${resultVisual?.lineClass ?? "bg-white"} ring-2 ring-white/60 drop-shadow-[0_0_12px_rgba(255,255,255,0.4)]`
                      : "bg-white ring-2 ring-white/80 shadow-[0_0_18px_rgba(255,255,255,0.5)] cursor-grab active:cursor-grabbing"
                  }`}
                  style={{
                    left: `${displayD}%`,
                    width: `${rightSize}px`,
                    height: `${rightSize}px`,
                  }}
                  animate={{ scale: isDragging ? 1.1 : 1 }}
                  whileHover={isGuessing ? { scale: 1.05 } : undefined}
                >
                  <span className="text-[0.6rem] font-black text-black">{mRight}kg</span>
                </motion.div>

                {/* Target Ghost Box Marker on reveal (Matching exact height & width of right weight) */}
                {!isGuessing ? (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ type: "spring", stiffness: 180, damping: 20 }}
                    className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-xl border-2 border-dashed border-white/60 bg-white/10 shadow-[0_0_12px_rgba(255,255,255,0.15)]"
                    style={{
                      left: `${targetDRight}%`,
                      width: `${rightSize}px`,
                      height: `${rightSize}px`,
                    }}
                  />
                ) : null}
              </div>
            </motion.div>

            {/* Support Pins (Visible during guessing) */}
            <motion.div
              className="absolute left-4 top-1/2 h-8 w-1 rounded-full bg-white/20"
              animate={{ y: isGuessing ? 0 : 25, opacity: isGuessing ? 1 : 0 }}
              transition={{ type: "spring", stiffness: 200, damping: 20 }}
            />
            <motion.div
              className="absolute right-4 top-1/2 h-8 w-1 rounded-full bg-white/20"
              animate={{ y: isGuessing ? 0 : 25, opacity: isGuessing ? 1 : 0 }}
              transition={{ type: "spring", stiffness: 200, damping: 20 }}
            />
          </div>
        </div>
      </div>

      <AnimatePresence mode="wait" initial={false}>
        {isGuessing ? (
          <motion.button
            key="balance-lock"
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
            key="balance-next"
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
            key="balance-retry"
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
