"use client";

import { playSound } from "@/lib/sound";
import { useCallback, useEffect, useRef, useState } from "react";
import { actionClass, Challenge, type ChallengeProps } from "@/components/modes/challenge";
import {
  createTunnelTarget,
  scoreTunnelGuess,
  TUNNEL_END_X,
  TUNNEL_START_X,
  tunnelPositionAt,
  tunnelTimeAt,
} from "@/lib/tunnel";
import type { RoundScoreRecord } from "@/lib/types";

const TRACK_Y = 132;

interface TunnelRun {
  startedAt: number;
  pausedAt: number | null;
}

export default function TunnelMode({
  initialTarget,
  ...props
}: ChallengeProps<ReturnType<typeof createTunnelTarget>>) {
  const [hasStarted, setHasStarted] = useState(false);
  const [result, setResult] = useState<RoundScoreRecord | null>(null);
  const ball = useRef<SVGCircleElement>(null);
  const run = useRef<TunnelRun | null>(null);
  const { finishX } = initialTarget;

  const stop = useCallback((x: number) => {
    if (!run.current) return;

    run.current = null;
    ball.current?.setAttribute("cx", String(x));
    setResult({
      score: scoreTunnelGuess(initialTarget, x),
      guessDisplay: x === TUNNEL_END_X ? "Timed out" : `${tunnelTimeAt(initialTarget, x).toFixed(2)}s`,
      targetDisplay: `${tunnelTimeAt(initialTarget, finishX).toFixed(2)}s`,
    });
  }, [finishX, initialTarget]);

  useEffect(() => {
    if (!hasStarted || result) return;

    let frame: number;

    const tick = (now: number) => {
      const activeRun = run.current;
      if (!activeRun || activeRun.pausedAt !== null) return;

      const x = tunnelPositionAt(initialTarget, (now - activeRun.startedAt) / 1_000);
      if (x === TUNNEL_END_X) {
        stop(x);
        return;
      }

      ball.current?.setAttribute("cx", String(x));
      frame = requestAnimationFrame(tick);
    };

    const updateVisibility = () => {
      const activeRun = run.current;
      if (!activeRun) return;

      if (document.hidden) {
        activeRun.pausedAt ??= performance.now();
        cancelAnimationFrame(frame);
      } else if (activeRun.pausedAt !== null) {
        activeRun.startedAt += performance.now() - activeRun.pausedAt;
        activeRun.pausedAt = null;
        frame = requestAnimationFrame(tick);
      }
    };

    document.addEventListener("visibilitychange", updateVisibility);
    if (document.hidden) {
      updateVisibility();
    } else {
      frame = requestAnimationFrame(tick);
    }

    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("visibilitychange", updateVisibility);
    };
  }, [hasStarted, initialTarget, result, stop]);

  const act = (eventTime: number) => {
    const now = performance.now();
    if (!hasStarted) {
      playSound("swish");
      run.current = { startedAt: now, pausedAt: null };
      setHasStarted(true);
      return;
    }

    const activeRun = run.current;
    if (!activeRun || activeRun.pausedAt !== null) return;

    const elapsed = (Math.min(eventTime, now) - activeRun.startedAt) / 1_000;
    stop(tunnelPositionAt(initialTarget, elapsed));
  };

  return (
    <Challenge
      {...props}
      title="Tunnel Vision"
      prompt="Find the Finish"
      instruction="Start the ball, then watch its speed. Mark the finish when you think the ball reaches the line behind the wall."
      result={result}
      action={
        <button
          type="button"
          className={actionClass}
          data-silent={!hasStarted || undefined}
          onClick={(event) => act(event.timeStamp)}
          onKeyDown={(event) => {
            if (event.repeat && (event.key === "Enter" || event.key === " ")) event.preventDefault();
          }}
        >
          {hasStarted ? "Mark Finish" : "Start Run"}
        </button>
      }
    >
      <div className="mx-auto flex h-60 w-full max-w-[18.75rem] select-none overflow-hidden rounded-[1.8rem] border border-white/10 bg-white/[0.02] sm:h-[18.75rem] sm:max-w-[22.5rem]">
        <svg
          viewBox="0 0 336 256"
          role="img"
          aria-label={result
            ? "The lifted wall reveals where the ball stopped relative to the finish line."
            : "A straight track with an opaque wall covering the finish line."}
          className="h-full w-full"
        >
          <path d="M 19 112 H 321 M 19 152 H 321" stroke="white" strokeOpacity=".12" />
          <path d={`M 19 ${TRACK_Y} H 321`} stroke="white" strokeOpacity=".27" strokeDasharray="3 6" />
          <path d={`M ${finishX} 66 V 197`} stroke="#fcd34d" strokeWidth="2" strokeDasharray="4 5" />
          <circle ref={ball} cx={TUNNEL_START_X} cy={TRACK_Y} r="9" fill="#f4f4f5" />
          <g
            className="motion-safe:transition-transform motion-safe:duration-[420ms] motion-safe:ease-out"
            style={{ transform: `translateY(${result ? -172 : 0}px)` }}
          >
            <rect x="132" y="91" width="191" height="82" rx="10" fill="#222225" stroke="#414147" />
            <path d="M 147 96 V 168 M 157 96 V 168" stroke="#414147" strokeWidth="2" />
            <path d="M 169 102 H 307 M 169 162 H 307" stroke="white" strokeOpacity=".1" />
            <path d="M 310 96 V 168" stroke="#414147" strokeWidth="2" />
          </g>
          <text
            x={finishX}
            y="53"
            fill="#fde68a"
            textAnchor="middle"
            className="font-display text-[12px] uppercase tracking-[0.18em]"
          >
            Finish
          </text>
          <path d={`M ${finishX - 4} 62 L ${finishX} 68 L ${finishX + 4} 62`} fill="none" stroke="#fcd34d" />
        </svg>
      </div>
    </Challenge>
  );
}
