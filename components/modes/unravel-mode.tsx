"use client";

import { playSound } from "@/lib/sound";
import { animate, useReducedMotion } from "framer-motion";
import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { actionClass, Challenge, type ChallengeProps } from "./challenge";
import type { RoundScoreRecord } from "@/lib/types";
import { getUnravelLength, scoreUnravel, straightenUnravel, type createUnravelTarget, type UnravelPoint } from "@/lib/unravel";

const WIDTH = 320;
const HEIGHT = 256;
const DIVIDER = 128;
const GUESS_TOP = 156;
const STRING_Y = 75;
const GUESS_Y = 202;
const MARGIN = 12;
const MAX_LENGTH = WIDTH - MARGIN * 2;

interface GuessLine {
  start: UnravelPoint;
  end: UnravelPoint;
}

function lineLength({ start, end }: GuessLine): number {
  return Math.hypot(end.x - start.x, end.y - start.y);
}

function pointerToPoint(event: PointerEvent<SVGSVGElement>): UnravelPoint {
  const rect = event.currentTarget.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * WIDTH / rect.width,
    y: (event.clientY - rect.top) * HEIGHT / rect.height,
  };
}

function keepInsideGuessArea(point: UnravelPoint): UnravelPoint {
  return {
    x: Math.max(MARGIN, Math.min(WIDTH - MARGIN, point.x)),
    y: Math.max(GUESS_TOP, Math.min(HEIGHT - MARGIN, point.y)),
  };
}

function guessEnd(start: UnravelPoint, point: UnravelPoint): UnravelPoint {
  const end = keepInsideGuessArea(point);
  const length = lineLength({ start, end });
  if (length <= MAX_LENGTH) return end;
  return {
    x: start.x + (end.x - start.x) * MAX_LENGTH / length,
    y: start.y + (end.y - start.y) * MAX_LENGTH / length,
  };
}

function positionGuess(guess: GuessLine, progress: number, comparisonX: number): GuessLine {
  if (progress === 0) return guess;

  const [left, right] = guess.start.x <= guess.end.x ? [guess.start, guess.end] : [guess.end, guess.start];
  const length = lineLength(guess);
  const angle = Math.atan2(right.y - left.y, right.x - left.x) * (1 - progress);
  const halfX = length / 2 * Math.cos(angle);
  const halfY = length / 2 * Math.sin(angle);
  const x = (left.x + right.x) / 2 * (1 - progress) + (comparisonX + length / 2) * progress;
  const y = (left.y + right.y) / 2 * (1 - progress) + GUESS_Y * progress;
  return {
    start: { x: x - halfX, y: y - halfY },
    end: { x: x + halfX, y: y + halfY },
  };
}

export default function UnravelMode({
  initialTarget,
  ...props
}: ChallengeProps<ReturnType<typeof createUnravelTarget>>) {
  const [guess, setGuess] = useState<GuessLine | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [result, setResult] = useState<RoundScoreRecord | null>(null);
  const [revealProgress, setRevealProgress] = useState(0);
  const drag = useRef<{ pointerId: number; start: UnravelPoint } | null>(null);
  const reduceMotion = useReducedMotion();
  const instructionsId = useId();
  const targetLength = useMemo(() => getUnravelLength(initialTarget.points), [initialTarget]);
  const guessLength = guess ? lineLength(guess) : 0;

  useEffect(() => {
    if (!result || reduceMotion) return;
    const animation = animate(0, 1, { duration: 0.85, ease: "easeInOut", onUpdate: setRevealProgress });
    return () => animation.stop();
  }, [reduceMotion, result]);

  function startGuess(event: PointerEvent<SVGSVGElement>) {
    if (result || drag.current || event.button !== 0) return;
    const point = pointerToPoint(event);
    if (point.y < GUESS_TOP) return;

    const start = keepInsideGuessArea(point);
    event.currentTarget.setPointerCapture(event.pointerId);
    playSound("swish");
    drag.current = { pointerId: event.pointerId, start };
    setIsDragging(true);
    setGuess({ start, end: start });
  }

  function moveGuess(event: PointerEvent<SVGSVGElement>) {
    const currentDrag = drag.current;
    if (currentDrag?.pointerId !== event.pointerId) return;
    const { start } = currentDrag;
    setGuess({ start, end: guessEnd(start, pointerToPoint(event)) });
  }

  function finishGuess(event: PointerEvent<SVGSVGElement>) {
    if (drag.current?.pointerId !== event.pointerId) return;
    if (event.type === "pointerup") moveGuess(event);
    drag.current = null;
    setIsDragging(false);
  }

  function resizeGuess(event: KeyboardEvent<SVGSVGElement>) {
    if (result || drag.current) return;
    const step = event.shiftKey ? 10 : 1;
    let length = guessLength;
    switch (event.key) {
      case "ArrowUp":
      case "ArrowRight":
        length += step;
        break;
      case "ArrowDown":
      case "ArrowLeft":
        length -= step;
        break;
      case "Home":
        length = 0;
        break;
      case "End":
        length = MAX_LENGTH;
        break;
      default:
        return;
    }

    event.preventDefault();
    length = Math.max(0, Math.min(MAX_LENGTH, length));
    setGuess({
      start: { x: (WIDTH - length) / 2, y: GUESS_Y },
      end: { x: (WIDTH + length) / 2, y: GUESS_Y },
    });
  }

  function lockGuess() {
    if (result || drag.current || guessLength < 2) return;
    setResult({
      score: scoreUnravel(targetLength, guessLength),
      guessDisplay: `${guessLength.toFixed(1)} units`,
      targetDisplay: `${targetLength.toFixed(1)} units`,
    });
  }

  const progress = result && reduceMotion ? 1 : revealProgress;
  const comparisonX = (WIDTH - Math.max(targetLength, guessLength)) / 2;
  const stringCenterX = WIDTH / 2 * (1 - progress) + (comparisonX + targetLength / 2) * progress;
  const stringPoints = useMemo(
    () => straightenUnravel(initialTarget.points, progress, { x: stringCenterX, y: STRING_Y })
      .map(({ x, y }) => `${x},${y}`).join(" "),
    [initialTarget, progress, stringCenterX],
  );
  const line = guess && positionGuess(guess, progress, comparisonX);

  return (
    <Challenge
      {...props}
      title="Unravel"
      prompt="Match the Length"
      instruction="Drag a straight line below the string. Match how long it would be pulled straight."
      result={result}
      action={
        <button type="button" className={actionClass} onClick={lockGuess} disabled={isDragging || guessLength < 2}>
          Lock It In
        </button>
      }
    >
      <div className="mx-auto w-full max-w-[20rem] sm:max-w-[22.5rem]">
        <p id={instructionsId} className="sr-only">
          Use the arrow keys to change the line length. Hold Shift for larger steps.
        </p>
        <svg
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          className="group block aspect-[5/4] w-full touch-none select-none rounded-[1.6rem] bg-white/[0.035] ring-1 ring-inset ring-white/12 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white/70"
          role={result ? "img" : "slider"}
          aria-label={result ? `String length ${result.targetDisplay}, your line ${result.guessDisplay}` : "Line length estimate"}
          aria-describedby={result ? undefined : instructionsId}
          aria-valuemin={result ? undefined : 0}
          aria-valuemax={result ? undefined : MAX_LENGTH}
          aria-valuenow={result ? undefined : Math.round(guessLength)}
          tabIndex={result ? undefined : 0}
          onPointerDown={startGuess}
          onPointerMove={moveGuess}
          onPointerUp={finishGuess}
          onPointerCancel={finishGuess}
          onLostPointerCapture={finishGuess}
          onKeyDown={resizeGuess}
        >
          <rect y={GUESS_TOP} width={WIDTH} height={HEIGHT - GUESS_TOP} fill="transparent" className={result ? "" : "cursor-crosshair"} />
          <g pointerEvents="none">
            <line x2={WIDTH} y1={DIVIDER} y2={DIVIDER} className="stroke-white/12" />
            <text x="16" y="23" className="fill-white/65 text-[10px] font-semibold tracking-[0.19em]">String</text>
            <text x="16" y="150" className="fill-white/65 text-[10px] font-semibold tracking-[0.19em]">Your line</text>
            <polyline
              points={stringPoints}
              fill="none"
              strokeWidth="4"
              strokeLinecap="round"
              strokeLinejoin="round"
              className={result ? "stroke-emerald-300" : "stroke-white"}
            />
            {line && guessLength > 0 ? (
              <line
                x1={line.start.x}
                y1={line.start.y}
                x2={line.end.x}
                y2={line.end.y}
                strokeWidth="4"
                strokeLinecap="round"
                className="stroke-white/80"
              />
            ) : (
              <>
                <text x={WIDTH / 2} y={GUESS_Y} textAnchor="middle" dominantBaseline="middle" className="fill-white/55 text-[13px] group-focus-visible:hidden">
                  Drag to draw a line
                </text>
                <text x={WIDTH / 2} y={GUESS_Y} textAnchor="middle" dominantBaseline="middle" className="hidden fill-white/65 text-[13px] group-focus-visible:block">
                  Use arrow keys to resize
                </text>
              </>
            )}
          </g>
        </svg>
      </div>
    </Challenge>
  );
}
