"use client";

import { useEffect, useMemo, useRef, type ReactNode } from "react";
import { getResultVisual } from "@/lib/game-utils";
import type { RoundScoreRecord } from "@/lib/types";
import ScoreReveal from "@/components/score-reveal";
import ModeShell from "./mode-shell";

export interface ChallengeProps<T> {
  initialTarget: T;
  onRoundComplete?: (result: RoundScoreRecord) => void;
  onNextRound?: () => void;
  nextRoundLabel?: string;
}

interface ChallengeViewProps extends Omit<ChallengeProps<unknown>, "initialTarget"> {
  title: string;
  prompt: ReactNode;
  instruction: ReactNode;
  result: RoundScoreRecord | null;
  action: ReactNode;
  children: ReactNode;
}

export const actionClass =
  "font-display h-14 w-full shrink-0 rounded-2xl bg-white px-3 text-base uppercase text-black transition hover:bg-white/90 active:scale-[0.985] disabled:cursor-not-allowed disabled:opacity-40 sm:h-16 sm:text-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white";

export function Challenge({
  title, prompt, instruction, result, action, children,
  onRoundComplete, onNextRound, nextRoundLabel = "Next Round",
}: ChallengeViewProps) {
  const visual = useMemo(() => result && getResultVisual(result.score), [result]);
  // Both game flows mount a fresh board each round. Report once, even if the
  // parent supplies a new callback when the standings or round progress change.
  const reported = useRef(false);
  useEffect(() => {
    if (!result || reported.current) return;
    reported.current = true;
    onRoundComplete?.(result);
  }, [result, onRoundComplete]);

  return (
    <ModeShell
      flashKey={result ? 1 : 0}
      tone={visual?.tier}
      leftContent={
        <div className="flex h-full flex-col justify-center" aria-live="polite">
          {result && visual ? (
            <ScoreReveal
              {...result}
              scoreToneClass={visual.scoreClass}
              guessToneClass={visual.guessClass}
              tierLabel={visual.label}
              remark={visual.remark}
            />
          ) : (
            <div className="space-y-3 sm:space-y-5 lg:space-y-7">
              <p className="hidden text-xs font-semibold uppercase tracking-[0.34em] text-white/55 lg:block">{title}</p>
              <h1 className="font-display text-[clamp(2rem,8vw,3.5rem)] leading-[0.96] text-balance lg:text-[clamp(3rem,5vw,5rem)]">{prompt}</h1>
              <p className="max-w-md text-sm leading-relaxed text-white/65 sm:text-base">{instruction}</p>
            </div>
          )}
        </div>
      }
      rightContent={
        <>
          {children}
          {result ? (
            <button type="button" className={actionClass} disabled={!onNextRound} onClick={onNextRound}>
              {nextRoundLabel}
            </button>
          ) : action}
        </>
      }
    />
  );
}
