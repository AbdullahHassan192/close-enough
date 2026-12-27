import {
  createSliderTarget,
  createPourTarget,
  createAngleTarget,
  createSizeTargetMultiplier,
  createTimeTargetSeconds,
  createCenterTarget,
  createBalanceWeightTarget,
} from "./game-utils";
import { createTunnelTarget } from "./tunnel";
import { createDotsTarget } from "./dots";
import { createSplitTarget } from "./split";
import { createUnravelTarget } from "./unravel";
import { createColorTarget } from "./color";
import { createDropTarget } from "./drop";
import { createMirrorTarget } from "./mirror";
import { createCircleTarget } from "./circle";

// The client and Convex must agree on mode IDs and the shape of each target.
export const modes = {
  slider: { label: "Slider Match", createTarget: createSliderTarget },
  pour: { label: "Volume Pour", createTarget: createPourTarget },
  angle: { label: "Angle Match", createTarget: createAngleTarget },
  size: { label: "Size Match", createTarget: createSizeTargetMultiplier },
  time: { label: "Time Guess", createTarget: createTimeTargetSeconds },
  center: { label: "Center Spot", createTarget: createCenterTarget },
  balance: { label: "Balance Match", createTarget: createBalanceWeightTarget },
  tunnel: { label: "Tunnel Vision", createTarget: createTunnelTarget },
  dots: { label: "Dot Count", createTarget: createDotsTarget },
  split: { label: "Split Decision", createTarget: createSplitTarget },
  unravel: { label: "Unravel", createTarget: createUnravelTarget },
  color: { label: "Color Match", createTarget: createColorTarget },
  drop: { label: "Drop Zone", createTarget: createDropTarget },
  mirror: { label: "Mirror Match", createTarget: createMirrorTarget },
  circle: { label: "Perfect Circle", createTarget: createCircleTarget },
};

export type GameMode = keyof typeof modes;
export type ModeTarget<K extends GameMode> = ReturnType<(typeof modes)[K]["createTarget"]>;

export const modeKeys = Object.keys(modes) as GameMode[];
export const defaultModes: GameMode[] = ["slider", "pour", "angle", "size", "time"];

export function isGameMode(key: string): key is GameMode {
  return Object.prototype.hasOwnProperty.call(modes, key);
}
