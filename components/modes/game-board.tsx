"use client";

import type { ComponentType } from "react";
import type { GameMode, ModeTarget } from "@/lib/modes";
import type { ChallengeProps } from "./challenge";
import SliderMode from "./slider-mode";
import PourMode from "./pour-mode";
import AngleMode from "./angle-mode";
import SizeMode from "./size-mode";
import TimeMode from "./time-mode";
import CenterMode from "./center-mode";
import BalanceMode from "./balance-mode";
import TunnelMode from "./tunnel-mode";
import DotsMode from "./dots-mode";
import SplitMode from "./split-mode";
import UnravelMode from "./unravel-mode";
import ColorMode from "./color-mode";
import DropMode from "./drop-mode";
import MirrorMode from "./mirror-mode";
import CircleMode from "./circle-mode";

const boards: { [K in GameMode]: ComponentType<ChallengeProps<ModeTarget<K>>> } = {
  slider: SliderMode,
  pour: PourMode,
  angle: AngleMode,
  size: SizeMode,
  time: TimeMode,
  center: CenterMode,
  balance: BalanceMode,
  tunnel: TunnelMode,
  dots: DotsMode,
  split: SplitMode,
  unravel: UnravelMode,
  color: ColorMode,
  drop: DropMode,
  mirror: MirrorMode,
  circle: CircleMode,
};

export default function GameBoard({ mode, initialTarget, ...props }: ChallengeProps<unknown> & { mode: GameMode }) {
  // Targets arrive from the solo orchestrator or a JSON-encoded multiplayer room.
  const Board = boards[mode] as ComponentType<ChallengeProps<ModeTarget<GameMode>>>;
  return <Board initialTarget={initialTarget as ModeTarget<GameMode>} {...props} />;
}
