const GRAVITY = 1_000;
const LANDING_Y = 204;
const MISS_DISTANCE = 72;
const PERFECT_DISTANCE = 1;

export const DROP_SWING_CENTER_X = 168;
export const DROP_LAUNCH_Y = 48;
export const DROP_FLIGHT_SECONDS = Math.sqrt((2 * (LANDING_Y - DROP_LAUNCH_Y)) / GRAVITY);

export function createDropTarget() {
  return {
    bucketX: 130 + Math.floor(Math.random() * 77),
    amplitude: 72 + Math.floor(Math.random() * 13),
    periodMs: 3_000 + Math.floor(Math.random() * 801),
    phase: Math.random(),
  };
}

type DropTarget = ReturnType<typeof createDropTarget>;

interface DropSwing {
  x: number;
  velocityX: number;
}

export function dropSwingAt(target: DropTarget, elapsedSeconds: number): DropSwing {
  const radiansPerSecond = (2 * Math.PI * 1_000) / target.periodMs;
  const angle = radiansPerSecond * elapsedSeconds + 2 * Math.PI * target.phase;
  return {
    x: DROP_SWING_CENTER_X + target.amplitude * Math.sin(angle),
    velocityX: target.amplitude * radiansPerSecond * Math.cos(angle),
  };
}

export function dropFlightAt(release: DropSwing, elapsedSeconds: number) {
  const time = Math.max(0, Math.min(DROP_FLIGHT_SECONDS, elapsedSeconds));
  return {
    x: release.x + release.velocityX * time,
    y: DROP_LAUNCH_Y + (GRAVITY * time ** 2) / 2,
  };
}

export function scoreDropGuess(target: DropTarget, landingX: number): number {
  const error = Math.abs(landingX - target.bucketX);
  const penalty = Math.max(0, error - PERFECT_DISTANCE) / (MISS_DISTANCE - PERFECT_DISTANCE);
  return Math.max(0, Math.round(100 * (1 - penalty)));
}
