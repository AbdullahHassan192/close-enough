"use client";

import { animate, motion, useMotionValue, useMotionValueEvent } from "framer-motion";
import { useEffect, useRef } from "react";

interface AnimatedValueProps {
  value: number;
  formatter: (value: number) => string | number;
  roundToInteger?: boolean;
}

function AnimatedValue({ value, formatter, roundToInteger = false }: AnimatedValueProps) {
  const motionValue = useMotionValue(0);
  const spanRef = useRef<HTMLSpanElement>(null);

  useMotionValueEvent(motionValue, "change", (latest) => {
    if (spanRef.current) {
      spanRef.current.textContent = String(formatter(roundToInteger ? Math.round(latest) : latest));
    }
  });

  useEffect(() => {
    motionValue.set(0);

    const controls = animate(motionValue, value, {
      type: "spring",
      stiffness: 120,
      damping: 20,
      mass: 0.9,
    });

    return () => controls.stop();
  }, [value, motionValue]);

  return <span ref={spanRef}>{formatter(0)}</span>;
}

interface ScoreRevealProps {
  target?: number | string | null;
  guess?: number | string | null;
  targetDisplay?: string | number | null;
  guessDisplay?: string | number | null;
  score: number;
  scoreToneClass?: string;
  guessToneClass?: string;
  tierLabel?: string;
  remark?: string;
  animateGuess?: boolean;
  animatedGuessValue?: number;
  guessFormatter?: (value: number) => string | number;
}

export default function ScoreReveal({
  target,
  guess,
  targetDisplay,
  guessDisplay,
  score,
  scoreToneClass = "text-white",
  guessToneClass = "text-white/75",
  tierLabel = "Result",
  remark,
  animateGuess = false,
  animatedGuessValue = 0,
  guessFormatter = (value: number) => value,
}: ScoreRevealProps) {
  const resolvedTargetDisplay = targetDisplay ?? target;
  const resolvedGuessDisplay = guessDisplay ?? guess;

  return (
    <motion.div
      key={`round-${target}-${guess}-${score}`}
      initial={{ opacity: 0, y: 26 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -18 }}
      transition={{ type: "spring", stiffness: 130, damping: 18, mass: 0.9 }}
      className="flex min-h-[11rem] flex-col justify-center space-y-4 sm:space-y-5"
    >
      <div className="space-y-1">
        <p className="text-[0.68rem] font-semibold uppercase tracking-[0.3em] text-white/55">Guess / Target</p>
        <div className="font-display flex flex-wrap items-baseline gap-2 text-2xl font-black leading-tight tracking-tight sm:text-3xl lg:text-4xl">
          <span className={guessToneClass}>
            {animateGuess ? (
              <AnimatedValue value={animatedGuessValue} formatter={guessFormatter} />
            ) : (
              resolvedGuessDisplay
            )}
          </span>
          <span className="text-white/35">:</span>
          <span>{resolvedTargetDisplay}</span>
        </div>
      </div>

      <div className="space-y-1">
        <p className="text-[0.68rem] font-semibold uppercase tracking-[0.3em] text-white/55">{tierLabel}</p>
        <div className={`font-display text-4xl font-black leading-none tracking-tight sm:text-5xl lg:text-6xl ${scoreToneClass}`}>
          <AnimatedValue value={score} formatter={(value) => value} roundToInteger />
        </div>
      </div>

      {remark ? <p className="max-w-lg text-xs leading-relaxed text-white/65 sm:text-sm">{remark}</p> : null}
    </motion.div>
  );
}
