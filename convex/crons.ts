import { cronJobs } from "convex/server";
import { internal } from "./_generated/api";

const crons = cronJobs();

// Periodically sweep and delete games older than 24 hours OR inactive for 12 hours
crons.interval(
  "delete-expired-games",
  { minutes: 30 },
  internal.games.cleanupAllExpiredGames,
  {}
);

export default crons;
