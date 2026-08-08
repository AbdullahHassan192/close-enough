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
