"use client";

import { playSound } from "@/lib/sound";
import { motion, useReducedMotion } from "framer-motion";
import { useId, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { Challenge, actionClass, type ChallengeProps } from "@/components/modes/challenge";
import {
  mirrorAxisDirection,
  mirrorGuessDistance,
  reflectMirrorPoint,
  scoreFromMirrorDistance,
  type MirrorPoint,
  type MirrorTarget,
} from "@/lib/mirror";
import type { RoundScoreRecord } from "@/lib/types";

const width = 360;
const height = 288;
const arrowOffsets: Record<string, MirrorPoint> = {
  ArrowLeft: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 },
  ArrowUp: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 },
};

function keepOnBoard(point: MirrorPoint): MirrorPoint {
  return {
    x: Math.max(10, Math.min(width - 10, point.x)),
    y: Math.max(10, Math.min(height - 10, point.y)),
  };
}

function describePoint({ x, y }: MirrorPoint): string {
  return `(${Number(x.toFixed(1))}, ${Number(y.toFixed(1))})`;
}

export default function MirrorMode({ initialTarget, ...props }: ChallengeProps<MirrorTarget>) {
  const [guess, setGuess] = useState<MirrorPoint>({ x: width / 2, y: height / 2 });
  const [result, setResult] = useState<RoundScoreRecord | null>(null);
  const drag = useRef<{ pointerId: number; original: MirrorPoint } | null>(null);
  const id = useId();
  const reduceMotion = useReducedMotion();
  const { point, axis } = initialTarget;
  const reflection = reflectMirrorPoint(point, axis);
  const direction = mirrorAxisDirection(axis.angle);
  const distance = mirrorGuessDistance(guess, reflection);
  const hinge = { x: (point.x + reflection.x) / 2, y: (point.y + reflection.y) / 2 };
  const hingeEnds = `${hinge.x - direction.x * 32},${hinge.y - direction.y * 32} ` +
    `${hinge.x + direction.x * 32},${hinge.y + direction.y * 32}`;
  const fold = { duration: reduceMotion ? 0 : 0.68, ease: "easeInOut" } as const;

  const lockGuess = () => {
    if (result || drag.current) return;

    setResult({
      score: scoreFromMirrorDistance(distance),
      guessDisplay: describePoint(guess),
      targetDisplay: describePoint(reflection),
    });
  };

  const placeFromPointer = (event: PointerEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    setGuess(keepOnBoard({
      x: ((event.clientX - rect.left) / rect.width) * width,
      y: ((event.clientY - rect.top) / rect.height) * height,
    }));
  };

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (result || drag.current || !event.isPrimary || event.button !== 0) return;

    event.currentTarget.focus({ preventScroll: true });
    event.currentTarget.setPointerCapture(event.pointerId);
    playSound("pop", 1.25);
    drag.current = { pointerId: event.pointerId, original: guess };
    placeFromPointer(event);
  };

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (drag.current?.pointerId === event.pointerId) placeFromPointer(event);
  };

  const onPointerUp = (event: PointerEvent<HTMLDivElement>) => {
    if (drag.current?.pointerId !== event.pointerId) return;

    placeFromPointer(event);
    drag.current = null;
  };

  const cancelDrag = (event: PointerEvent<HTMLDivElement>) => {
    const activeDrag = drag.current;
    if (activeDrag?.pointerId !== event.pointerId) return;

    setGuess(activeDrag.original);
    drag.current = null;
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (result || drag.current || event.altKey || event.ctrlKey || event.metaKey) return;

    const offset = arrowOffsets[event.key];
    if (!offset) return;

    event.preventDefault();
    const step = event.shiftKey ? 0.5 : 3;
    setGuess((current) => keepOnBoard({
      x: current.x + offset.x * step,
      y: current.y + offset.y * step,
    }));
  };

  const board = (
    <div className="mx-auto w-full max-w-[18.75rem] sm:max-w-[22.5rem]">
      <div
        role={result ? "img" : "application"}
        aria-label={result ? `Your guess ${result.guessDisplay}. True reflection ${result.targetDisplay}.` : "Mirror Match board"}
        aria-describedby={result ? undefined : `${id}-controls ${id}-geometry ${id}-status`}
        tabIndex={result ? -1 : 0}
        className={`relative aspect-[5/4] select-none overflow-hidden rounded-[1.8rem] bg-white/[0.03] ring-1 ring-white/12 outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 ${result ? "" : "touch-none cursor-crosshair"}`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={cancelDrag}
        onLostPointerCapture={cancelDrag}
        onKeyDown={onKeyDown}
      >
        <svg viewBox={`0 0 ${width} ${height}`} className="block h-full w-full" aria-hidden="true">
          <line
            x1={axis.origin.x - direction.x * width}
            y1={axis.origin.y - direction.y * width}
            x2={axis.origin.x + direction.x * width}
            y2={axis.origin.y + direction.y * width}
            stroke="#c4b5fd"
            strokeWidth="2"
            strokeDasharray="6 5"
          />
          {result ? (
            <>
              <line
                x1={point.x} y1={point.y} x2={reflection.x} y2={reflection.y}
                stroke="#67e8f9" strokeOpacity="0.5" strokeWidth="1" strokeDasharray="4 4"
              />
              <motion.polygon
                points={`${hingeEnds} ${reflection.x},${reflection.y}`}
                initial={reduceMotion ? false : { points: `${hingeEnds} ${point.x},${point.y}` }}
                animate={{ points: `${hingeEnds} ${reflection.x},${reflection.y}` }}
                transition={fold}
                fill="#67e8f9"
                fillOpacity="0.15"
                stroke="#67e8f9"
                strokeOpacity="0.55"
                strokeLinejoin="round"
              />
              <motion.line
                x1={guess.x} y1={guess.y} x2={reflection.x} y2={reflection.y}
                stroke="white" strokeWidth="1.5"
                initial={{ opacity: 0 }}
                animate={{ opacity: 0.55 }}
                transition={{ delay: fold.duration, duration: reduceMotion ? 0 : 0.18 }}
              />
              <motion.circle
                cx={reflection.x}
                cy={reflection.y}
                r="6"
                fill="#67e8f9"
                initial={reduceMotion ? false : { cx: point.x, cy: point.y }}
                animate={{ cx: reflection.x, cy: reflection.y }}
                transition={fold}
              />
            </>
          ) : null}
          <circle cx={point.x} cy={point.y} r="11" fill="#67e8f9" fillOpacity="0.16" />
          <circle cx={point.x} cy={point.y} r="5" fill="#67e8f9" />
          <circle cx={guess.x} cy={guess.y} r="10" fill="none" stroke="white" strokeWidth="1.5" />
          <path
            d={`M ${guess.x - 5} ${guess.y} h 10 M ${guess.x} ${guess.y - 5} v 10`}
            stroke="white"
            strokeWidth="1.5"
          />
        </svg>
      </div>
      <span id={`${id}-controls`} className="sr-only">
        Use arrow keys to move your marker. Hold Shift for smaller steps.
        X increases rightward and Y increases downward.
      </span>
      <span id={`${id}-geometry`} className="sr-only">
        The dot is at {describePoint(point)}. The mirror line runs through {describePoint(axis.origin)}
        {" "}at {axis.angle} degrees clockwise from horizontal.
      </span>
      <span id={`${id}-status`} className="sr-only" aria-live="polite">
        {result ? `True reflection ${result.targetDisplay}. Your guess was ${distance.toFixed(1)} units away.` : `Marker ${describePoint(guess)}.`}
      </span>
    </div>
  );

  return (
    <Challenge
      {...props}
      title="Mirror Match"
      prompt="Place the Reflection"
      instruction={<>Tap or drag to reflect the blue dot across the dashed line.<span className="hidden lg:inline"> Use the arrow keys to move and hold Shift for finer steps.</span></>}
      result={result}
      action={<button type="button" className={actionClass} onClick={lockGuess}>Lock It In</button>}
    >
      {board}
    </Challenge>
  );
}
