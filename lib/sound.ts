import type { ResultTier } from "./types";

// Start and duration in seconds in the shared mono WAV, then relative volume and pitch.
const cues = {
  click:   [0,    0.30, 0.28, 1],
  tick:    [0.30, 0.20, 0.13, 1],
  pop:     [0.50, 0.25, 0.30, 1],
  swish:   [0.75, 0.30, 0.22, 1],
  error:   [1.05, 0.35, 0.34, 0.8],
  water:   [1.40, 0.50, 0.34, 0.9],
  chime:   [1.90, 0.45, 0.32, 1.2],
  sparkle: [2.35, 1.20, 0.23, 1],
  button:  [3.55, 0.15, 0.20, 1],
} as const;

type Cue = keyof typeof cues;
const setting = "close-enough.sound";
let context: AudioContext | undefined;
let master: GainNode | undefined;
let samples: Promise<AudioBuffer | null> | undefined;
let lastTick = -Infinity;

function soundEnabled() {
  try {
    return localStorage.getItem(setting) !== "off";
  } catch {
    return true;
  }
}

let enabled = typeof window !== "undefined" && soundEnabled();

const listeners = new Set<() => void>();

export function subscribeSound(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

export function setSoundEnabled(value: boolean) {
  enabled = value;
  try {
    localStorage.setItem(setting, value ? "on" : "off");
  } catch {
    // Private browsing may only allow the preference to last this session.
  }
  for (const listener of listeners) listener();
  if (master) master.gain.value = value ? 1 : 0;
  if (value) playSound("pop");
}

export function isSoundOn() {
  return enabled;
}

// Called from user input. No autoplay, audio permission prompts or gameplay
// dependencies on audio loading successfully.
export function playSound(cue: Cue, pitch = 1) {
  if (!enabled || !window.AudioContext || document.hidden) return;
  const now = performance.now();
  if (cue === "tick") {
    if (now - lastTick < 90) return;
    lastTick = now;
  }
  try {
    if (!context) {
      context = new AudioContext();
      master = context.createGain();
      master.connect(context.destination);
    }
    const ctx = context;
    const output = master;
    if (ctx.state === "suspended") void ctx.resume().catch(() => {});
    samples ??= fetch("/effects.wav")
      .then(response => response.arrayBuffer())
      .then(bytes => ctx.decodeAudioData(bytes))
      .catch(() => null);

    void samples.then(buffer => {
      if (!buffer || !enabled || !output || document.hidden || performance.now() - now > 350) return;
      const [start, duration, volume, speed] = cues[cue];
      const source = ctx.createBufferSource();
      const gain = ctx.createGain();
      source.buffer = buffer;
      source.playbackRate.value = speed * pitch;
      gain.gain.value = volume;
      source.connect(gain).connect(output);
      source.start(0, start, duration);
    });
  } catch {
    // The game remains playable when Web Audio is unavailable.
  }
}

const results: Record<ResultTier, [Cue, number]> = {
  perfect: ["sparkle", 1.15],
  "near-perfect": ["chime", 1.35],
  excellent: ["chime", 1.15],
  strong: ["chime", 1],
  warm: ["pop", 1.1],
  off: ["pop", 0.85],
  far: ["error", 1.1],
  cold: ["error", 0.85],
};

export function playResult(tier: ResultTier) {
  playSound(...results[tier]);
}
