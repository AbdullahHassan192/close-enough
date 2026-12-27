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
  createCenterTarget,
  getResultVisual,
  type DetailedCenterTarget,
} from "@/lib/game-utils";
import type { RoundScoreRecord } from "@/lib/types";

function coordsFromPointer(
  event: React.PointerEvent<HTMLDivElement>,
  containerElement: HTMLDivElement,
  size: number
): { x: number; y: number } {
  const rect = containerElement.getBoundingClientRect();
  const relX = event.clientX - rect.left;
  const relY = event.clientY - rect.top;
  const x = Math.max(10, Math.min(size - 10, (relX / rect.width) * size));
  const y = Math.max(10, Math.min(size - 10, (relY / rect.height) * size));
  return { x: Math.round(x), y: Math.round(y) };
}

interface CenterPos {
  x: number;
  y: number;
  error?: number;
}

interface CenterModeProps {
  initialTarget: DetailedCenterTarget;
  onRoundComplete?: (result: RoundScoreRecord) => void;
  onNextRound?: () => void;
  nextRoundLabel?: string;
}

export default function CenterMode({
  initialTarget,
  onRoundComplete,
  onNextRound,
  nextRoundLabel = "Next Round",
}: CenterModeProps) {
  const [mode, setMode] = useState<string>(GUESSING);
  const [targetConfig, setTargetConfig] = useState<DetailedCenterTarget>(initialTarget);
  const [guessPos, setGuessPos] = useState<CenterPos>({ x: 130, y: 130 });
  const [revealedPos, setRevealedPos] = useState<CenterPos | null>(null);
  const [score, setScore] = useState<number | null>(null);
  const [flashKey, setFlashKey] = useState<number>(0);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const svgRef = useRef<HTMLDivElement>(null);
  const pendingPosRef = useRef<CenterPos | null>(null);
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
  const { points, cx, cy, size } = targetConfig;

  const pointsString = useMemo(() => {
    return points.map(([px, py]) => `${px},${py}`).join(" ");
  }, [points]);

  const lockGuess = () => {
    const error = Math.hypot(guessPos.x - cx, guessPos.y - cy);
    const finalScore = clampScore(100 - error * 2.2);

    setRevealedPos({ ...guessPos, error: Math.round(error) });
    setScore(finalScore);
    setMode(REVEALED);
    setFlashKey((current) => current + 1);
    onRoundComplete?.({ score: finalScore, guessDisplay: `(${guessPos.x}, ${guessPos.y})`, targetDisplay: `(${cx}, ${cy})` });
  };

  const resetRound = () => {
    setTargetConfig(createCenterTarget());
    setGuessPos({ x: 130, y: 130 });
    setRevealedPos(null);
    setScore(null);
    setMode(GUESSING);
    setIsDragging(false);
  };

  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!isGuessing || !svgRef.current) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    playSound("pop");
    setIsDragging(true);
    setGuessPos(coordsFromPointer(event, svgRef.current, size));
  };

  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!isGuessing || !isDragging || !svgRef.current) return;

    pendingPosRef.current = coordsFromPointer(event, svgRef.current, size);

    if (!rafIdRef.current) {
      rafIdRef.current = requestAnimationFrame(() => {
        if (pendingPosRef.current !== null) {
          setGuessPos(pendingPosRef.current);
          pendingPosRef.current = null;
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

  const activePos = isGuessing ? guessPos : (revealedPos ?? guessPos);

  const leftContent = (
    <AnimatePresence mode="wait">
      {isGuessing ? (
        <motion.div
          key="center-guessing"
          initial={{ opacity: 0, y: 26 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -20 }}
          transition={{ type: "spring", stiffness: 140, damping: 20, mass: 0.95 }}
          className="space-y-6"
        >
          <p className="text-xs font-semibold uppercase tracking-[0.34em] text-white/55">Center Spot</p>
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-[0.25em] text-white/45">Find The Centroid</p>
            <p className="font-display text-[clamp(2.5rem,9vw,4.8rem)] font-black leading-[0.92] tracking-tight text-white">
              Center Of Mass
            </p>
          </div>
          <p className="max-w-md text-sm text-white/55 sm:text-base">
            Tap or drag inside the shape to place your crosshair marker at the exact geometric center.
          </p>
        </motion.div>
      ) : (
        <ScoreReveal
          targetDisplay={`(${cx}, ${cy})`}
          guessDisplay={`(${revealedPos?.x ?? 0}, ${revealedPos?.y ?? 0})`}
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
          {isGuessing ? "Tap / Drag Marker To Center" : "Centroid Comparison"}
        </p>

        {/* SVG Shape Arena */}
        <div
          ref={svgRef}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          className={`relative mx-auto aspect-square w-full max-w-[17rem] touch-none select-none overflow-hidden rounded-[1.8rem] border border-white/12 bg-white/[0.02] sm:max-w-[19rem] ${
            isGuessing ? "cursor-crosshair" : ""
          }`}
        >
          <svg viewBox={`0 0 ${size} ${size}`} className="h-full w-full">
            <defs>
              <radialGradient id="shapeGlow" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="rgba(255, 255, 255, 0.12)" />
                <stop offset="100%" stopColor="rgba(255, 255, 255, 0.02)" />
              </radialGradient>
            </defs>

            {/* Polygon Shape */}
            <polygon
              points={pointsString}
              fill="url(#shapeGlow)"
              stroke="rgba(255, 255, 255, 0.45)"
              strokeWidth="2.5"
              strokeLinejoin="round"
            />

            {/* Distance Error Line (Revealed) */}
            {!isGuessing ? (
              <line
                x1={activePos.x}
                y1={activePos.y}
                x2={cx}
                y2={cy}
                stroke={resultVisual?.hexColor ?? "rgba(255, 255, 255, 0.6)"}
                strokeWidth="2"
                strokeDasharray="4 4"
              />
            ) : null}

            {/* True Centroid Target Ghost Marker (Revealed) */}
            {!isGuessing ? (
              <motion.g
                initial={{ opacity: 0, scale: 0.6 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ type: "spring", stiffness: 180, damping: 20, mass: 0.8 }}
                style={{ transformOrigin: `${cx}px ${cy}px` }}
              >
                <circle cx={cx} cy={cy} r="14" fill="none" stroke="rgba(255, 255, 255, 0.75)" strokeWidth="2" strokeDasharray="4 3" />
                <circle cx={cx} cy={cy} r="3" fill="#ffffff" />
                <circle cx={cx} cy={cy} r="8" fill="none" stroke="rgba(255, 255, 255, 0.5)" strokeWidth="1.5" />
              </motion.g>
            ) : null}

            {/* Guessed Position Marker */}
            <g>
              {/* Outer halo */}
              <circle
                cx={activePos.x}
                cy={activePos.y}
                r="16"
                fill="none"
                stroke={isGuessing ? "rgba(255, 255, 255, 0.3)" : (resultVisual?.hexColor ?? "white")}
                strokeWidth="1.8"
              />
              {/* Crosshair lines */}
              <line
                x1={activePos.x - 10}
                y1={activePos.y}
                x2={activePos.x + 10}
                y2={activePos.y}
                stroke={isGuessing ? "white" : (resultVisual?.hexColor ?? "white")}
                strokeWidth="1.8"
              />
              <line
                x1={activePos.x}
                y1={activePos.y - 10}
                x2={activePos.x}
                y2={activePos.y + 10}
                stroke={isGuessing ? "white" : (resultVisual?.hexColor ?? "white")}
                strokeWidth="1.8"
              />
              {/* Center point */}
              <circle
                cx={activePos.x}
                cy={activePos.y}
                r="3.5"
                fill={isGuessing ? "white" : (resultVisual?.hexColor ?? "white")}
              />
            </g>
          </svg>
        </div>
      </div>

      <AnimatePresence mode="wait" initial={false}>
        {isGuessing ? (
          <motion.button
            key="center-lock"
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
            key="center-next"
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
            key="center-retry"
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
