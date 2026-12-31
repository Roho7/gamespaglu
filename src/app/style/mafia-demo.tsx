"use client";

import { useCallback, useState } from "react";
import { MafiaCard } from "@/components/mafia/mafia-card";
import { DealScreen } from "@/components/room/deal-screen";
import { HoldToPeek } from "@/components/room/hold-to-peek";
import { PhaseCurtain, type CurtainBeat } from "@/components/room/phase-curtain";
import { SeatBoard, type SeatSlip } from "@/components/room/seat-board";
import { Button } from "@/components/ui/button";
import { mafiaBeats } from "@/content/mafia-copy";
import { paletteById } from "@/lib/palettes";
import type { MafiaYourRound } from "@shared/protocol";

const NAMES: Record<string, string> = { you: "Roho", asha: "Asha", bunty: "Bunty", chiku: "Chiku" };
const nameOf = (id: string) => NAMES[id] ?? "Someone";

/** The night as every living player sees it: the same seats, one of them chosen. */
export function NightSeatsDemo({ slips }: { slips: SeatSlip[] }) {
  const [chosen, setChosen] = useState("asha");
  return (
    <SeatBoard
      slips={slips.map((s) => ({ ...s, selected: s.id === chosen }))}
      palette={paletteById("cobalt")}
      onSelect={setChosen}
    />
  );
}

const BASE: MafiaYourRound = {
  role: "villager",
  alive: true,
  team: [],
  teamPicks: [],
  pick: null,
  vote: null,
  lastSave: null,
  whisper: null,
};

const cardFor = (role: "mafia" | "doctor" | "dead", className?: string) => {
  const your: MafiaYourRound =
    role === "mafia"
      ? { ...BASE, role, team: ["bunty"], teamPicks: [{ playerId: "bunty", targetId: "asha" }] }
      : role === "dead"
        ? { ...BASE, alive: false }
        : { ...BASE, role, lastSave: "chiku" };
  return (
    <MafiaCard
      your={your}
      nameOf={nameOf}
      palette={paletteById("cobalt")}
      night
      fate={role === "dead" ? "killed" : null}
      className={className}
    />
  );
};

/** The card for two different roles: the same button, the same frame. */
export function YourCardDemo({ role }: { role: "mafia" | "doctor" | "dead" }) {
  return (
    <HoldToPeek shape="tab" label="Your card">
      {cardFor(role)}
    </HoldToPeek>
  );
}

/** The deal: one card to turn over before the game starts. */
export function DealDemo() {
  const [dealt, setDealt] = useState(false);
  return (
    <>
      <Button onClick={() => setDealt(true)}>Deal me in</Button>
      {dealt ? (
        <DealScreen name="Roho" palette={paletteById("cobalt")} onDone={() => setDealt(false)}>
          {cardFor("mafia", "w-full")}
        </DealScreen>
      ) : null}
    </>
  );
}

const CURTAINS: { palette: "cobalt" | "cherry"; beat: (seed: string) => CurtainBeat }[] = [
  { palette: "cobalt", beat: mafiaBeats.night },
  { palette: "cherry", beat: (seed) => ({ ...mafiaBeats.morning(seed, { name: "Bunty", role: "doctor" }), faces: [{ name: "Bunty", stamp: "Whacked" }] }) },
  { palette: "cherry", beat: mafiaBeats.vote },
  {
    palette: "cherry",
    beat: (seed) => ({
      ...mafiaBeats.verdict(seed, { name: "Asha", role: "mafia" }),
      ballots: [
        { id: "you", name: "Roho", says: "Asha", loud: true },
        { id: "asha", name: "Asha", says: "Chiku" },
        { id: "chiku", name: "Chiku", says: "Asha", loud: true },
      ],
      faces: [{ name: "Asha", stamp: "Exiled" }],
    }),
  },
  { palette: "cherry", beat: (seed) => mafiaBeats.over(seed, "town") },
];

/** Raises each beat's curtain in turn, with a fresh seed every time, so the line changes. */
export function CurtainDemo() {
  const [shown, setShown] = useState<{ n: number; seed: string } | null>(null);
  const [count, setCount] = useState(0);
  const lift = useCallback(() => setShown(null), []);
  const pick = shown ? CURTAINS[shown.n % CURTAINS.length] : null;
  return (
    <>
      <Button
        onClick={() => {
          setShown({ n: count, seed: `demo:${count}` });
          setCount(count + 1);
        }}
      >
        Raise the next curtain
      </Button>
      <PhaseCurtain
        beat={shown && pick ? { ...pick.beat(shown.seed), id: shown.seed } : null}
        palette={paletteById(pick?.palette ?? "cobalt")}
        onDone={lift}
      />
    </>
  );
}
