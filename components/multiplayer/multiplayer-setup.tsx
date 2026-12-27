"use client";

import SoundToggle from "@/components/sound-toggle";
import { validationMessage } from "@/lib/validation";
import { playSound } from "@/lib/sound";
import { motion } from "framer-motion";
import React, { useRef, useState } from "react";
import { useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { getStoredGlobalPlayerName, savePlayerSession } from "@/lib/multiplayer-session";
import type { PlayerId } from "@/lib/types";
import { defaultModes, modeKeys, modes } from "@/lib/modes";

interface MultiplayerSetupProps {
  onGameCreated: (code: string, playerId: PlayerId, name: string, playerToken: string) => void;
  onCancel: () => void;
  initialName?: string;
}

export default function MultiplayerSetup({ onGameCreated, onCancel, initialName = "" }: MultiplayerSetupProps) {
  const [hostName, setHostName] = useState<string>(
    () => initialName.slice(0, 10) || getStoredGlobalPlayerName()
  );
  const [selectedModes, setSelectedModes] = useState<string[]>(defaultModes);
  const [turnsPerMode, setTurnsPerMode] = useState<number>(3);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const nameRef = useRef<HTMLInputElement>(null);
  const [nameError, setNameError] = useState("");
  const [error, setError] = useState<string>("");

  const createGameMutation = useMutation(api.games.createGame);

  const toggleMode = (key: string) => {
    if (selectedModes.includes(key)) {
      if (selectedModes.length <= 1) {
        playSound("error");
        setError(validationMessage("noModes"));
        return;
      }
      setError("");
      setSelectedModes(selectedModes.filter((m) => m !== key));
    } else {
      setError("");
      setSelectedModes([...selectedModes, key]);
    }
  };

  const handleCreateGame = async (e: React.FormEvent) => {
    e.preventDefault();
    const name = hostName.trim().slice(0, 10);
    if (!name) {
      playSound("error");
      setNameError(validationMessage("emptyName"));
      nameRef.current?.focus();
      return;
    }
    if (selectedModes.length === 0) {
      playSound("error");
      setError(validationMessage("noModes"));
      return;
    }

    setIsLoading(true);
    setError("");

    try {
      const result = await createGameMutation({
        hostName: name,
        selectedModes,
        turnsPerMode,
      });

      savePlayerSession(result.code, {
        playerId: result.playerId as PlayerId,
        playerToken: result.playerToken,
        playerName: name,
      });

      onGameCreated(result.code, result.playerId as PlayerId, name, result.playerToken);
    } catch (err: unknown) {
      console.error("Create game error:", err);
      let rawMsg = "";
      if (err && typeof err === "object" && "data" in err && typeof (err as { data: unknown }).data === "string") {
        rawMsg = (err as { data: string }).data;
      } else if (err instanceof Error) {
        rawMsg = err.message;
      } else {
        rawMsg = String(err);
      }
      const cleanMsg = rawMsg
        .replace(/^\[CONVEX[^\]]*\]\s*/i, "")
        .replace(/^Uncaught ConvexError:\s*/i, "")
        .replace(/Server Error Called by client/i, "Unable to create game room. Please try again.")
        .trim();
      setError(cleanMsg || "Failed to create multiplayer game.");
      setIsLoading(false);
    }
  };

  const totalTurns = selectedModes.length * turnsPerMode;

  return (
    <motion.form
      noValidate
      onSubmit={handleCreateGame}
      initial={{ opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.96 }}
      className="relative flex h-full w-full flex-col justify-between overflow-y-auto rounded-[2rem] bg-[#0c0c0c] p-6 ring-1 ring-white/12 sm:p-8"
    >
      <div className="space-y-6">
        <div className="flex items-center justify-between border-b border-white/10 pb-4">
          <div>
            <p className="text-[0.62rem] font-semibold uppercase tracking-[0.3em] text-white/45">
              Multiplayer Config
            </p>
            <h2 className="font-display text-xl tracking-tight text-white sm:text-2xl">
              CREATE MULTIPLAYER GAME
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <SoundToggle />
            <button
              type="button"
              onClick={onCancel}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-white/5 text-white/60 hover:bg-white/10 hover:text-white"
            >
              ✕
            </button>
          </div>
        </div>

        {/* Player Name Input */}
        <div className="space-y-2">
          <label htmlFor="host-name" className="block text-[0.68rem] font-semibold uppercase tracking-[0.25em] text-white/60">
            Your Name <span className="text-white/35">(Max 10 chars)</span>
          </label>
          <input
            type="text"
            maxLength={10}
            id="host-name"
            ref={nameRef}
            aria-required="true"
            aria-invalid={!!nameError}
            aria-describedby={nameError ? "host-name-error" : undefined}
            value={hostName}
            onChange={(e) => {
              setHostName(e.target.value.slice(0, 10));
              setNameError("");
              setError("");
            }}
            placeholder="e.g. Alex"
            className="h-12 w-full rounded-xl bg-white/[0.06] px-4 font-mono text-sm uppercase tracking-wider text-white placeholder-white/25 outline-none ring-1 ring-white/14 focus:ring-2 focus:ring-white/40"
          />
          {nameError && <p id="host-name-error" role="alert" className="text-xs text-rose-300">{nameError}</p>}
        </div>

        {/* Gamemodes Selection */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <label className="text-[0.68rem] font-semibold uppercase tracking-[0.25em] text-white/60">
              Games ({selectedModes.length} selected)
            </label>
            <span className="text-[0.64rem] font-medium text-white/40">
              {totalTurns} {totalTurns === 1 ? "turn" : "turns"} total
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2 md:grid-cols-3 xl:grid-cols-5">
            {modeKeys.map((key) => {
              const isSelected = selectedModes.includes(key);
              return (
                <button
                  key={key}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => toggleMode(key)}
                  className={`flex h-11 items-center justify-between rounded-xl px-2 sm:px-3.5 text-left transition-all ${
                    isSelected
                      ? "bg-white/12 ring-1 ring-white/30 text-white"
                      : "bg-white/[0.03] text-white/45 ring-1 ring-white/6 hover:bg-white/[0.06] hover:text-white/70"
                  }`}
                >
                  <span className="text-[0.68rem] font-semibold uppercase tracking-[0.07em] sm:tracking-[0.13em]">
                    {modes[key].label}
                  </span>
                  <div
                    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md text-[0.65rem] font-bold ${
                      isSelected ? "bg-white text-black" : "border border-white/20 text-transparent"
                    }`}
                  >
                    ✓
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Turns Per Mode Slider */}
        <div className="space-y-2 rounded-xl bg-white/[0.03] p-4 ring-1 ring-white/8">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold uppercase tracking-[0.2em] text-white/60">
              Turns Per Mode
            </span>
            <span className="font-mono font-bold text-white">{turnsPerMode}</span>
          </div>
          <input
            type="range"
            min={1}
            max={5}
            value={turnsPerMode}
            onChange={(e) => setTurnsPerMode(Number(e.target.value))}
            className="h-1.5 w-full cursor-pointer accent-white"
          />
        </div>

        {error ? (
          <p role="alert" className="rounded-lg bg-red-500/10 p-2.5 text-center text-xs font-medium text-red-400 ring-1 ring-red-500/20">
            {error}
          </p>
        ) : null}
      </div>

      <div className="mt-6 flex items-center gap-3">
        <button
          type="button"
          onClick={onCancel}
          className="flex h-12 min-h-[3rem] items-center justify-center rounded-xl bg-white/5 px-5 text-xs font-semibold uppercase tracking-[0.2em] text-white/60 hover:bg-white/10 active:scale-[0.98]"
        >
          Cancel
        </button>

        <button
          type="submit"
          disabled={isLoading}
          className="font-display flex h-12 min-h-[3rem] flex-1 items-center justify-center rounded-xl bg-white px-6 text-xs font-black uppercase tracking-[0.18em] text-black transition-transform hover:scale-[1.01] active:scale-[0.99] disabled:opacity-50"
        >
          {isLoading ? "Creating Room..." : "Create Game & Get Code"}
        </button>
      </div>
    </motion.form>
  );
}
