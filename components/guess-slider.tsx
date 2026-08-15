"use client";

import { motion, useMotionValue, useSpring, useTransform } from "framer-motion";
import { useEffect, useState } from "react";

interface GuessSliderProps {
  value: number;
  onChange: (value: number) => void;
  disabled?: boolean;
  target?: number | null;
  isRevealed?: boolean;
  barClass?: string;
}

export default function GuessSlider({
  value,
  onChange,
  disabled = false,
  target = null,
  isRevealed = false,
  barClass = "bg-white",
}: GuessSliderProps) {
  const clampedValue = Math.min(100, Math.max(0, value));
  const [isDragging, setIsDragging] = useState(false);
  const rawValue = useMotionValue(clampedValue);
  const springValue = useSpring(rawValue, {
    stiffness: 620,
    damping: 58,
    mass: 0.22,
  });
  const fillScaleX = useTransform(springValue, (latest) => latest / 100);
  const orbLeft = useTransform(springValue, (latest) => `${latest}%`);

  useEffect(() => {
    rawValue.set(clampedValue);
  }, [clampedValue, rawValue]);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between text-[0.7rem] font-semibold uppercase tracking-[0.3em] text-white/45">
        <span>0</span>
        <span>100</span>
      </div>

      <div className="relative">
        <div className="pointer-events-none absolute inset-x-0 top-1/2 h-4 -translate-y-1/2 rounded-full bg-white/12" />

        <motion.div
          className={`pointer-events-none absolute left-0 top-1/2 h-4 w-full -translate-y-1/2 origin-left rounded-full transition-colors duration-300 ${
            isRevealed ? barClass : "bg-white"
          }`}
          style={{ scaleX: fillScaleX }}
        />

        {/* Target Ghost Marker on Revealed (matching Size & Angle Match aesthetics) */}
        {isRevealed && target !== null ? (
          <motion.div
            initial={{ opacity: 0, left: "50%", scale: 0.6 }}
            animate={{ opacity: 1, left: `${target}%`, scale: 1 }}
            transition={{ type: "spring", stiffness: 170, damping: 20, mass: 0.8 }}
            className="pointer-events-none absolute top-1/2 z-30 flex h-10 w-10 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-dashed border-white/60 bg-transparent shadow-[0_0_12px_rgba(255,255,255,0.15)]"
          >
            <div className="h-2 w-2 rounded-full bg-white/70" />
          </motion.div>
        ) : null}

        {/* User's Guess Thumb */}
        <motion.div
          className={`pointer-events-none absolute top-1/2 z-20 h-10 w-10 -translate-x-1/2 -translate-y-1/2 rounded-full border transition-colors duration-300 ${
            isRevealed
              ? `${barClass} border-white/70 shadow-[0_0_12px_rgba(255,255,255,0.2)]`
              : isDragging
              ? "bg-white/20 border-white/70 shadow-[0_0_0_10px_rgba(255,255,255,0.14)]"
              : "bg-white/20 border-white/40 shadow-[0_0_0_8px_rgba(255,255,255,0.08)]"
          }`}
          style={{ left: orbLeft }}
        />

        <input
          type="range"
          min={0}
          max={100}
          step={0.01}
          value={value}
          disabled={disabled}
          onChange={(event) => onChange(Number(event.target.value))}
          onPointerDown={() => setIsDragging(true)}
          onPointerUp={() => setIsDragging(false)}
          onPointerCancel={() => setIsDragging(false)}
          onBlur={() => setIsDragging(false)}
          className="close-slider relative z-10"
          aria-label="Guess slider from 0 to 100"
        />
      </div>
    </div>
  );
}
