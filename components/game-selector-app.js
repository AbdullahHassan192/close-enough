"use client";

import { AnimatePresence, LayoutGroup, motion } from "framer-motion";
import { useCallback, useEffect, useMemo, useState } from "react";
import AngleMode from "@/components/modes/angle-mode";
import BalanceMode from "@/components/modes/balance-mode";
import CenterMode from "@/components/modes/center-mode";
import PourMode from "@/components/modes/pour-mode";
import SizeMode from "@/components/modes/size-mode";
import SliderMode from "@/components/modes/slider-mode";
import TimeMode from "@/components/modes/time-mode";
import RoundOrchestrator from "@/components/round-orchestrator";
import {
  createAngleTarget,
  createBalanceWeightTarget,
  createCenterTarget,
  createPourTarget,
  createSizeTargetMultiplier,
  createSliderTarget,
  createTimeTargetSeconds,
} from "@/lib/game-utils";

const modeOptions = [
  { key: "slider", label: "Slider Match" },
  { key: "pour", label: "Volume Pour" },
  { key: "center", label: "Center Spot" },
  { key: "balance", label: "Balance Match" },
  { key: "angle", label: "Angle Match" },
  { key: "time", label: "Time Guess" },
  { key: "size", label: "Size Match" },
];

export default function GameSelectorApp({ initialTargets }) {
  const [currentGameMode, setCurrentGameMode] = useState("slider");
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [hasStarted, setHasStarted] = useState(false);

  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key === "Escape") {
        setIsMenuOpen(false);
      }
    };

    window.addEventListener("keydown", onKeyDown);

    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const activeModeLabel = useMemo(() => {
    return modeOptions.find((option) => option.key === currentGameMode)?.label ?? "Slider Match";
  }, [currentGameMode]);

  const createModeTarget = useCallback((modeKey) => {
    if (modeKey === "pour") {
      return createPourTarget();
    }

    if (modeKey === "center") {
      return createCenterTarget();
    }

    if (modeKey === "angle") {
      return createAngleTarget();
    }

    if (modeKey === "time") {
      return createTimeTargetSeconds();
    }

    if (modeKey === "balance") {
      return createBalanceWeightTarget();
    }

    if (modeKey === "size") {
      return createSizeTargetMultiplier();
    }

    return createSliderTarget();
  }, []);

  const renderMode = useCallback(
    (target, onRoundComplete, onNextRound, nextRoundLabel) => {
      const mode = currentGameMode;

      if (mode === "pour") {
        return <PourMode initialTarget={target} onRoundComplete={onRoundComplete} onNextRound={onNextRound} nextRoundLabel={nextRoundLabel} />;
      }

      if (mode === "center") {
        return <CenterMode initialTarget={target} onRoundComplete={onRoundComplete} onNextRound={onNextRound} nextRoundLabel={nextRoundLabel} />;
      }

      if (mode === "angle") {
        return <AngleMode initialTarget={target} onRoundComplete={onRoundComplete} onNextRound={onNextRound} nextRoundLabel={nextRoundLabel} />;
      }

      if (mode === "time") {
        return <TimeMode initialTarget={target} onRoundComplete={onRoundComplete} onNextRound={onNextRound} nextRoundLabel={nextRoundLabel} />;
      }

      if (mode === "balance") {
        return <BalanceMode initialTarget={target} onRoundComplete={onRoundComplete} onNextRound={onNextRound} nextRoundLabel={nextRoundLabel} />;
      }

      if (mode === "size") {
        return <SizeMode initialTarget={target} onRoundComplete={onRoundComplete} onNextRound={onNextRound} nextRoundLabel={nextRoundLabel} />;
      }

      return <SliderMode initialTarget={target} onRoundComplete={onRoundComplete} onNextRound={onNextRound} nextRoundLabel={nextRoundLabel} />;
    },
    [currentGameMode]
  );

  const createTargetForCurrentMode = useCallback(() => {
    return createModeTarget(currentGameMode);
  }, [currentGameMode, createModeTarget]);

  const selectMode = (modeKey) => {
    setCurrentGameMode(modeKey);
    setIsMenuOpen(false);
  };

  return (
    <LayoutGroup>
      <div className="relative flex h-full w-full flex-col">
        <AnimatePresence mode="wait" initial={false}>
          {!hasStarted ? (
            <motion.section
              key="intro"
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ type: "spring", stiffness: 150, damping: 22, mass: 0.9 }}
              className="flex h-full flex-col items-center justify-center px-6 text-center"
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.85 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ type: "spring", stiffness: 180, damping: 22 }}
                className="mb-4 flex items-center justify-center"
              >
                <img src="/logo.svg" alt="Close Enough Logo" className="h-12 w-12 rounded-xl shadow-lg ring-1 ring-white/20 sm:h-14 sm:w-14" />
              </motion.div>

              <motion.p layoutId="brand-title" className="font-display text-[clamp(2.8rem,14vw,7rem)] leading-[0.9] tracking-[-0.055em] text-white">
                CLOSE ENOUGH
              </motion.p>
              <p className="mt-4 text-[0.76rem] font-semibold uppercase tracking-[0.34em] text-white/55 sm:text-[0.84rem]">
                The Art of Estimation
              </p>

              <motion.button
                type="button"
                onClick={() => setHasStarted(true)}
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.985, y: 0 }}
                transition={{ type: "spring", stiffness: 280, damping: 20, mass: 0.7 }}
                className="font-display mt-10 h-14 rounded-full bg-white px-8 text-sm font-black uppercase tracking-[0.2em] text-black"
              >
                Get Started
              </motion.button>
            </motion.section>
          ) : (
            <motion.section
              key="experience"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ type: "spring", stiffness: 140, damping: 20, mass: 0.9 }}
              className="flex h-full min-h-0 flex-col gap-3 sm:gap-4"
            >
              <header className="relative z-30 flex items-center justify-between px-1 sm:px-2">
                <div className="flex items-center gap-2.5">
                  <img src="/logo.svg" alt="Logo" className="h-6 w-6 rounded-lg ring-1 ring-white/20 sm:h-7 sm:w-7" />
                  <motion.p layoutId="brand-title" className="font-display text-[1.1rem] leading-none tracking-[-0.045em] text-white sm:text-[1.35rem]">
                    CLOSE ENOUGH
                  </motion.p>
                </div>

                <div className="relative">
                  <motion.button
                    type="button"
                    onClick={() => setIsMenuOpen((open) => !open)}
                    whileTap={{ scale: 0.98 }}
                    transition={{ type: "spring", stiffness: 300, damping: 24, mass: 0.7 }}
                    className="flex h-10 items-center gap-3 rounded-full bg-white/[0.08] px-4 ring-1 ring-white/14"
                  >
                    <span className="text-[0.64rem] font-semibold uppercase tracking-[0.24em] text-white/82">Switch Game</span>
                    <motion.svg
                      width="12"
                      height="8"
                      viewBox="0 0 12 8"
                      fill="none"
                      animate={{ rotate: isMenuOpen ? 180 : 0 }}
                      transition={{ type: "spring", stiffness: 280, damping: 24, mass: 0.7 }}
                      className="text-white/70"
                      aria-hidden="true"
                    >
                      <path d="M1 1.25L6 6.25L11 1.25" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                    </motion.svg>
                  </motion.button>

                  <AnimatePresence>
                    {isMenuOpen ? (
                      <>
                        <motion.button
                          type="button"
                          aria-label="Close mode menu"
                          onClick={() => setIsMenuOpen(false)}
                          className="fixed inset-0 z-30 bg-transparent"
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                          transition={{ type: "spring", stiffness: 220, damping: 28, mass: 0.75 }}
                        />

                        <motion.div
                          initial={{ opacity: 0, y: -10, scale: 0.98 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={{ opacity: 0, y: -6, scale: 0.98 }}
                          transition={{ type: "spring", stiffness: 220, damping: 24, mass: 0.75 }}
                          className="absolute right-0 top-[calc(100%+0.6rem)] z-40 w-56 rounded-2xl bg-[#101010] p-1.5 ring-1 ring-white/14"
                        >
                          {modeOptions.map((option) => {
                            const isActive = option.key === currentGameMode;

                            return (
                              <button
                                key={option.key}
                                type="button"
                                onClick={() => selectMode(option.key)}
                                className={`relative flex h-10 w-full items-center rounded-xl px-3 text-left ${
                                  isActive ? "bg-white/[0.11]" : "bg-transparent hover:bg-white/[0.06]"
                                }`}
                              >
                                <span className={`text-[0.68rem] font-semibold uppercase tracking-[0.21em] ${isActive ? "text-white" : "text-white/65"}`}>
                                  {option.label}
                                </span>
                              </button>
                            );
                          })}
                        </motion.div>
                      </>
                    ) : null}
                  </AnimatePresence>
                </div>
              </header>

              <div className="px-1 sm:px-2">
                <p className="text-[0.62rem] font-semibold uppercase tracking-[0.3em] text-white/35">Now Playing</p>
                <p className="font-display text-[1.25rem] leading-none tracking-[-0.03em] text-white sm:text-[1.65rem]">{activeModeLabel}</p>
              </div>

              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={currentGameMode}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -12 }}
                  transition={{ type: "spring", stiffness: 140, damping: 20, mass: 0.9 }}
                  className="min-h-0 flex-1"
                >
                  <RoundOrchestrator
                    modeKey={currentGameMode}
                    createTarget={createTargetForCurrentMode}
                    renderMode={renderMode}
                  />
                </motion.div>
              </AnimatePresence>
            </motion.section>
          )}
        </AnimatePresence>
      </div>
    </LayoutGroup>
  );
}
