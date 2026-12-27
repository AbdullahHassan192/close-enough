"use client";

import { playSound } from "@/lib/sound";
import { useId, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { actionClass, Challenge, type ChallengeProps } from "./challenge";
import type { RoundScoreRecord } from "@/lib/types";
import { scoreCircle, type CirclePoint, type createCircleTarget } from "@/lib/circle";

const WIDTH = 320;
const HEIGHT = 216;
const MARGIN = 5;
const INITIAL_CURSOR = { x: WIDTH / 2, y: HEIGHT / 2 };

function keepInside(point: CirclePoint): CirclePoint {
  return {
    x: Math.max(MARGIN, Math.min(WIDTH - MARGIN, point.x)),
    y: Math.max(MARGIN, Math.min(HEIGHT - MARGIN, point.y)),
  };
}

function readPointer(event: PointerEvent<SVGSVGElement>): CirclePoint[] {
  const rect = event.currentTarget.getBoundingClientRect();
  const samples = event.nativeEvent.getCoalescedEvents?.() ?? [];
  return [...samples, event].map(({ clientX, clientY }) => keepInside({
    x: (clientX - rect.left) * WIDTH / rect.width,
    y: (clientY - rect.top) * HEIGHT / rect.height,
  }));
}

function extendStroke(stroke: CirclePoint[], samples: CirclePoint[]): CirclePoint[] {
  let previous = stroke[stroke.length - 1];
  const added: CirclePoint[] = [];
  for (const point of samples) {
    if (previous && Math.hypot(point.x - previous.x, point.y - previous.y) < 0.5) continue;
    added.push(point);
    previous = point;
  }
  return added.length ? [...stroke, ...added] : stroke;
}

export default function CircleMode({
  initialTarget,
  ...props
}: ChallengeProps<ReturnType<typeof createCircleTarget>>) {
  const [stroke, setStroke] = useState<CirclePoint[]>([]);
  const [isDrawing, setIsDrawing] = useState(false);
  const [cursor, setCursor] = useState(INITIAL_CURSOR);
  const [evaluation, setEvaluation] = useState<ReturnType<typeof scoreCircle> | null>(null);
  const [result, setResult] = useState<RoundScoreRecord | null>(null);
  const pointerId = useRef<number | null>(null);
  const keyboardDrawing = useRef(false);
  const instructionsId = useId();

  function startStroke(event: PointerEvent<SVGSVGElement>) {
    if (result || pointerId.current !== null || event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    playSound("tick");
    pointerId.current = event.pointerId;
    keyboardDrawing.current = false;
    setIsDrawing(true);
    setStroke(readPointer(event));
  }

  function moveStroke(event: PointerEvent<SVGSVGElement>) {
    if (pointerId.current !== event.pointerId) return;
    const samples = readPointer(event);
    setStroke((current) => extendStroke(current, samples));
  }

  function finishStroke(event: PointerEvent<SVGSVGElement>) {
    if (pointerId.current !== event.pointerId) return;
    if (event.type === "pointerup") moveStroke(event);
    pointerId.current = null;
    setIsDrawing(false);
  }

  function finishKeyboardStroke() {
    if (!keyboardDrawing.current) return;
    keyboardDrawing.current = false;
    setIsDrawing(false);
  }

  function drawWithKeyboard(event: KeyboardEvent<SVGSVGElement>) {
    if (result || pointerId.current !== null) return;
    if (event.key === " " || event.key === "Enter") {
      event.preventDefault();
      if (event.repeat) return;
      if (keyboardDrawing.current) {
        finishKeyboardStroke();
      } else {
        keyboardDrawing.current = true;
        setIsDrawing(true);
        setStroke([cursor]);
      }
      return;
    }

    const step = event.shiftKey ? 1 : 4;
    let { x, y } = cursor;
    switch (event.key) {
      case "ArrowLeft":
        x -= step;
        break;
      case "ArrowRight":
        x += step;
        break;
      case "ArrowUp":
        y -= step;
        break;
      case "ArrowDown":
        y += step;
        break;
      default:
        return;
    }
    event.preventDefault();
    const nextCursor = keepInside({ x, y });
    setCursor(nextCursor);
    if (keyboardDrawing.current) {
      setStroke((current) => extendStroke(current, [nextCursor]));
    }
  }

  function lockGuess() {
    if (result || pointerId.current !== null || keyboardDrawing.current || stroke.length < 2) return;
    const scored = scoreCircle(stroke, initialTarget);
    setEvaluation(scored);
    setResult({
      score: scored.score,
      guessDisplay: `${scored.score}% match`,
      targetDisplay: "Perfect circle",
    });
  }

  const circle = evaluation?.idealCircle;
  const validSize = circle && circle.radius >= initialTarget.minimumRadius;
  const status = validSize
    ? `${evaluation.roundness}% round · ${evaluation.completeness}% complete`
    : circle ? "Circle too small" : "No circle detected";

  return (
    <Challenge
      {...props}
      title="Perfect Circle"
      prompt="Draw a Circle"
      instruction="Draw one loop about 40 pixels across or larger. Finish where you started."
      result={result}
      action={
        <button type="button" className={actionClass} onClick={lockGuess} disabled={isDrawing || stroke.length < 2}>
          Lock It In
        </button>
      }
    >
      <div className="mx-auto w-full max-w-[20rem] sm:max-w-[22.5rem]">
        <p id={instructionsId} className="sr-only">
          Move the pencil with the arrow keys. Hold Shift for smaller steps. Press Space to start and finish the stroke.
        </p>
        <svg
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          className={`peer group block aspect-[320/216] w-full touch-none select-none rounded-[1.6rem] bg-white/[0.035] ring-1 ring-inset ring-white/12 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white/70 ${result ? "" : "cursor-crosshair"}`}
          role={result ? "img" : "application"}
          aria-label={result ? `Circle drawing comparison. ${status}` : "Circle drawing board"}
          aria-describedby={result ? undefined : instructionsId}
          tabIndex={result ? undefined : 0}
          onPointerDown={startStroke}
          onPointerMove={moveStroke}
          onPointerUp={finishStroke}
          onPointerCancel={finishStroke}
          onLostPointerCapture={finishStroke}
          onKeyDown={drawWithKeyboard}
          onBlur={finishKeyboardStroke}
        >
          <g pointerEvents="none">
            {stroke.length > 0 ? (
              <>
                <polyline
                  points={stroke.map(({ x, y }) => `${x},${y}`).join(" ")}
                  fill="none"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="stroke-white/85"
                />
                {!result && <circle cx={stroke[0].x} cy={stroke[0].y} r="3.5" className="fill-white" />}
              </>
            ) : (
              <text x={WIDTH / 2} y={HEIGHT / 2} textAnchor="middle" dominantBaseline="middle" className="fill-white/55 text-[13px] group-focus-visible:hidden">
                Draw anywhere
              </text>
            )}
            {circle && (
              <circle
                cx={circle.x}
                cy={circle.y}
                r={circle.radius}
                fill="none"
                strokeWidth="2"
                strokeDasharray="5 4"
                className="stroke-emerald-300"
              />
            )}
            {!result && (
              <g className="hidden group-focus-visible:block">
                <circle cx={cursor.x} cy={cursor.y} r="5.5" fill="none" strokeWidth="1.25" className="stroke-emerald-300" />
                <circle cx={cursor.x} cy={cursor.y} r="1.5" className="fill-emerald-300" />
              </g>
            )}
          </g>
        </svg>
        <div className="flex min-h-11 items-center justify-between gap-2 px-1 text-xs text-white/65 peer-focus-visible:[&_[data-keyboard-hint]]:block">
          {evaluation ? (
            <>
              <span>{status}</span>
              {circle && <span className="shrink-0 border-b border-dashed border-emerald-300 pb-0.5 text-emerald-300">Ideal circle</span>}
            </>
          ) : (
            <>
              <span data-keyboard-hint className="hidden" aria-hidden="true">
                {isDrawing ? "Space to finish" : "Arrows move · Space draws"}
              </span>
              <button
                type="button"
                onClick={() => setStroke([])}
                disabled={isDrawing || stroke.length === 0}
                className="ml-auto min-h-11 min-w-12 rounded-lg px-2 font-semibold text-white/75 enabled:hover:text-white focus-visible:outline-2 focus-visible:outline-white disabled:opacity-35"
              >
                Redo
              </button>
            </>
          )}
        </div>
      </div>
    </Challenge>
  );
}
