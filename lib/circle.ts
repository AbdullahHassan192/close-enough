export interface CirclePoint {
  x: number;
  y: number;
}

export interface CircleTarget {
  minimumRadius: number;
}

interface FittedCircle extends CirclePoint {
  radius: number;
}

interface CircleEvaluation {
  score: number;
  roundness: number;
  completeness: number;
  idealCircle: FittedCircle | null;
}

const FULL_TURN = Math.PI * 2;
const SAMPLE_COUNT = 128;

export function createCircleTarget(): CircleTarget {
  return { minimumRadius: 20 };
}

function clampUnit(value: number): number {
  return Math.max(0, Math.min(1, value));
}

function uniformSamples(points: readonly CirclePoint[]): CirclePoint[] {
  const segmentLengths = points.slice(1).map((point, index) => (
    Math.hypot(point.x - points[index].x, point.y - points[index].y)
  ));
  const totalLength = segmentLengths.reduce((sum, length) => sum + length, 0);
  if (!Number.isFinite(totalLength) || totalLength <= 0) return [];

  // Take equally spaced samples along the actual stroke to remove drawing-speed bias.
  const step = totalLength / SAMPLE_COUNT;
  const samples: CirclePoint[] = [];
  let distance = 0;
  for (let index = 0; index < segmentLengths.length; index++) {
    const length = segmentLengths[index];
    if (length === 0) continue;
    const start = points[index];
    const end = points[index + 1];
    while (samples.length < SAMPLE_COUNT && (samples.length + 0.5) * step <= distance + length) {
      const fraction = ((samples.length + 0.5) * step - distance) / length;
      samples.push({
        x: start.x + (end.x - start.x) * fraction,
        y: start.y + (end.y - start.y) * fraction,
      });
    }
    distance += length;
  }
  return samples;
}

function fitCircle(samples: readonly CirclePoint[]): FittedCircle | null {
  if (samples.length < 3) return null;

  const meanX = samples.reduce((sum, point) => sum + point.x, 0) / samples.length;
  const meanY = samples.reduce((sum, point) => sum + point.y, 0) / samples.length;
  let xx = 0;
  let xy = 0;
  let yy = 0;
  let xRadius = 0;
  let yRadius = 0;
  for (const point of samples) {
    const x = point.x - meanX;
    const y = point.y - meanY;
    const halfSquaredRadius = (x * x + y * y) / 2;
    xx += x * x;
    xy += x * y;
    yy += y * y;
    xRadius += x * halfSquaredRadius;
    yRadius += y * halfSquaredRadius;
  }

  // Solve the centered least-squares circle fit, rejecting nearly collinear strokes.
  const determinant = xx * yy - xy * xy;
  if (determinant <= (xx + yy) ** 2 * 0.00001) return null;
  const x = meanX + (yy * xRadius - xy * yRadius) / determinant;
  const y = meanY + (xx * yRadius - xy * xRadius) / determinant;
  const radius = samples.reduce((sum, point) => sum + Math.hypot(point.x - x, point.y - y), 0) / samples.length;
  if (!Number.isFinite(radius) || radius <= 0) return null;
  return { x, y, radius };
}

export function scoreCircle(
  points: readonly CirclePoint[],
  target: CircleTarget = createCircleTarget(),
): CircleEvaluation {
  const samples = uniformSamples(points);
  const idealCircle = fitCircle(samples);
  if (!idealCircle || idealCircle.radius < target.minimumRadius) {
    return { score: 0, roundness: 0, completeness: 0, idealCircle };
  }

  const { x, y, radius } = idealCircle;
  const squaredError = samples.reduce((sum, point) => {
    const relativeError = Math.hypot(point.x - x, point.y - y) / radius - 1;
    return sum + relativeError ** 2;
  }, 0);
  const radialError = Math.sqrt(squaredError / samples.length);
  const roundness = clampUnit(1 - radialError / 0.24);

  let sweep = 0;
  let angularTravel = 0;
  for (let index = 1; index < points.length; index++) {
    const ax = points[index - 1].x - x;
    const ay = points[index - 1].y - y;
    const bx = points[index].x - x;
    const by = points[index].y - y;
    const turn = Math.atan2(ax * by - ay * bx, ax * bx + ay * by);
    sweep += turn;
    angularTravel += Math.abs(turn);
  }

  const last = points[points.length - 1];
  const gap = Math.hypot(last.x - points[0].x, last.y - points[0].y) / radius;
  const laps = Math.abs(sweep) / FULL_TURN;
  const backtracking = angularTravel / FULL_TURN - laps;
  const singleLap = clampUnit(1 - Math.max(0, Math.abs(1 - laps) - 0.015) * 1.8);
  const closure = clampUnit(1 - Math.max(0, gap - 0.06) / 1.4);
  const direction = clampUnit(1 - Math.max(0, backtracking - 0.02) * 3);
  const completeness = singleLap * closure * direction;

  return {
    score: Math.round(100 * roundness * completeness),
    roundness: Math.round(roundness * 100),
    completeness: Math.round(completeness * 100),
    idealCircle,
  };
}
