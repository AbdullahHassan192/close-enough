import type { Doc, Id } from "@/convex/_generated/dataModel";

export type GameMode =
  | "slider"
  | "pour"
  | "center"
  | "balance"
  | "angle"
  | "time"
  | "size";

export type ResultTier =
  | "perfect"
  | "near-perfect"
  | "excellent"
  | "strong"
  | "warm"
  | "off"
  | "far"
  | "cold";

export interface ResultVisual {
  tier: ResultTier;
  scoreClass: string;
  guessClass: string;
  borderClass: string;
  badgeClass: string;
  tone: ResultTier;
  hexColor: string;
}

export interface ConsolidatedVisual {
  scoreClass: string;
  badgeClass: string;
  tone: ResultTier;
  hexColor: string;
}

export interface BalanceTarget {
  mLeft: number;
  mRight: number;
  dLeft: number;
  targetDRight: number;
}

export interface PourTarget {
  capacity: number;
  targetVolume: number;
  containerStyle: number;
}

export interface CenterTarget {
  targetX: number;
  targetY: number;
}

export type SliderTarget = number;
export type AngleTarget = number;
export type TimeTarget = number;
export type SizeTarget = number;

export interface InitialTargetsMap {
  slider: SliderTarget;
  pour: PourTarget;
  center: CenterTarget;
  angle: AngleTarget;
  balance: BalanceTarget;
  time: TimeTarget;
  size: SizeTarget;
}

export interface RoundScoreRecord {
  score: number;
  guessDisplay: string;
  targetDisplay: string;
}

export interface TurnScoreRecord extends RoundScoreRecord {
  mode: GameMode | string;
  turnIndex: number;
}

export type SoloPhase = "guessing" | "revealed" | "summary";
export type MultiplayerViewState = "home" | "solo" | "mp-setup" | "mp-lobby" | "mp-playing";
export type MultiplayerGamePhase = "playing" | "round-result" | "leaderboard";

export type GameDoc = Doc<"games">;
export type PlayerDoc = Doc<"players">;
export type PublicPlayerDoc = Omit<PlayerDoc, "playerToken">;
export type GameId = Id<"games">;
export type PlayerId = Id<"players">;

export interface PlayerSession {
  playerId: PlayerId;
  playerToken: string;
  playerName: string;
}
