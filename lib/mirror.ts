export type MirrorPoint = { x: number; y: number };
// Angles are measured in degrees clockwise from the positive X axis.
export type MirrorAxis = { origin: MirrorPoint; angle: number };
export type MirrorTarget = { point: MirrorPoint; axis: MirrorAxis };

export function mirrorAxisDirection(angle: number): MirrorPoint {
  const radians = (angle * Math.PI) / 180;
  return { x: Math.cos(radians), y: Math.sin(radians) };
}

export function createMirrorTarget(): MirrorTarget {
  const axisType = Math.random();
  const angle = axisType < 0.125 ? 0
    : axisType < 0.25 ? 90
      : (axisType < 0.625 ? 20 : 110) + Math.floor(Math.random() * 51);
  const origin = {
    x: Math.round(180 + (Math.random() - 0.5) * 32),
    y: Math.round(144 + (Math.random() - 0.5) * 24),
  };
  const direction = mirrorAxisDirection(angle);
  const along = (Math.random() - 0.5) * 112;
  const across = (48 + Math.random() * 42) * (Math.random() < 0.5 ? -1 : 1);

  return {
    axis: { origin, angle },
    point: {
      x: Math.round(origin.x + along * direction.x - across * direction.y),
      y: Math.round(origin.y + along * direction.y + across * direction.x),
    },
  };
}

export function reflectMirrorPoint(point: MirrorPoint, { origin, angle }: MirrorAxis): MirrorPoint {
  const direction = mirrorAxisDirection(angle);
  const normal = { x: -direction.y, y: direction.x };
  const distance = (point.x - origin.x) * normal.x + (point.y - origin.y) * normal.y;

  return { x: point.x - 2 * distance * normal.x, y: point.y - 2 * distance * normal.y };
}

export function mirrorGuessDistance(guess: MirrorPoint, reflection: MirrorPoint): number {
  return Math.hypot(guess.x - reflection.x, guess.y - reflection.y);
}

export function scoreFromMirrorDistance(distance: number): number {
  return Math.max(0, Math.min(100, Math.round(100 - 1.25 * distance)));
}
