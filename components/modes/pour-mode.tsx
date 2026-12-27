"use client";

import { playSound } from "@/lib/sound";
import { AnimatePresence, motion } from "framer-motion";
import React, { useEffect, useMemo, useRef, useState } from "react";
import ScoreReveal from "@/components/score-reveal";
import ModeShell from "@/components/modes/mode-shell";
import {
  GUESSING,
  REVEALED,
  createPourTarget,
  getResultVisual,
  scoreFromPourDifference,
} from "@/lib/game-utils";
import type { PourTarget, RoundScoreRecord } from "@/lib/types";

interface PourModeProps {
  initialTarget: PourTarget;
  onRoundComplete?: (result: RoundScoreRecord) => void;
  onNextRound?: () => void;
  nextRoundLabel?: string;
}

export default function PourMode({
  initialTarget,
  onRoundComplete,
  onNextRound,
  nextRoundLabel = "Next Round",
}: PourModeProps) {
  const [mode, setMode] = useState<string>(GUESSING);
  const [targetConfig, setTargetConfig] = useState<PourTarget>(initialTarget);
  const [renderState, setRenderState] = useState<{ vol: number; amp: number; time: number }>({
    vol: 0,
    amp: 0,
    time: 0,
  });
  const [revealedVol, setRevealedVol] = useState<number | null>(null);
  const [score, setScore] = useState<number | null>(null);
  const [flashKey, setFlashKey] = useState<number>(0);
  const [isPouring, setIsPouring] = useState<boolean>(false);

  const frameRef = useRef<number | null>(null);
  const lastTsRef = useRef<number>(0);
  const volRef = useRef<number>(0);
  const ampRef = useRef<number>(0);
  const timeRef = useRef<number>(0);
  const frameCountRef = useRef<number>(0);
  const isPouringRef = useRef<boolean>(false);

  const resultVisual = useMemo(() => {
    if (score === null) return null;
    return getResultVisual(score);
  }, [score]);

  const isGuessing = mode === GUESSING;
  const { capacity, targetVolume, containerStyle } = targetConfig;

  useEffect(() => {
    isPouringRef.current = isPouring;
  }, [isPouring]);

  useEffect(() => {
    return () => {
      if (frameRef.current) {
        cancelAnimationFrame(frameRef.current);
      }
    };
  }, []);

  const stopPouring = () => {
    if (frameRef.current) {
      cancelAnimationFrame(frameRef.current);
      frameRef.current = null;
    }
    setIsPouring(false);
  };

  const finalizePour = () => {
    if (!isGuessing || !isPouringRef.current) return;
    stopPouring();

    // Let the surface settle smoothly instead of freezing mid-wave
    if (ampRef.current > 0.03) {
      lastTsRef.current = 0;
      frameRef.current = requestAnimationFrame(settleTick);
    }

    const finalVol = Math.round(volRef.current);
    const finalScore = scoreFromPourDifference(targetVolume, finalVol, capacity);

    setRevealedVol(finalVol);
    setScore(finalScore);
    setMode(REVEALED);
    setFlashKey((current) => current + 1);
    onRoundComplete?.({ score: finalScore, guessDisplay: `${finalVol} mL`, targetDisplay: `${targetVolume} mL` });
  };

  const advanceMotion = (deltaSeconds: number, targetAmp: number) => {
    timeRef.current += deltaSeconds;
    ampRef.current += (targetAmp - ampRef.current) * Math.min(1, deltaSeconds * 7);
  };

  const settleTick = (timestamp: number) => {
    if (!lastTsRef.current) lastTsRef.current = timestamp;
    const deltaSeconds = (timestamp - lastTsRef.current) / 1000;
    lastTsRef.current = timestamp;

    advanceMotion(deltaSeconds, 0);
    setRenderState({ vol: volRef.current, amp: ampRef.current, time: timeRef.current });

    if (ampRef.current > 0.03) {
      frameRef.current = requestAnimationFrame(settleTick);
    } else {
      ampRef.current = 0;
      frameRef.current = null;
    }
  };

  const tickPour = (timestamp: number) => {
    if (!lastTsRef.current) lastTsRef.current = timestamp;
    const deltaSeconds = (timestamp - lastTsRef.current) / 1000;
    lastTsRef.current = timestamp;

    // Pour speed: fills container in ~3.6 seconds
    const pourSpeed = capacity / 3.6;

    volRef.current = Math.min(capacity, volRef.current + pourSpeed * deltaSeconds);
    advanceMotion(deltaSeconds, isPouringRef.current ? 1 : 0);

    // Throttle React renders to every 2nd frame (~30fps)
    frameCountRef.current++;
    if (frameCountRef.current % 2 === 0) {
      setRenderState({ vol: volRef.current, amp: ampRef.current, time: timeRef.current });
    }

    if (volRef.current < capacity && isPouringRef.current) {
      frameRef.current = requestAnimationFrame(tickPour);
    } else if (volRef.current >= capacity) {
      finalizePour();
    }
  };

  const startPouring = (event: React.PointerEvent<HTMLButtonElement>) => {
    if (!isGuessing || isPouring) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    playSound("water");
    setIsPouring(true);
    lastTsRef.current = 0;
    frameRef.current = requestAnimationFrame(tickPour);
  };

  const onPourPointerUp = (event: React.PointerEvent<HTMLButtonElement>) => {
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    finalizePour();
  };

  const resetRound = () => {
    stopPouring();
    setTargetConfig(createPourTarget());
    setRenderState({ vol: 0, amp: 0, time: 0 });
    setRevealedVol(null);
    setScore(null);
    setMode(GUESSING);
    lastTsRef.current = 0;
    volRef.current = 0;
    ampRef.current = 0;
    timeRef.current = 0;
    frameCountRef.current = 0;
  };

  const displayVol = isGuessing ? renderState.vol : revealedVol;
  const fillFraction = Math.min(1, (displayVol ?? 0) / capacity);

  // Vessel Geometry Parameters
  // viewBox: 0 0 260 280
  const topY = 60;
  const botY = 250;
  const vesselH = botY - topY; // 190px usable height

  // Container Glass Outer Path and Inner Clip Path
  let glassOuterPath = "";
  let innerCavityPath = "";
  let capacityTickX = 180;

  if (containerStyle === 0) {
    // Beaker (Straight sides with top lip)
    glassOuterPath = `M 50 50 L 50 60 L 60 60 L 60 250 A 10 10 0 0 0 70 260 L 170 260 A 10 10 0 0 0 180 250 L 180 60 L 190 60 L 190 50 Z`;
    innerCavityPath = `M 60 55 L 60 250 A 10 10 0 0 0 70 260 L 170 260 A 10 10 0 0 0 180 250 L 180 55 Z`;
    capacityTickX = 180;
  } else if (containerStyle === 1) {
    // Conical Flask (Erlenmeyer: narrow neck at top, wide slanted base)
    glassOuterPath = `M 100 50 L 100 80 L 50 240 A 12 12 0 0 0 62 255 L 178 255 A 12 12 0 0 0 190 240 L 140 80 L 140 50 Z`;
    innerCavityPath = `M 102 52 L 102 80 L 52 240 A 12 12 0 0 0 64 252 L 176 252 A 12 12 0 0 0 188 240 L 138 80 L 138 52 Z`;
    capacityTickX = 140;
  } else {
    // Tall Cylinder (Slim)
    glassOuterPath = `M 75 40 L 75 50 L 82 50 L 82 250 A 8 8 0 0 0 90 258 L 150 258 A 8 8 0 0 0 158 250 L 158 50 L 165 50 L 165 40 Z`;
    innerCavityPath = `M 82 48 L 82 250 A 8 8 0 0 0 90 258 L 150 258 A 8 8 0 0 0 158 250 L 158 48 Z`;
    capacityTickX = 158;
  }

  // Calculate current liquid surface Y
  const liquidY = botY - fillFraction * vesselH;
  const targetY = botY - (targetVolume / capacity) * vesselH;

  // Calculate wall width at liquidY for surface wave
  let leftWallX = 60;
  let rightWallX = 180;

  if (containerStyle === 0) {
    leftWallX = 60;
    rightWallX = 180;
  } else if (containerStyle === 1) {
    if (liquidY >= 80) {
      const t = (liquidY - 80) / (240 - 80);
      leftWallX = 100 - t * 50;
      rightWallX = 140 + t * 50;
    } else {
      leftWallX = 100;
      rightWallX = 140;
    }
  } else {
    leftWallX = 82;
    rightWallX = 158;
  }

  // Wave path for organic liquid surface (spans full canvas width so clipPath fills entire vessel base)
  // Amplitude eases in/out via ampRef so the surface never snaps between still and wavy
  const amp = renderState.amp * 3.5;
  const t = renderState.time;

  const buildSurfacePath = (surfaceAmp: number) => {
    const segments = 10;
    const points: [number, number][] = [];
    for (let i = 0; i <= segments; i++) {
      const x = -20 + (300 / segments) * i;
      const y =
        liquidY +
        Math.sin(t * 6.5 + x * 0.045) * surfaceAmp +
        Math.sin(t * 4.1 + x * 0.085 + 1.7) * surfaceAmp * 0.45;
      points.push([x, y]);
    }
    let d = `M ${points[0][0]} ${points[0][1]}`;
    for (let i = 1; i < points.length; i++) {
      const [px, py] = points[i - 1];
      const [qx, qy] = points[i];
      d += ` Q ${px} ${py} ${(px + qx) / 2} ${(py + qy) / 2}`;
    }
    const last = points[points.length - 1];
    d += ` L ${last[0]} ${last[1]} L 280 ${botY + 30} L -20 ${botY + 30} Z`;
    return d;
  };

  const surfaceWavePath = buildSurfacePath(amp);

  // Measurement Ticks Generation (Revealed)
  const numTicks = 5;
  const ticks = useMemo(() => {
    const list: { volMark: number; markY: number }[] = [];
    for (let i = 1; i <= numTicks; i++) {
      const volMark = Math.round((capacity / numTicks) * i);
      const markY = botY - (volMark / capacity) * vesselH;
      list.push({ volMark, markY });
    }
    return list;
  }, [capacity, botY, vesselH]);

  const leftContent = (
    <AnimatePresence mode="wait">
      {isGuessing ? (
        <motion.div
          key="pour-guessing"
          initial={{ opacity: 0, y: 26 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -20 }}
          transition={{ type: "spring", stiffness: 140, damping: 20, mass: 0.95 }}
          className="space-y-6"
        >
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-[0.25em] text-white/45">Target Volume</p>
            <p className="font-display text-[clamp(2.8rem,11vw,5.5rem)] font-black leading-[0.92] tracking-tight text-white">
              {targetVolume} mL
            </p>
          </div>

          <p className="max-w-md text-sm text-white/55 sm:text-base">
            Hold the pour button to stream liquid into the glass. Release when you estimate you&apos;ve reached {targetVolume} mL.
          </p>
        </motion.div>
      ) : (
        <ScoreReveal
          targetDisplay={`${targetVolume} mL`}
          guessDisplay={`${revealedVol} mL`}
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
      <div className="space-y-3">
        <p className="text-xs font-semibold uppercase tracking-[0.3em] text-white/50">
          {isGuessing ? "Hold Button To Pour" : "Volume Measurement"}
        </p>

        {/* Vessel SVG Arena */}
        <div className="relative mx-auto flex h-[16rem] w-full max-w-[19rem] select-none items-center justify-center overflow-hidden rounded-[1.8rem] border border-white/10 bg-white/[0.02] sm:h-[17.5rem] sm:max-w-[21rem]">
          <svg viewBox="0 0 260 280" className="h-full w-full">
            <defs>
              {/* Liquid Cyan Gradient */}
              <linearGradient id="liquidGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.9" />
                <stop offset="50%" stopColor="#0284c7" stopOpacity="0.95" />
                <stop offset="100%" stopColor="#0369a1" stopOpacity="1" />
              </linearGradient>

              {/* Stream Gradient */}
              <linearGradient id="streamGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#7dd3fc" stopOpacity="0.9" />
                <stop offset="100%" stopColor="#38bdf8" stopOpacity="0.95" />
              </linearGradient>

              {/* Glass Reflection */}
              <linearGradient id="glassGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="rgba(255,255,255,0.18)" />
                <stop offset="20%" stopColor="rgba(255,255,255,0.04)" />
                <stop offset="80%" stopColor="rgba(255,255,255,0.02)" />
                <stop offset="100%" stopColor="rgba(255,255,255,0.15)" />
              </linearGradient>

              {/* Inner Cavity Clip Path to constrain liquid perfectly inside glass walls */}
              <clipPath id="innerCavityClip">
                <path d={innerCavityPath} />
              </clipPath>
            </defs>

            {/* Tap Nozzle at top */}
            <rect x="110" y="10" width="20" height="15" rx="3" fill="#94a3b8" />
            <rect x="115" y="25" width="10" height="10" rx="2" fill="#64748b" />

            {/* Animated Pouring Liquid Stream (kept mounted during guessing so it can fade out) */}
            {isGuessing && fillFraction < 1 ? (
              <g>
                {(() => {
                  const sway = Math.sin(t * 9) * 1.2;
                  const topW = 3.4;
                  const botW = 2.1;
                  const cxTop = 120;
                  const cxBot = 120 + sway;
                  return (
                    <path
                      d={`M ${cxTop - topW} 35 L ${cxTop + topW} 35 L ${cxBot + botW} ${liquidY - 1} L ${cxBot - botW} ${liquidY - 1} Z`}
                      fill="url(#streamGrad)"
                      opacity={isPouring ? 1 : 0}
                      style={{ transition: "opacity 150ms ease-out" }}
                    />
                  );
                })()}
                {/* Ripple rings expanding from the impact point */}
                {[0, 1].map((k) => {
                  const rippleP = (t * 1.5 + k * 0.5) % 1;
                  const sway = Math.sin(t * 9) * 1.2;
                  return (
                    <circle
                      key={k}
                      cx={120 + sway * 0.6}
                      cy={liquidY}
                      r={4 + rippleP * 13}
                      fill="none"
                      stroke="#7dd3fc"
                      strokeWidth={0.5 + 2 * (1 - rippleP)}
                      opacity={(isPouring ? 1 : 0) * (1 - rippleP) * 0.55}
                    />
                  );
                })}
              </g>
            ) : null}

            {/* Container Glass Outer Body Fill */}
            <path d={glassOuterPath} fill="url(#glassGrad)" />

            {/* Liquid Fill Clipped Perfectly Inside Vessel Cavity */}
            <g clipPath="url(#innerCavityClip)">
              {fillFraction > 0.005 ? (
                <g>
                  <path d={surfaceWavePath} fill="url(#liquidGrad)" />

                  {/* Ultra-subtle Tier Color Sheen Overlay on Reveal */}
                  {!isGuessing ? (
                    <motion.path
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 0.08 }}
                      transition={{ duration: 0.4 }}
                      d={surfaceWavePath}
                      fill={resultVisual?.hexColor ?? "#38bdf8"}
                    />
                  ) : null}

                  {/* Surface highlight / Guess line */}
                  <line
                    x1={leftWallX}
                    y1={liquidY}
                    x2={rightWallX}
                    y2={liquidY}
                    stroke={isGuessing ? "#bae6fd" : (resultVisual?.hexColor ?? "#38bdf8")}
                    strokeWidth={isGuessing ? "2.5" : "3.5"}
                    strokeOpacity={isGuessing ? "0.8" : "1"}
                  />

                  {/* Rising Bubbles (procedural rise cycles, no stepped CSS keyframes) */}
                  {isPouring
                    ? [
                        { x: 105, r: 2.4, speed: 0.55, offset: 0.0, wobble: 3 },
                        { x: 135, r: 3, speed: 0.42, offset: 0.37, wobble: 4 },
                        { x: 118, r: 2, speed: 0.68, offset: 0.71, wobble: 2.5 },
                        { x: 148, r: 1.7, speed: 0.5, offset: 0.52, wobble: 3.5 },
                      ].map((b) => {
                        const p = (t * b.speed + b.offset) % 1;
                        const startY = botY - 12;
                        const endY = liquidY + 4;
                        const y = startY + (endY - startY) * p;
                        const opacity = Math.min(p / 0.12, (1 - p) / 0.18, 1) * 0.75;
                        const cx = b.x + Math.sin(t * 2.2 + b.offset * 10) * b.wobble;
                        return (
                          <circle key={b.offset} cx={cx} cy={y} r={b.r * (0.8 + 0.35 * p)} fill="#e0f2fe" opacity={opacity} />
                        );
                      })
                    : null}
                </g>
              ) : null}
            </g>

            {/* Glass Container Outer Outline */}
            <path d={glassOuterPath} fill="none" stroke="rgba(255, 255, 255, 0.4)" strokeWidth="2.5" strokeLinejoin="round" />

            {/* Top Capacity Marking (Always visible during guessing) */}
            <g>
              <line x1={capacityTickX} y1={topY} x2={capacityTickX + 12} y2={topY} stroke="rgba(255,255,255,0.7)" strokeWidth="2" />
              <text x={capacityTickX + 16} y={topY + 4} fill="rgba(255,255,255,0.85)" fontSize="10" fontWeight="bold">
                {capacity} mL
              </text>
            </g>

            {/* Measurement Ticks (Revealed on lock in) */}
            {!isGuessing ? (
              <motion.g
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ type: "spring", stiffness: 160, damping: 20, mass: 0.8 }}
              >
                {ticks.map(({ volMark, markY }) => (
                  <g key={volMark}>
                    <line x1="50" y1={markY} x2="62" y2={markY} stroke="rgba(255, 255, 255, 0.6)" strokeWidth="1.5" />
                    <text x="44" y={markY + 3} fill="rgba(255, 255, 255, 0.65)" fontSize="9" fontWeight="bold" textAnchor="end">
                      {volMark}
                    </text>
                  </g>
                ))}
              </motion.g>
            ) : null}

            {/* User's Guess Line & Badge on Reveal (Dynamic side positioning to prevent overlap) */}
            {!isGuessing ? (
              <motion.g
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ type: "spring", stiffness: 180, damping: 20, mass: 0.8 }}
                style={{ transformOrigin: `120px ${liquidY}px` }}
              >
                <line
                  x1="45"
                  y1={liquidY}
                  x2="195"
                  y2={liquidY}
                  stroke={resultVisual?.hexColor ?? "#38bdf8"}
                  strokeWidth="2.5"
                />
                {Math.abs(liquidY - targetY) < 20 ? (
                  /* When close to target, put Guess badge on LEFT side to avoid overlap */
                  <g>
                    <rect
                      x="0"
                      y={liquidY - 9}
                      width="45"
                      height="18"
                      rx="4"
                      fill={resultVisual?.hexColor ?? "#38bdf8"}
                    />
                    <text x="22" y={liquidY + 3} fill="#000" fontSize="8.5" fontWeight="900" textAnchor="middle">
                      {revealedVol}mL
                    </text>
                  </g>
                ) : (
                  /* Standard right side badge */
                  <g>
                    <rect
                      x="197"
                      y={liquidY - 9}
                      width="48"
                      height="18"
                      rx="4"
                      fill={resultVisual?.hexColor ?? "#38bdf8"}
                    />
                    <text x="221" y={liquidY + 3} fill="#000" fontSize="9" fontWeight="900" textAnchor="middle">
                      {revealedVol}mL
                    </text>
                  </g>
                )}
              </motion.g>
            ) : null}

            {/* Target Ghost Line (Revealed on lock in) */}
            {!isGuessing ? (
              <motion.g
                initial={{ opacity: 0, scale: 0.85 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ type: "spring", stiffness: 170, damping: 20, mass: 0.8 }}
                style={{ transformOrigin: `120px ${targetY}px` }}
              >
                <line
                  x1="45"
                  y1={targetY}
                  x2="195"
                  y2={targetY}
                  stroke="rgba(255, 255, 255, 0.75)"
                  strokeWidth="2"
                  strokeDasharray="4 3"
                />
                <rect x="197" y={targetY - 9} width="48" height="18" rx="4" fill="rgba(255, 255, 255, 0.85)" />
                <text x="221" y={targetY + 3} fill="#000" fontSize="9" fontWeight="900" textAnchor="middle">
                  {targetVolume}mL
                </text>
              </motion.g>
            ) : null}
          </svg>
        </div>
      </div>

      <AnimatePresence mode="wait" initial={false}>
        {isGuessing ? (
          <motion.button
            key="pour-button"
            type="button"
            onPointerDown={startPouring}
            onPointerUp={onPourPointerUp}
            onPointerCancel={onPourPointerUp}
            onBlur={finalizePour}
            onContextMenu={(e) => e.preventDefault()}
            animate={{ scale: isPouring ? 1.02 : 1 }}
            transition={{ type: "spring", stiffness: 240, damping: 20, mass: 0.7 }}
            className="font-display h-14 w-full rounded-2xl bg-white text-[0.9rem] font-black uppercase tracking-[0.14em] text-black touch-none select-none [-webkit-user-select:none] [-webkit-touch-callout:none] [-webkit-tap-highlight-color:transparent] sm:h-16 sm:text-base"
          >
            <span className="pointer-events-none">{isPouring ? "Pouring Liquid..." : "Hold To Pour"}</span>
          </motion.button>
        ) : onNextRound ? (
          <motion.button
            key="pour-next"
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
            key="pour-retry"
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
