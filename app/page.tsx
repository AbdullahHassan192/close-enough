import { randomInt } from "node:crypto";
import GameSelectorApp from "@/components/game-selector-app";
import { createCenterTarget, createPourTarget } from "@/lib/game-utils";
import type { BalanceTarget, InitialTargetsMap } from "@/lib/types";

export const dynamic = "force-dynamic";

function createInitialSliderTarget(): number {
  const candidate = randomInt(1, 100);

  if (candidate === 50) {
    return createInitialSliderTarget();
  }

  return candidate;
}

function createInitialTimeTarget(): number {
  return randomInt(100, 1001) / 100;
}

function createInitialSizeTarget(): number {
  return randomInt(130, 351) / 100;
}

function createInitialBalanceTarget(): BalanceTarget {
  const dLeft = 80;
  const mLeft = randomInt(30, 81);
  const mRight = randomInt(30, 81);
  const targetDRight = (mLeft * dLeft) / mRight;
  return { mLeft, mRight, dLeft, targetDRight };
}

export default async function Home(props: {
  searchParams?: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const searchParams = props.searchParams ? await props.searchParams : undefined;
  const initialGameCode =
    typeof searchParams?.game === "string"
      ? searchParams.game.trim().toUpperCase()
      : undefined;

  const initialTargets: InitialTargetsMap = {
    slider: createInitialSliderTarget(),
    pour: createPourTarget(),
    center: createCenterTarget(),
    angle: randomInt(0, 360),
    balance: createInitialBalanceTarget(),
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
        <GameSelectorApp
          initialTargets={initialTargets}
          initialGameCode={initialGameCode}
        />
      </div>
    </main>
  );
}
