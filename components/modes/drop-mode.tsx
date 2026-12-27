"use client";

import { playSound } from "@/lib/sound";
import { useEffect, useRef, useState } from "react";
import { actionClass, Challenge, type ChallengeProps } from "@/components/modes/challenge";
import {
  createDropTarget,
  DROP_FLIGHT_SECONDS,
  DROP_LAUNCH_Y,
  DROP_SWING_CENTER_X,
  dropFlightAt,
  dropSwingAt,
  scoreDropGuess,
} from "@/lib/drop";
import type { RoundScoreRecord } from "@/lib/types";

interface DropRelease {
  swing: ReturnType<typeof dropSwingAt>;
  time: number;
}

export default function DropMode({
  initialTarget,
  ...props
}: ChallengeProps<ReturnType<typeof createDropTarget>>) {
  const [isFalling, setIsFalling] = useState(false);
  const [landingX, setLandingX] = useState<number | null>(null);
  const [result, setResult] = useState<RoundScoreRecord | null>(null);
  const ball = useRef<SVGCircleElement>(null);
  const startedAt = useRef<number | null>(null);
  const release = useRef<DropRelease | null>(null);
  const { amplitude, bucketX } = initialTarget;
  const swingLeft = DROP_SWING_CENTER_X - amplitude;
  const swingRight = DROP_SWING_CENTER_X + amplitude;

  useEffect(() => {
    if (result) return;

    let frame: number;

    const tick = (now: number) => {
      startedAt.current ??= now;
      const activeRelease = release.current;
      if (activeRelease) {
        const elapsed = (now - activeRelease.time) / 1_000;
        const { x, y } = dropFlightAt(activeRelease.swing, elapsed);
        ball.current?.setAttribute("cx", String(x));
        ball.current?.setAttribute("cy", String(y));

        if (elapsed >= DROP_FLIGHT_SECONDS) {
          const distance = Math.round(Math.abs(x - bucketX));
          const side = x < bucketX ? "left" : "right";
          setLandingX(x);
          setResult({
            score: scoreDropGuess(initialTarget, x),
            guessDisplay: distance === 0 ? "Center" : `${distance} ${distance === 1 ? "unit" : "units"} ${side}`,
            targetDisplay: "Center",
          });
          return;
        }
      } else {
        const { x } = dropSwingAt(initialTarget, (now - startedAt.current) / 1_000);
        ball.current?.setAttribute("cx", String(x));
      }

      frame = requestAnimationFrame(tick);
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [bucketX, initialTarget, result]);

  const drop = (eventTime: number) => {
    if (release.current) return;

    const time = Math.min(eventTime, performance.now());
    const elapsed = Math.max(0, (time - (startedAt.current ?? time)) / 1_000);
    release.current = { swing: dropSwingAt(initialTarget, elapsed), time };
    playSound("pop", 0.85);
    setIsFalling(true);
  };

  return (
    <Challenge
      {...props}
      title="Drop Zone"
      prompt="Hit the Center"
      instruction="Release the ball so it lands in the center of the bucket. It keeps moving sideways as it falls."
      result={result}
      action={
        <button
          type="button"
          className={`${actionClass} aria-disabled:cursor-not-allowed aria-disabled:opacity-40`}
          data-silent
          aria-disabled={isFalling}
          onClick={(event) => drop(event.timeStamp)}
        >
          {isFalling ? "Dropping…" : "Release Ball"}
        </button>
      }
    >
      <div className="mx-auto flex h-60 w-full max-w-[18.75rem] select-none overflow-hidden rounded-[1.8rem] border border-white/10 bg-white/[0.02] sm:h-[18.75rem] sm:max-w-[22.5rem]">
        <svg
          viewBox="0 0 336 256"
          role="img"
          aria-label={result
            ? "The ball's landing position relative to the center of the bucket."
            : "A ball swings left and right above a bucket with a marked center."}
          className="h-full w-full"
        >
          <path d={`M ${swingLeft} ${DROP_LAUNCH_Y} H ${swingRight}`} stroke="white" strokeOpacity=".2" strokeDasharray="3 5" />
          <circle cx={swingLeft} cy={DROP_LAUNCH_Y} r="3" fill="#71717a" />
          <circle cx={swingRight} cy={DROP_LAUNCH_Y} r="3" fill="#71717a" />
          <path
            d={`M 25 213 H ${bucketX - 45} M ${bucketX + 45} 213 H 311`}
            stroke="white"
            strokeOpacity=".2"
          />
          <ellipse cx={bucketX} cy="207" rx="42" ry="9" fill="#162329" stroke="#58818e" />
          <path d={`M ${bucketX} 151 V 207`} stroke="#a5f3fc" strokeDasharray="4 5" />
          {landingX !== null ? (
            <path
              d={`M ${landingX} 190 V 168 H ${bucketX}`}
              fill="none"
              stroke="#a5f3fc"
              strokeOpacity=".65"
              strokeDasharray="3 3"
            />
          ) : null}
          <circle
            ref={ball}
            cx={dropSwingAt(initialTarget, 0).x}
            cy={DROP_LAUNCH_Y}
            r="9"
            fill="#f4f4f5"
          />
          <path
            d={`M ${bucketX - 42} 207
              Q ${bucketX - 40} 216 ${bucketX} 216
              Q ${bucketX + 40} 216 ${bucketX + 42} 207
              L ${bucketX + 32} 232
              Q ${bucketX + 29} 239 ${bucketX} 239
              Q ${bucketX - 29} 239 ${bucketX - 32} 232 Z`}
            fill="#223239"
            stroke="#58818e"
          />
          <path d={`M ${bucketX} 216 V 230`} stroke="#a5f3fc" strokeWidth="2" strokeLinecap="round" />
        </svg>
      </div>
    </Challenge>
  );
}
