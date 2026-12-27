"use client";

import { playSound } from "@/lib/sound";
import { AnimatePresence, motion, animate, useMotionValue, useMotionValueEvent } from "framer-motion";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import ResultFlash from "@/components/result-flash";
import { getConsolidatedVisual, getResultVisual } from "@/lib/game-utils";
import type { DetailedConsolidatedVisual } from "@/lib/game-utils";
import type { GameMode, RoundScoreRecord } from "@/lib/types";

const TOTAL_ROUNDS = 3;

interface AnimatedScoreProps {
  value: number;
}

function AnimatedScore({ value }: AnimatedScoreProps) {
  const motionValue = useMotionValue(0);
  const spanRef = useRef<HTMLSpanElement>(null);

  useMotionValueEvent(motionValue, "change", (latest) => {
    if (spanRef.current) {
      spanRef.current.textContent = String(Math.round(latest));
    }
  });

  useEffect(() => {
    motionValue.set(0);
    const controls = animate(motionValue, value, {
      type: "spring",
      stiffness: 100,
      damping: 20,
      mass: 0.9,
    });
    return () => controls.stop();
  }, [value, motionValue]);

  return <span ref={spanRef}>0</span>;
}

interface RoundDotsProps {
  results: RoundScoreRecord[];
  currentRound: number;
  totalRounds: number;
}

function RoundDots({ results, currentRound, totalRounds }: RoundDotsProps) {
  return (
    <div className="flex items-center justify-center gap-2.5">
      {Array.from({ length: totalRounds }, (_, i) => {
        const roundIndex = i;
        const result = results[roundIndex];
        const isCurrent = roundIndex === currentRound;
        const isCompleted = result != null;

        let dotClass = "bg-white/12 ring-1 ring-white/20";
        let dotStyle: React.CSSProperties = {};

        if (isCompleted && result) {
          const visual = getResultVisual(result.score);
          dotStyle = { backgroundColor: visual.hexColor };
          dotClass = "ring-1 ring-white/25";
        } else if (isCurrent) {
          dotClass = "bg-white/40 ring-1 ring-white/40";
        }

        return (
          <motion.div
            key={roundIndex}
            className={`h-2.5 w-2.5 rounded-full transition-colors duration-300 ${dotClass}`}
            style={dotStyle}
            animate={isCurrent && !isCompleted ? { scale: [1, 1.25, 1] } : { scale: 1 }}
            transition={
              isCurrent && !isCompleted
                ? { repeat: Infinity, duration: 1.8, ease: "easeInOut" }
                : { duration: 0.2 }
            }
          />
        );
      })}
    </div>
  );
}

interface FinalSummaryProps {
  results: RoundScoreRecord[];
  consolidatedVisual: DetailedConsolidatedVisual;
  averageScore: number;
  onPlayAgain: () => void;
}

function FinalSummary({ results, consolidatedVisual, averageScore, onPlayAgain }: FinalSummaryProps) {
  const [flashKey] = useState<number>(1);

  return (
    <section className="relative flex h-full w-full overflow-hidden rounded-[2.1rem] bg-[#0a0a0a] ring-1 ring-white/10 shadow-[0_38px_95px_-45px_rgba(0,0,0,0.95)]">
      <ResultFlash flashKey={flashKey} tone={consolidatedVisual.tone} />

      <div className="relative z-10 grid h-full w-full grid-rows-[1fr_auto] overflow-y-auto lg:grid-cols-[1.1fr_1fr] lg:grid-rows-[1fr]">
        {/* Left: Score + Remark */}
        <div className="flex flex-col justify-center border-b border-white/10 p-4 sm:p-7 lg:border-b-0 lg:border-r lg:p-9 xl:p-11">
          <motion.div
            initial={{ opacity: 0, y: 26 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ type: "spring", stiffness: 130, damping: 18, mass: 0.9 }}
            className="space-y-2 sm:space-y-5"
          >
            <p className="text-[0.68rem] font-semibold uppercase tracking-[0.3em] text-white/55">Game Complete</p>

            <div className="space-y-1">
              <p className="text-sm font-semibold uppercase tracking-[0.25em] text-white/45">Average Score</p>
              <div className={`font-display text-[clamp(4rem,16vw,9rem)] font-black leading-[0.86] tracking-tight ${consolidatedVisual.scoreClass}`}>
                <AnimatedScore value={averageScore} />
              </div>
            </div>

            <div className="space-y-1">
              <p className="text-[0.68rem] font-semibold uppercase tracking-[0.3em] text-white/55">{consolidatedVisual.label}</p>
            </div>

            <p className="max-w-lg text-xs leading-relaxed text-white/65 sm:text-sm">{consolidatedVisual.remark}</p>
          </motion.div>
        </div>

        {/* Right: Round Breakdown + Play Again */}
        <div className="flex flex-col justify-center gap-4 p-4 sm:gap-6 sm:p-7 lg:p-9 xl:p-11">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ type: "spring", stiffness: 130, damping: 18, mass: 0.9, delay: 0.1 }}
            className="space-y-4"
          >
            <p className="text-xs font-semibold uppercase tracking-[0.3em] text-white/50">Round Breakdown</p>

            <div className="space-y-2.5">
              {results.map((result, index) => {
                const visual = getResultVisual(result.score);
                return (
                  <motion.div
                    key={index}
                    initial={{ opacity: 0, x: -12 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ type: "spring", stiffness: 160, damping: 20, delay: 0.15 + index * 0.1 }}
                    className="flex items-center gap-2 rounded-xl bg-white/[0.04] px-3 py-2 sm:gap-3 sm:px-4 sm:py-3 ring-1 ring-white/8"
                  >
                    <span className="text-[0.64rem] font-semibold uppercase tracking-[0.22em] text-white/45 w-16 shrink-0">
                      Round {index + 1}
                    </span>
                    <div
                      className="h-2 w-2 shrink-0 rounded-full"
                      style={{ backgroundColor: visual.hexColor }}
                    />
                    <span className={`font-display text-lg font-black tracking-tight ${visual.scoreClass}`}>
                      {result.score}
                    </span>
                    <span className="ml-auto text-right text-[0.62rem] font-semibold uppercase tracking-[0.1em] text-white/55">
                      {result.guessDisplay} : {result.targetDisplay}
                    </span>
                  </motion.div>
                );
              })}
            </div>
          </motion.div>

          <motion.button
            type="button"
            onClick={onPlayAgain}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ type: "spring", stiffness: 160, damping: 20, delay: 0.5 }}
            whileHover={{ y: -2 }}
            whileTap={{ scale: 0.985, y: 0 }}
            className="font-display h-14 w-full rounded-2xl bg-white text-base font-black uppercase tracking-[0.14em] text-black sm:h-[4.5rem] sm:text-lg"
          >
            Play Again
          </motion.button>
        </div>
      </div>
    </section>
  );
}

interface RoundOrchestratorProps<T> {
  modeKey: GameMode | string;
  createTarget: () => T;
  renderMode: (
    target: T,
    onRoundComplete: (result: RoundScoreRecord) => void,
    onNextRound: (() => void) | null,
    nextRoundLabel: string | null
  ) => React.ReactNode;
}

export default function RoundOrchestrator<T>({
  modeKey,
  createTarget,
  renderMode,
}: RoundOrchestratorProps<T>) {
  const [currentRound, setCurrentRound] = useState<number>(0);
  const [roundResults, setRoundResults] = useState<RoundScoreRecord[]>([]);
  const [phase, setPhase] = useState<"playing" | "round-result" | "final-summary">("playing");
  const [roundTargets, setRoundTargets] = useState<T[]>(() =>
    Array.from({ length: TOTAL_ROUNDS }, () => createTarget())
  );

  const onRoundComplete = useCallback(
    (result: RoundScoreRecord) => {
      const newResults = [...roundResults, result];
      setRoundResults(newResults);
      setPhase("round-result");
    },
    [roundResults]
  );

  const advanceRound = useCallback(() => {
    const nextRound = currentRound + 1;
    if (nextRound >= TOTAL_ROUNDS) {
      playSound("sparkle");
      setPhase("final-summary");
    } else {
      setCurrentRound(nextRound);
      setPhase("playing");
    }
  }, [currentRound]);

  const playAgain = useCallback(() => {
    setCurrentRound(0);
    setRoundResults([]);
    setPhase("playing");
    setRoundTargets(Array.from({ length: TOTAL_ROUNDS }, () => createTarget()));
  }, [createTarget]);

  const averageScore = useMemo(() => {
    if (roundResults.length === 0) return 0;
    const total = roundResults.reduce((sum, r) => sum + r.score, 0);
    return Math.round(total / roundResults.length);
  }, [roundResults]);

  const consolidatedVisual = useMemo(() => {
    return getConsolidatedVisual(averageScore);
  }, [averageScore]);

  if (phase === "final-summary") {
    return (
      <AnimatePresence mode="wait">
        <motion.div
          key="final-summary"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -12 }}
          transition={{ type: "spring", stiffness: 140, damping: 20, mass: 0.9 }}
          className="h-full"
        >
          <FinalSummary
            results={roundResults}
            consolidatedVisual={consolidatedVisual}
            averageScore={averageScore}
            onPlayAgain={playAgain}
          />
        </motion.div>
      </AnimatePresence>
    );
  }

  const currentTarget = roundTargets[currentRound];
  const isRoundResult = phase === "round-result";
  const nextRoundLabel = currentRound + 1 >= TOTAL_ROUNDS ? "See Results" : "Next Round";

  return (
    <div className="flex h-full flex-col gap-3">
      {/* Round Progress */}
      <div className="flex items-center justify-between px-1">
        <p className="text-[0.6rem] font-semibold uppercase tracking-[0.28em] text-white/35">
          Round {currentRound + 1} of {TOTAL_ROUNDS}
        </p>
        <RoundDots results={roundResults} currentRound={currentRound} totalRounds={TOTAL_ROUNDS} />
      </div>

      {/* Mode Content */}
      <div className="min-h-0 flex-1">
        <AnimatePresence mode="wait">
          <motion.div
            key={`${modeKey}-round-${currentRound}`}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ type: "spring", stiffness: 140, damping: 20, mass: 0.9 }}
            className="h-full"
          >
            {renderMode(
              currentTarget,
              onRoundComplete,
              isRoundResult ? advanceRound : null,
              isRoundResult ? nextRoundLabel : null
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
