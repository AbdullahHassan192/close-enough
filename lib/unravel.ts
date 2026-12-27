export interface UnravelPoint {
  x: number;
  y: number;
}

export interface UnravelTarget {
  points: UnravelPoint[];
}

export function getUnravelLength(points: readonly UnravelPoint[]): number {
  let length = 0;
  for (let index = 1; index < points.length; index++) {
    length += Math.hypot(points[index].x - points[index - 1].x, points[index].y - points[index - 1].y);
  }
  return length;
}

export function createUnravelTarget(): UnravelTarget {
  const phase = Math.random() * Math.PI * 2;
  const twist = Math.random() * Math.PI * 2;
  const turns = 1.35 + Math.random() * 0.85;
  const amplitude = 0.16 + Math.random() * 0.065;
  const slope = (Math.random() - 0.5) * 0.15;
  const points = Array.from({ length: 97 }, (_, index) => {
    const x = index / 96;
    const angle = x * Math.PI * 2 * turns + phase;
    return {
      x,
      y: amplitude * Math.sin(angle) + 0.045 * Math.sin(angle * 2 + twist) + slope * x,
    };
  });
  const scale = (165 + Math.random() * 115) / getUnravelLength(points);
  return { points: points.map(({ x, y }) => ({ x: x * scale, y: y * scale })) };
}

export function scoreUnravel(targetLength: number, guessLength: number): number {
  if (!Number.isFinite(targetLength) || targetLength <= 0 || !Number.isFinite(guessLength) || guessLength < 0) {
    return 0;
  }
  const relativeError = Math.abs(guessLength - targetLength) / targetLength;
  return Math.round(100 * Math.max(0, 1 - relativeError));
}

export function straightenUnravel(
  points: readonly UnravelPoint[],
  progress: number,
  center: UnravelPoint,
): UnravelPoint[] {
  if (!points.length) return [];

  // Rotate the segments toward horizontal while keeping every segment's length.
  const straightening = Math.max(0, Math.min(1, progress));
  const path = [{ x: 0, y: 0 }];
  let x = 0;
  let y = 0;
  let minX = 0;
  let maxX = 0;
  let minY = 0;
  let maxY = 0;
  for (let index = 1; index < points.length; index++) {
    const dx = points[index].x - points[index - 1].x;
    const dy = points[index].y - points[index - 1].y;
    const length = Math.hypot(dx, dy);
    const angle = Math.atan2(dy, dx) * (1 - straightening);
    x += length * Math.cos(angle);
    y += length * Math.sin(angle);
    path.push({ x, y });
    minX = Math.min(minX, x);
    maxX = Math.max(maxX, x);
    minY = Math.min(minY, y);
    maxY = Math.max(maxY, y);
  }

  const offsetX = center.x - (minX + maxX) / 2;
  const offsetY = center.y - (minY + maxY) / 2;
  return path.map((point) => ({ x: point.x + offsetX, y: point.y + offsetY }));
}
