export const TUNNEL_START_X = 25;
export const TUNNEL_END_X = 312;

const PERFECT_WINDOW_SECONDS = 0.012;
const MISS_WINDOW_SECONDS = 0.5;

export function createTunnelTarget() {
  return {
    finishX: 216 + Math.floor(Math.random() * 35),
    speed: 82 + Math.floor(Math.random() * 38),
  };
}

type TunnelTarget = ReturnType<typeof createTunnelTarget>;

export function tunnelPositionAt(target: TunnelTarget, elapsedSeconds: number): number {
  return Math.min(TUNNEL_END_X, TUNNEL_START_X + target.speed * Math.max(0, elapsedSeconds));
}

export function tunnelTimeAt(target: TunnelTarget, x: number): number {
  return (x - TUNNEL_START_X) / target.speed;
}

export function scoreTunnelGuess(target: TunnelTarget, x: number): number {
  const error = Math.abs(x - target.finishX) / target.speed;
  const penalty = Math.max(0, error - PERFECT_WINDOW_SECONDS) / (MISS_WINDOW_SECONDS - PERFECT_WINDOW_SECONDS);
  return Math.max(0, Math.round(100 * (1 - penalty)));
}
