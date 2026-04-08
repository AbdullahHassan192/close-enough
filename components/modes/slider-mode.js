"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useMemo, useState } from "react";
import GuessSlider from "@/components/guess-slider";
import ScoreReveal from "@/components/score-reveal";
import ModeShell from "@/components/modes/mode-shell";
import { GUESSING, REVEALED, clampScore, createSliderTarget, getResultVisual } from "@/lib/game-utils";

function calculateScore(target, guess) {
  return clampScore(100 - Math.abs(target - guess));
}

export default function SliderMode({ initialTarget }) {
  const [mode, setMode] = useState(GUESSING);
  const [target, setTarget] = useState(initialTarget);
  const [guess, setGuess] = useState(50);
  const [revealedGuess, setRevealedGuess] = useState(null);
  const [score, setScore] = useState(null);
  const [flashKey, setFlashKey] = useState(0);

  const resultVisual = useMemo(() => {
    if (score === null) {
      return null;
    }

    return getResultVisual(score);
  }, [score]);

  const isGuessing = mode === GUESSING;

  const lockGuess = () => {
    const finalGuess = Math.round(guess);
    const finalScore = calculateScore(target, finalGuess);

    setRevealedGuess(finalGuess);
    setScore(finalScore);
    setMode(REVEALED);
    setFlashKey((current) => current + 1);
  };

  const resetRound = () => {
    setTarget(createSliderTarget());
    setGuess(50);
    setRevealedGuess(null);
    setScore(null);
    setMode(GUESSING);
  };

  const leftContent = (
    <AnimatePresence mode="wait">
      {isGuessing ? (
        <motion.div
          key="slider-guessing"
          initial={{ opacity: 0, y: 26 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -20 }}
          transition={{ type: "spring", stiffness: 140, damping: 20, mass: 0.95 }}
          className="space-y-8"
        >
          <p className="text-xs font-semibold uppercase tracking-[0.34em] text-white/55">Slider Match</p>
          <div>
            <p className="mb-3 text-sm font-semibold uppercase tracking-[0.25em] text-white/45">Drag To</p>
            <p className="font-display text-[clamp(4.2rem,19vw,12rem)] font-black leading-[0.86] tracking-tight text-white">{target}</p>
          </div>
          <p className="max-w-md text-sm text-white/55 sm:text-base">
            No numbers, no hints. Lock your position and find out how close enough you really are.
          </p>
        </motion.div>
      ) : (
        <ScoreReveal
          target={target}
          guess={revealedGuess}
          score={score}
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
      <div>
        <p className="mb-4 text-xs font-semibold uppercase tracking-[0.3em] text-white/50">Your Position</p>
        <GuessSlider value={guess} onChange={setGuess} disabled={!isGuessing} />
      </div>

      <AnimatePresence mode="wait" initial={false}>
        {isGuessing ? (
          <motion.button
            key="slider-lock"
            type="button"
            onClick={lockGuess}
            whileHover={{ y: -2 }}
            whileTap={{ scale: 0.985, y: 0 }}
            transition={{ type: "spring", stiffness: 280, damping: 20, mass: 0.7 }}
            className="font-display h-16 w-full rounded-2xl bg-white text-base font-black uppercase tracking-[0.14em] text-black sm:h-[4.5rem] sm:text-lg"
          >
            Lock It In
          </motion.button>
        ) : (
          <motion.button
            key="slider-retry"
            type="button"
            onClick={resetRound}
            whileHover={{ y: -2 }}
            whileTap={{ scale: 0.985, y: 0 }}
            transition={{ type: "spring", stiffness: 280, damping: 20, mass: 0.7 }}
            className="font-display h-16 w-full rounded-2xl bg-white text-base font-black uppercase tracking-[0.14em] text-black sm:h-[4.5rem] sm:text-lg"
          >
            Try Again
          </motion.button>
        )}
      </AnimatePresence>
    </>
  );

  return <ModeShell flashKey={flashKey} tone={resultVisual?.tier ?? null} leftContent={leftContent} rightContent={rightContent} />;
}
