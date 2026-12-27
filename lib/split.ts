export type SplitPoint = { x: number; y: number };
export type SplitTarget = { points: SplitPoint[] };
export type SplitCut = { start: SplitPoint; end: SplitPoint };

const cross = (start: SplitPoint, end: SplitPoint, point: SplitPoint) =>
  (end.x - start.x) * (point.y - start.y) - (end.y - start.y) * (point.x - start.x);

function convexHull(points: SplitPoint[]): SplitPoint[] {
  const ordered = [...points].sort((a, b) => a.x - b.x || a.y - b.y);

  const half = (vertices: SplitPoint[]) => {
    const hull: SplitPoint[] = [];
    for (const vertex of vertices) {
      while (hull.length >= 2 && cross(hull[hull.length - 2], hull[hull.length - 1], vertex) <= 0) {
        hull.pop();
      }
      hull.push(vertex);
    }
    return hull.slice(0, -1);
  };

  return [...half(ordered), ...half(ordered.reverse())];
}

export function createSplitTarget(): SplitTarget {
  const count = 7 + Math.floor(Math.random() * 3);
  const rotation = Math.random() * 2 * Math.PI;
  const centerX = 180 + (Math.random() - 0.5) * 30;
  const centerY = 130 + (Math.random() - 0.5) * 24;
  const radiusX = 113 + Math.random() * 20;
  const radiusY = 85 + Math.random() * 14;
  const points = Array.from({ length: count }, (_, index) => {
    const angle = rotation + ((index + (Math.random() - 0.5) * 0.6) / count) * 2 * Math.PI;
    const radius = 0.65 + Math.random() * 0.35;
    return {
      x: centerX + Math.cos(angle) * radius * radiusX,
      y: centerY + Math.sin(angle) * radius * radiusY,
    };
  });

  // A convex outline keeps each side of a straight cut in one piece.
  return { points: convexHull(points) };
}

export function polygonArea(points: readonly SplitPoint[]): number {
  let doubleArea = 0;
  for (let index = 0; index < points.length; index++) {
    const point = points[index];
    const next = points[(index + 1) % points.length];
    doubleArea += point.x * next.y - next.x * point.y;
  }
  return Math.abs(doubleArea) / 2;
}

export function splitPolygon(points: readonly SplitPoint[], { start, end }: SplitCut) {
  const positive: SplitPoint[] = [];
  const negative: SplitPoint[] = [];
  if (start.x !== end.x || start.y !== end.y) {
    const distances = points.map((point) => cross(start, end, point));
    for (let index = 0; index < points.length; index++) {
      const point = points[index];
      const distance = distances[index];
      if (distance >= 0) positive.push(point);
      if (distance <= 0) negative.push(point);

      const nextIndex = (index + 1) % points.length;
      const nextDistance = distances[nextIndex];
      if (distance * nextDistance < 0) {
        const next = points[nextIndex];
        const progress = distance / (distance - nextDistance);
        const intersection = {
          x: point.x + (next.x - point.x) * progress,
          y: point.y + (next.y - point.y) * progress,
        };
        positive.push(intersection);
        negative.push(intersection);
      }
    }
  }

  return { positive, negative, positiveArea: polygonArea(positive), negativeArea: polygonArea(negative) };
}

export function scoreFromSplitAreas(positiveArea: number, negativeArea: number): number {
  const total = positiveArea + negativeArea;
  return total > 0 ? Math.round((200 * Math.min(positiveArea, negativeArea)) / total) : 0;
}
