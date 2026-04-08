"use client";

import { motion, useMotionValue, useSpring, useTransform } from "framer-motion";
import { useEffect, useState } from "react";

export default function GuessSlider({ value, onChange, disabled }) {
  const clampedValue = Math.min(100, Math.max(0, value));
  const [isDragging, setIsDragging] = useState(false);
  const rawValue = useMotionValue(clampedValue);
  const springValue = useSpring(rawValue, {
    stiffness: 620,
    damping: 58,
    mass: 0.22,
  });
  const fillWidth = useTransform(springValue, (latest) => `${latest}%`);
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
          className="pointer-events-none absolute left-0 top-1/2 h-4 -translate-y-1/2 rounded-full bg-white"
          style={{ width: fillWidth }}
        />

        <motion.div
          className={`pointer-events-none absolute top-1/2 z-20 h-10 w-10 -translate-x-1/2 -translate-y-1/2 rounded-full border bg-white/20 ${
            isDragging
              ? "border-white/70 shadow-[0_0_0_10px_rgba(255,255,255,0.14)]"
              : "border-white/40 shadow-[0_0_0_8px_rgba(255,255,255,0.08)]"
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
