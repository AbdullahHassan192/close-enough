"use client";

import { motion, useReducedMotion } from "framer-motion";
import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { Challenge, actionClass, type ChallengeProps } from "@/components/modes/challenge";
import { type createDotsTarget, scoreFromDotCount } from "@/lib/dots";
import type { RoundScoreRecord } from "@/lib/types";

import { parseDotCount, validationMessage } from "@/lib/validation";
import { playSound } from "@/lib/sound";

const MEMORY_MS = 1500;
const DOTS_PER_ROW = 10;

export default function DotsMode({
  initialTarget,
  ...props
}: ChallengeProps<ReturnType<typeof createDotsTarget>>) {
  const [phase, setPhase] = useState<"ready" | "memorize" | "guess">("ready");
  const [result, setResult] = useState<RoundScoreRecord | null>(null);
  const [error, setError] = useState("");
  const formId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    if (phase === "memorize") {
      const timer = window.setTimeout(() => {
        playSound("swish");
        setPhase("guess");
      }, MEMORY_MS);
      return () => window.clearTimeout(timer);
    }

    if (phase === "guess") inputRef.current?.focus();
  }, [phase]);

  function submitGuess(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (phase !== "guess" || result) return;
    const guess = parseDotCount(inputRef.current?.value ?? "");
    if (typeof guess !== "number") {
      setError(validationMessage(guess));
      playSound("error");
      inputRef.current?.focus();
      return;
    }

    const count = initialTarget.length;
    setResult({
      score: scoreFromDotCount(count, guess),
      guessDisplay: String(guess),
      targetDisplay: String(count),
    });
  }

  const rowCount = Math.ceil(initialTarget.length / DOTS_PER_ROW);
  const showDots = phase === "memorize" || result !== null;
  const board = (
    <div className="relative mx-auto grid aspect-[5/4] w-full max-w-[19rem] place-items-center overflow-hidden rounded-[1.6rem] bg-white/[0.045] sm:max-w-[22.5rem]">
      {phase === "ready" && (
        <div className="grid place-items-center gap-4">
          <svg aria-hidden="true" viewBox="0 0 64 64" className="size-16" fill="none" stroke="currentColor">
            <circle cx="32" cy="32" r="27" pathLength="12" strokeWidth="5" strokeDasharray="0 1" strokeLinecap="round" />
            <path d="M32 14V32L44 39" strokeWidth="3" strokeLinecap="round" />
          </svg>
          <span className="text-sm font-medium text-white/65">1.5 seconds</span>
        </div>
      )}
      {showDots && (
        <div className="absolute inset-0" aria-hidden="true">
          {initialTarget.map(({ x, y }, index) => {
            const scattered = { left: `${x}%`, top: `${y}%` };
            const column = index % DOTS_PER_ROW;
            const row = Math.floor(index / DOTS_PER_ROW);
            const arranged = {
              left: `${50 + (column - (DOTS_PER_ROW - 1) / 2) * 7.5}%`,
              top: `${50 + (row - (rowCount - 1) / 2) * 10}%`,
            };

            return (
              <motion.span
                key={index}
                className="absolute aspect-square w-[2.8%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-white"
                initial={result && !reduceMotion ? scattered : false}
                animate={result ? arranged : scattered}
                transition={{ duration: reduceMotion ? 0 : 0.55, ease: "easeInOut" }}
              />
            );
          })}
        </div>
      )}
      {phase === "guess" && !result && (
        <form id={formId} noValidate onSubmit={submitGuess} className="relative grid w-full justify-items-center gap-3 text-center">
          <label htmlFor={`${formId}-count`} className="text-sm font-medium text-white/75">Your estimate</label>
          <input
            ref={inputRef}
            id={`${formId}-count`}
            type="text"
            inputMode="numeric"
            aria-required="true"
            aria-invalid={!!error}
            aria-describedby={error ? `${formId}-error` : undefined}
            onChange={() => setError("")}
            autoComplete="off"
            className="font-display h-16 w-36 rounded-xl aria-invalid:border-rose-400 aria-invalid:outline-rose-400 border border-white/25 bg-black/40 px-3 text-center text-3xl text-white tabular-nums focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
          />
          {error && (
            <p id={`${formId}-error`} role="alert" className="absolute top-full mt-3 max-w-64 px-2 text-xs font-medium leading-snug text-rose-300">
              {error}
            </p>
          )}
        </form>
      )}
    </div>
  );

  return (
    <Challenge
      {...props}
      title="Dot Count"
      prompt={phase === "guess" ? "How Many?" : "Count the Dots"}
      instruction={phase === "guess" ? "Enter your estimate before you lock it in." : "A scatter of dots will flash up for 1.5 seconds. Estimate how many you see."}
      result={result}
      action={(
        <button
          className={`${actionClass} aria-disabled:cursor-wait aria-disabled:opacity-50`}
          type={phase === "guess" ? "submit" : "button"}
          form={phase === "guess" ? formId : undefined}
          aria-disabled={phase === "memorize"}
          onClick={phase === "ready" ? () => setPhase("memorize") : undefined}
        >
          {phase === "ready" ? "Show dots" : phase === "memorize" ? "Showing dots" : "Lock in estimate"}
        </button>
      )}
    >
      {board}
    </Challenge>
  );
}
