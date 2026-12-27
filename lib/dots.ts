export interface DotPosition {
  x: number;
  y: number;
}

export function createDotsTarget(): DotPosition[] {
  const columns = 8;
  const rows = 7;
  const count = 14 + Math.floor(Math.random() * 29);
  const cells = Array.from({ length: columns * rows }, (_, index) => index);

  return Array.from({ length: count }, (_, index) => {
    const swapIndex = index + Math.floor(Math.random() * (cells.length - index));
    [cells[index], cells[swapIndex]] = [cells[swapIndex], cells[index]];
    const cell = cells[index];

    // Percentage coordinates keep the scatter consistent across board sizes.
    // Each dot stays far enough inside its cell to clear dots in adjacent cells.
    return {
      x: ((cell % columns + 0.2 + Math.random() * 0.6) / columns) * 100,
      y: ((Math.floor(cell / columns) + 0.2 + Math.random() * 0.6) / rows) * 100,
    };
  });
}

export function scoreFromDotCount(targetCount: number, guess: number): number {
  const relativeError = Math.abs(guess - targetCount) / targetCount;
  return Math.max(0, Math.round(100 * (1 - relativeError)));
}
