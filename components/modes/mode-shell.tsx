"use client";

import React from "react";
import ResultFlash from "@/components/result-flash";
import type { ResultTier } from "@/lib/types";

interface ModeShellProps {
  flashKey: string | number;
  tone?: ResultTier | null;
  leftContent: React.ReactNode;
  rightContent: React.ReactNode;
}

export default function ModeShell({ flashKey, tone, leftContent, rightContent }: ModeShellProps) {
  return (
    <section className="relative flex h-full w-full overflow-hidden rounded-[2.1rem] bg-[#0a0a0a] ring-1 ring-white/10 shadow-[0_38px_95px_-45px_rgba(0,0,0,0.95)]">
      <ResultFlash flashKey={flashKey} tone={tone} />

      <div className="relative z-10 grid h-full w-full grid-rows-[minmax(0,1fr)_auto] lg:grid-cols-[1.1fr_1fr] lg:grid-rows-1">
        <div className="border-b border-white/10 p-5 sm:p-7 lg:border-b-0 lg:border-r lg:p-9 xl:p-11">{leftContent}</div>
        <div className="flex flex-col justify-end gap-6 p-5 sm:p-7 lg:justify-center lg:p-9 xl:p-11">{rightContent}</div>
      </div>
    </section>
  );
}
