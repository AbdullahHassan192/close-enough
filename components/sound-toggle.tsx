"use client";

import { useSyncExternalStore } from "react";
import { isSoundOn, setSoundEnabled, subscribeSound } from "@/lib/sound";

export default function SoundToggle() {
  const enabled = useSyncExternalStore(subscribeSound, isSoundOn, () => true);
  const label = enabled ? "Mute sound effects" : "Enable sound effects";

  return (
    <button
      type="button"
      data-silent
      aria-label={label}
      title={label}
      className="grid size-10 shrink-0 place-items-center rounded-full bg-white/[0.08] text-white/75 ring-1 ring-white/14 transition hover:bg-white/15 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2"
      onClick={() => setSoundEnabled(!enabled)}
    >
      <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M3 9h4l5-4v14l-5-4H3z" />
        <path d={enabled ? "M16 8a6 6 0 0 1 0 8M19 5a10 10 0 0 1 0 14" : "m16 9 6 6m0-6-6 6"} />
      </svg>
    </button>
  );
}
