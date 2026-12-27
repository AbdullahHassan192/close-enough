const messages = {
  emptyCount: [
    "A blank stare won't count. Enter a number.",
    "The dots disappeared. Your guess can stay.",
    "We can’t grade telepathy. Type your guess.",
    "Even a wild guess needs a number.",
    "Did the dots take your guess with them?",
    "Silence is golden. We still need a number.",
  ],
  invalidCount: [
    "No half dots today. Enter a whole number from zero up.",
    "We only serve whole dots. Try 0, 1, 2…",
    "Keep it countable. Use digits only, starting at zero.",
    "That’s a lot of math for dots. Try a whole number, 0 or more.",
  ],
  emptyName: [
    "Even a secret agent needs a name. Pick one.",
    "The leaderboard has trust issues. Enter a name.",
    "We need a name to put next to that score.",
    "A nickname will do. Your publicist can fix it later.",
    "Who gets the bragging rights? Enter your name.",
  ],
  emptyCode: [
    "We checked your pockets. You’ll have to type the game code.",
    "Which room? Give us the six-character code.",
    "No code, no secret handshake. Enter your game code.",
    "We could guess the code, but that’s your job. Type it in.",
  ],
  invalidCode: [
    "Close enough only works inside the game. Enter all six letters or digits.",
    "Six letters or digits, please. Spaces don’t get a seat.",
    "The door’s picky. Your code needs six letters or digits.",
  ],
  noModes: [
    "A game of nothing would be quick. Pick at least one mode.",
    "Keep one game. Otherwise it’s just a meeting.",
    "A bold lineup of zero games. Pick one.",
  ],
};

type Problem = keyof typeof messages;
const lastChoice = new Map<Problem, number>();

export function validationMessage(problem: Problem): string {
  const options = messages[problem];
  const previous = lastChoice.get(problem);
  // A second empty submission gets a new line, even with a small pool.
  const index = previous === undefined
    ? Math.floor(Math.random() * options.length)
    : (previous + 1 + Math.floor(Math.random() * (options.length - 1))) % options.length;
  lastChoice.set(problem, index);
  return options[index];
}

export function parseDotCount(input: string): number | "emptyCount" | "invalidCount" {
  const value = input.trim();
  if (!value) return "emptyCount";
  if (!/^\d+$/.test(value) || !Number.isSafeInteger(Number(value))) return "invalidCount";
  return Number(value);
}
