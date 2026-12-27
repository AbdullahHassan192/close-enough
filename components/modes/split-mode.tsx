"use client";

import { playSound } from "@/lib/sound";
import { motion, useReducedMotion } from "framer-motion";
import { useId, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { Challenge, actionClass, type ChallengeProps } from "@/components/modes/challenge";
import {
  scoreFromSplitAreas,
  splitPolygon,
  type SplitCut,
  type SplitPoint,
  type SplitTarget,
} from "@/lib/split";
import type { RoundScoreRecord } from "@/lib/types";

const width = 360;
const height = 288;
const lineReach = Math.hypot(width, height);
const initialCut = { start: { x: 54, y: 104 }, end: { x: 306, y: 104 } };
const arrowOffsets: Record<string, SplitPoint> = {
  ArrowLeft: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 },
  ArrowUp: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 },
};

type CutDrag = {
  pointerId: number;
  original: SplitCut;
  control: "start" | "end" | "draw";
  anchor: SplitPoint;
};

function keepOnBoard(point: SplitPoint): SplitPoint {
  return {
    x: Math.max(12, Math.min(width - 12, point.x)),
    y: Math.max(12, Math.min(height - 12, point.y)),
  };
}

function pointerPosition(event: PointerEvent<HTMLDivElement>): SplitPoint {
  const rect = event.currentTarget.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * width,
    y: ((event.clientY - rect.top) / rect.height) * height,
  };
}

function svgPoints(points: readonly SplitPoint[]): string {
  return points.map(({ x, y }) => `${x},${y}`).join(" ");
}

function describePoint({ x, y }: SplitPoint): string {
  return `(${Number(x.toFixed(1))}, ${Number(y.toFixed(1))})`;
}

export default function SplitMode({ initialTarget, ...props }: ChallengeProps<SplitTarget>) {
  const [cut, setCut] = useState<SplitCut>(initialCut);
  const [result, setResult] = useState<RoundScoreRecord | null>(null);
  const drag = useRef<CutDrag | null>(null);
  const id = useId();
  const reduceMotion = useReducedMotion();
  const { points } = initialTarget;
  const { start, end } = cut;
  const deltaX = end.x - start.x;
  const deltaY = end.y - start.y;
  const length = Math.hypot(deltaX, deltaY);
  const direction = { x: deltaX / length, y: deltaY / length };
  const midpoint = { x: (start.x + end.x) / 2, y: (start.y + end.y) / 2 };
  const pieces = splitPolygon(points, cut);
  const hasTwoPieces = pieces.positiveArea > 1e-6 && pieces.negativeArea > 1e-6;
  const total = pieces.positiveArea + pieces.negativeArea;
  const positiveTenths = total > 0 ? Math.round((pieces.positiveArea / total) * 1000) : 0;
  const positiveLabel = `${(positiveTenths / 10).toFixed(1)}%`;
  const negativeLabel = `${((1000 - positiveTenths) / 10).toFixed(1)}%`;

  const lockGuess = () => {
    if (!hasTwoPieces || result || drag.current) return;

    setResult({
      score: scoreFromSplitAreas(pieces.positiveArea, pieces.negativeArea),
      guessDisplay: `${positiveLabel} / ${negativeLabel}`,
      targetDisplay: "50% / 50%",
    });
  };

  const updateCut = (event: PointerEvent<HTMLDivElement>, activeDrag: CutDrag) => {
    const point = pointerPosition(event);
    const { anchor, control, original } = activeDrag;
    const next = control === "draw"
      ? { start: anchor, end: keepOnBoard(point) }
      : { ...original, [control]: keepOnBoard({ x: point.x + anchor.x, y: point.y + anchor.y }) };

    if (Math.hypot(next.end.x - next.start.x, next.end.y - next.start.y) >= 8) {
      setCut(next);
    }
  };

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (result || drag.current || !event.isPrimary || event.button !== 0) return;

    const point = pointerPosition(event);
    const startDistance = Math.hypot(point.x - start.x, point.y - start.y);
    const endDistance = Math.hypot(point.x - end.x, point.y - end.y);
    const nearest = startDistance <= endDistance ? "start" : "end";
    const control = Math.min(startDistance, endDistance) <= 28 ? nearest : "draw";
    const anchor = control === "draw"
      ? keepOnBoard(point)
      : { x: cut[control].x - point.x, y: cut[control].y - point.y };

    event.currentTarget.focus({ preventScroll: true });
    event.currentTarget.setPointerCapture(event.pointerId);
    playSound("swish", 1.3);
    drag.current = { pointerId: event.pointerId, original: cut, control, anchor };
  };

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const activeDrag = drag.current;
    if (activeDrag?.pointerId === event.pointerId) updateCut(event, activeDrag);
  };

  const onPointerUp = (event: PointerEvent<HTMLDivElement>) => {
    const activeDrag = drag.current;
    if (activeDrag?.pointerId !== event.pointerId) return;

    updateCut(event, activeDrag);
    drag.current = null;
  };

  const cancelDrag = (event: PointerEvent<HTMLDivElement>) => {
    const activeDrag = drag.current;
    if (activeDrag?.pointerId !== event.pointerId) return;

    setCut(activeDrag.original);
    drag.current = null;
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (result || drag.current || event.altKey || event.ctrlKey || event.metaKey) return;

    const offset = arrowOffsets[event.key];
    if (offset) {
      event.preventDefault();
      const step = event.shiftKey ? 0.5 : 3;
      const next = keepOnBoard({ x: midpoint.x + offset.x * step, y: midpoint.y + offset.y * step });
      const dx = next.x - midpoint.x;
      const dy = next.y - midpoint.y;
      setCut({
        start: { x: start.x + dx, y: start.y + dy },
        end: { x: end.x + dx, y: end.y + dy },
      });
      return;
    }

    const key = event.key.toLowerCase();
    if (key === "q" || key === "e") {
      event.preventDefault();
      const degrees = (event.shiftKey ? 0.5 : 3) * (key === "q" ? -1 : 1);
      const angle = Math.atan2(deltaY, deltaX) + (degrees * Math.PI) / 180;
      const dx = Math.cos(angle) * length / 2;
      const dy = Math.sin(angle) * length / 2;
      setCut({
        start: { x: midpoint.x - dx, y: midpoint.y - dy },
        end: { x: midpoint.x + dx, y: midpoint.y + dy },
      });
    }
  };

  const cutLine = {
    x1: midpoint.x - direction.x * lineReach,
    y1: midpoint.y - direction.y * lineReach,
    x2: midpoint.x + direction.x * lineReach,
    y2: midpoint.y + direction.y * lineReach,
  };
  const angle = (Math.atan2(deltaY, deltaX) * 180 / Math.PI + 360) % 360;
  const outline = svgPoints(points);
  const board = (
    <div className="mx-auto w-full max-w-[18.75rem] sm:max-w-[22.5rem]">
      <div
        role={result ? "img" : "application"}
        aria-label={result ? `Area split ${result.guessDisplay}` : "Split Decision board"}
        aria-describedby={result ? undefined : `${id}-controls ${id}-shape ${id}-status`}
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
          {result ? (
            <>
              <motion.g
                initial={reduceMotion ? false : { x: 0, y: 0 }}
                animate={{ x: -direction.y * 16, y: direction.x * 16 }}
                transition={{ duration: reduceMotion ? 0 : 0.48, ease: "easeOut" }}
              >
                <polygon points={svgPoints(pieces.positive)} fill="#67e8f9" fillOpacity="0.25" stroke="#67e8f9" strokeWidth="2" strokeLinejoin="round" />
              </motion.g>
              <motion.g
                initial={reduceMotion ? false : { x: 0, y: 0 }}
                animate={{ x: direction.y * 16, y: -direction.x * 16 }}
                transition={{ duration: reduceMotion ? 0 : 0.48, ease: "easeOut" }}
              >
                <polygon points={svgPoints(pieces.negative)} fill="#c4b5fd" fillOpacity="0.25" stroke="#c4b5fd" strokeWidth="2" strokeLinejoin="round" />
              </motion.g>
            </>
          ) : (
            <>
              <defs>
                <clipPath id={`${id}-outline`}><polygon points={outline} /></clipPath>
              </defs>
              <polygon points={outline} fill="white" fillOpacity="0.09" stroke="white" strokeOpacity="0.5" strokeWidth="2" strokeLinejoin="round" />
              <line {...cutLine} stroke="#67e8f9" strokeOpacity="0.65" strokeWidth="1.5" strokeDasharray="5 5" />
              <line {...cutLine} stroke="#67e8f9" strokeWidth="2.5" clipPath={`url(#${id}-outline)`} />
              {[start, end].map((point, index) => (
                <circle key={index} cx={point.x} cy={point.y} r="6" fill="#111111" stroke="#67e8f9" strokeWidth="2" className="cursor-grab" />
              ))}
            </>
          )}
        </svg>
        {result ? (
          <p className="pointer-events-none absolute inset-x-0 bottom-2 text-center text-sm font-semibold tabular-nums" aria-hidden="true">
            <span className="text-cyan-300">{positiveLabel}</span>
            <span className="mx-2 text-white/50">/</span>
            <span className="text-violet-300">{negativeLabel}</span>
          </p>
        ) : !hasTwoPieces ? (
          <p className="pointer-events-none absolute inset-x-0 bottom-2 text-center text-xs text-white/75" aria-hidden="true">
            Move the cut through the shape
          </p>
        ) : null}
      </div>
      <span id={`${id}-controls`} className="sr-only">
        Use arrow keys to move the cut and Q and E to rotate it. Hold Shift for smaller steps.
        X increases rightward and Y increases downward.
      </span>
      <span id={`${id}-shape`} className="sr-only">
        Polygon vertices {points.map(describePoint).join(", ")}.
      </span>
      <span id={`${id}-status`} className="sr-only" aria-live="polite">
        {result ? `Area split ${result.guessDisplay}.` : (
          `Cut midpoint ${describePoint(midpoint)}, angle ${Number(angle.toFixed(1))} degrees clockwise from horizontal. ` +
          (hasTwoPieces ? "" : "Move the cut through the shape.")
        )}
      </span>
    </div>
  );

  return (
    <Challenge
      {...props}
      title="Split Decision"
      prompt="Split It 50/50"
      instruction={<>Drag a line to cut the shape in half. Adjust either handle to fine-tune it.<span className="hidden lg:inline"> Use the arrow keys to move and Q or E to rotate.</span></>}
      result={result}
      action={
        <button type="button" className={actionClass} onClick={lockGuess} disabled={!hasTwoPieces || result !== null}>
          Lock It In
        </button>
      }
    >
      {board}
    </Challenge>
  );
}
