"use client";

import { playSound } from "@/lib/sound";
import { useEffect, useRef, useState } from "react";
import { Challenge, actionClass, type ChallengeProps } from "@/components/modes/challenge";
import { colorToHex, type ColorTarget, type createColorTarget, scoreFromColorDifference } from "@/lib/color";
import type { RoundScoreRecord } from "@/lib/types";

const MEMORY_MS = 3000;
const INITIAL_GUESS: ColorTarget = { hue: 0, saturation: 60, lightness: 50 };
const HUE_GRADIENT = "linear-gradient(to right, #f00, #ff0, #0f0, #0ff, #00f, #f0f, #f00)";

export default function ColorMode({
  initialTarget,
  ...props
}: ChallengeProps<ReturnType<typeof createColorTarget>>) {
  const [phase, setPhase] = useState<"ready" | "memorize" | "guess">("ready");
  const [guess, setGuess] = useState(INITIAL_GUESS);
  const [result, setResult] = useState<RoundScoreRecord | null>(null);
  const hueRef = useRef<HTMLInputElement>(null);
  const guessHex = colorToHex(guess);

  useEffect(() => {
    if (phase === "memorize") {
      const timer = window.setTimeout(() => {
        playSound("swish");
        setPhase("guess");
      }, MEMORY_MS);
      return () => window.clearTimeout(timer);
    }

    if (phase === "guess") hueRef.current?.focus();
  }, [phase]);

  function handleAction() {
    if (phase === "ready") setPhase("memorize");

    if (phase === "guess" && !result) {
      setResult({
        score: scoreFromColorDifference(initialTarget, guess),
        guessDisplay: guessHex,
        targetDisplay: colorToHex(initialTarget),
      });
    }
  }

  const channels = [
    { key: "hue", label: "Hue", max: 359, gradient: HUE_GRADIENT },
    {
      key: "saturation",
      label: "Saturation",
      max: 100,
      gradient: `linear-gradient(to right, ${colorToHex({ ...guess, saturation: 0 })}, ${colorToHex({ ...guess, saturation: 100 })})`,
    },
    {
      key: "lightness",
      label: "Lightness",
      max: 100,
      gradient: `linear-gradient(to right, #000, ${colorToHex({ ...guess, lightness: 50 })}, #fff)`,
    },
  ] as const;

  const board = (
    <div className="mx-auto flex aspect-[5/4] w-full max-w-[19rem] flex-col overflow-hidden rounded-[1.6rem] bg-white/[0.045] sm:max-w-[22.5rem]">
      {phase === "ready" && (
        <div className="m-auto grid place-items-center gap-4">
          <div aria-hidden="true" className="flex -space-x-5">
            {["#fb7185", "#facc15", "#2dd4bf", "#818cf8"].map((color) => (
              <span key={color} className="size-14 rounded-full mix-blend-screen" style={{ background: color }} />
            ))}
          </div>
          <span className="text-sm font-medium text-white/65">3 seconds</span>
        </div>
      )}
      {phase === "memorize" && (
        <div className="grow" style={{ backgroundColor: colorToHex(initialTarget) }} aria-hidden="true" />
      )}
      {phase === "guess" && !result && (
        <div className="flex min-h-0 grow flex-col gap-1 p-3 sm:gap-2 sm:p-4">
          <div className="min-h-0 grow rounded-xl" aria-hidden="true" style={{ backgroundColor: guessHex }} />
          <div role="group" aria-label="Color picker">
            {channels.map(({ key, label, max, gradient }) => (
              <label key={key} className="grid grid-cols-[5.25rem_1fr] items-center gap-1 text-sm font-medium text-white/75">
                {label}
                <span className="relative flex h-11 min-w-0 items-center">
                  <span
                    className="pointer-events-none absolute inset-x-2.5 h-2.5 rounded-full ring-1 ring-white/20"
                    style={{ backgroundImage: gradient }}
                  />
                  <input
                    ref={key === "hue" ? hueRef : undefined}
                    type="range"
                    min={0}
                    max={max}
                    value={guess[key]}
                    aria-valuetext={`${guess[key]}${key === "hue" ? " degrees" : " percent"}`}
                    onChange={(event) => {
                      const value = event.currentTarget.valueAsNumber;
                      setGuess((previous) => ({ ...previous, [key]: value }));
                    }}
                    className="relative h-full w-full cursor-pointer appearance-none rounded-lg bg-transparent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white [&::-moz-range-thumb]:h-5 [&::-moz-range-thumb]:w-5 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-black [&::-moz-range-thumb]:bg-white [&::-webkit-slider-thumb]:h-5 [&::-webkit-slider-thumb]:w-5 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-black [&::-webkit-slider-thumb]:bg-white"
                  />
                </span>
              </label>
            ))}
          </div>
        </div>
      )}
      {result && (
        <div className="grid grow grid-cols-2 divide-x divide-black/15">
          {[
            { label: "Target", hex: result.targetDisplay },
            { label: "Your color", hex: result.guessDisplay },
          ].map(({ label, hex }) => (
            <div key={label} className="flex items-end justify-center p-3" style={{ backgroundColor: hex }}>
              <span className="rounded-full bg-black/85 px-3 py-1.5 text-center text-xs font-semibold text-white">
                {label}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );

  return (
    <Challenge
      {...props}
      title="Color Match"
      prompt={phase === "guess" ? "Mix the Color" : "Remember the Color"}
      instruction={phase === "guess" ? "Adjust the sliders to recreate the color you saw." : "Study the swatch for three seconds, then recreate it from memory."}
      result={result}
      action={(
        <button
          className={`${actionClass} aria-disabled:cursor-wait aria-disabled:opacity-50`}
          type="button"
          aria-disabled={phase === "memorize"}
          onClick={handleAction}
        >
          {phase === "ready" ? "Show color" : phase === "memorize" ? "Showing color" : "Lock in color"}
        </button>
      )}
    >
      {board}
    </Challenge>
  );
}
