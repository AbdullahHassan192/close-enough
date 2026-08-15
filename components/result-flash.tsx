"use client";

import { AnimatePresence, motion } from "framer-motion";
import type { ResultTier } from "@/lib/types";

const toneClass: Record<ResultTier, string> = {
  perfect: "bg-emerald-300/45",
  "near-perfect": "bg-emerald-500/40",
  excellent: "bg-lime-500/35",
  strong: "bg-amber-400/33",
  warm: "bg-orange-500/30",
  off: "bg-orange-700/28",
  far: "bg-red-600/26",
  cold: "bg-red-800/24",
};

interface ResultFlashProps {
  flashKey: string | number;
  tone?: ResultTier | null;
}

export default function ResultFlash({ flashKey, tone }: ResultFlashProps) {
  return (
    <AnimatePresence>
      {tone ? (
        <motion.div
          key={`flash-${flashKey}`}
          className={`pointer-events-none absolute inset-0 z-0 ${toneClass[tone]}`}
          initial={{ opacity: 0.32 }}
          animate={{ opacity: 0 }}
          exit={{ opacity: 0 }}
          transition={{ type: "spring", stiffness: 260, damping: 24, mass: 0.75 }}
          aria-hidden="true"
        />
      ) : null}
    </AnimatePresence>
  );
}
