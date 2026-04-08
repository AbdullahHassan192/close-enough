"use client";

import { animate, motion, useMotionValue, useMotionValueEvent } from "framer-motion";
import { useEffect, useState } from "react";

function AnimatedValue({ value, formatter, roundToInteger = false }) {
  const motionValue = useMotionValue(0);
  const [displayValue, setDisplayValue] = useState(0);

  useMotionValueEvent(motionValue, "change", (latest) => {
    setDisplayValue(roundToInteger ? Math.round(latest) : latest);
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

  return <span>{formatter(displayValue)}</span>;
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
  guessFormatter = (value) => value,
}) {
  const resolvedTargetDisplay = targetDisplay ?? target;
  const resolvedGuessDisplay = guessDisplay ?? guess;

  return (
    <motion.div
      key={`round-${target}-${guess}-${score}`}
      initial={{ opacity: 0, y: 26 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -18 }}
      transition={{ type: "spring", stiffness: 130, damping: 18, mass: 0.9 }}
      className="flex min-h-[12.75rem] flex-col justify-center space-y-6"
    >
      <div className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-[0.34em] text-white/55">Guess / Target</p>
        <div className="font-display flex items-baseline gap-4 text-5xl font-black leading-none tracking-tight sm:text-6xl">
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

      <div className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-[0.34em] text-white/55">{tierLabel}</p>
        <div className={`font-display text-6xl font-black leading-none tracking-tight sm:text-7xl ${scoreToneClass}`}>
          <AnimatedValue value={score} formatter={(value) => value} roundToInteger />
        </div>
      </div>

      {remark ? <p className="max-w-lg text-sm leading-relaxed text-white/62 sm:text-base">{remark}</p> : null}
    </motion.div>
  );
}
