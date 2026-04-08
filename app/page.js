import { randomInt } from "node:crypto";
import GameSelectorApp from "@/components/game-selector-app";

export const dynamic = "force-dynamic";

function createInitialSliderTarget() {
  const candidate = randomInt(1, 100);

  if (candidate === 50) {
    return createInitialSliderTarget();
  }

  return candidate;
}

function createInitialTimeTarget() {
  return randomInt(100, 1001) / 100;
}

function createInitialSizeTarget() {
  return randomInt(130, 351) / 100;
}

export default function Home() {
  const initialTargets = {
    slider: createInitialSliderTarget(),
    angle: randomInt(0, 360),
    time: createInitialTimeTarget(),
    size: createInitialSizeTarget(),
  };

  return (
    <main className="relative h-svh overflow-hidden bg-background px-2 py-2 sm:px-5 sm:py-5 lg:px-8 lg:py-6">
      <div
        className="pointer-events-none absolute inset-0 opacity-65 [background:radial-gradient(circle_at_20%_15%,rgba(255,255,255,0.08),transparent_36%),radial-gradient(circle_at_85%_72%,rgba(255,255,255,0.06),transparent_40%)]"
        aria-hidden="true"
      />

      <div className="relative mx-auto flex h-full max-w-[100rem] items-stretch">
        <GameSelectorApp initialTargets={initialTargets} />
      </div>
    </main>
  );
}
