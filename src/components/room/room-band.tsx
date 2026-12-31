"use client";

import { motion, useReducedMotion } from "motion/react";
import { MoonStar } from "lucide-react";
import { BandButton } from "@/components/layout/band-button";
import { Button } from "@/components/ui/button";
import { plural } from "@/content/beats";

/** The band when there is nothing for you to press: what is happening, and what it is waiting for. */
export function BandNote({ children, detail }: { children: React.ReactNode; detail?: string }) {
  return (
    <div role="status" className="mb-band flex-1 flex-col gap-1.5 px-6 py-9 text-center">
      <p className="mb-display-sm text-2xl text-balance">{children}</p>
      {detail ? <p className="mb-caps text-sm opacity-75">{detail}</p> : null}
    </div>
  );
}

/** Every action is withdrawn while this phone is cut off, and this takes their place. */
export function CutOffBand({ online }: { online: boolean }) {
  return (
    <BandNote detail="Your seat and your secret are safe">{online ? "Reconnecting…" : "No signal"}</BandNote>
  );
}

/** The host's way into the next game, and everyone else's wait for it. */
export function StartBand({
  isHost,
  host,
  players,
  minPlayers,
  first,
  deal,
  again,
  onStart,
}: {
  isHost: boolean;
  host: string;
  players: number;
  minPlayers: number;
  first: boolean;
  deal: string;
  again: string;
  onStart: () => void;
}) {
  const missing = minPlayers - players;
  if (!isHost) {
    return (
      <BandNote detail={missing > 0 ? `Need ${plural(missing, "more player", "more players")}` : undefined}>
        {host} {first ? "deals when everyone's in" : "can start the next one"}
      </BandNote>
    );
  }
  return (
    <BandButton
      onClick={onStart}
      disabled={missing > 0}
      detail={missing > 0 ? `Round up ${plural(missing, "more player", "more players")}` : undefined}
    >
      {first ? deal : again}
    </BandButton>
  );
}

/**
 * Names whoever the game is stuck on because their phone has gone to sleep. Everyone sees it, so
 * somebody pokes them; the host also gets the way round them.
 */
export function SleeperStrip({
  names,
  rescue,
}: {
  names: string[];
  /** The host's way on, or null on everyone else's phone. */
  rescue: { label: string; detail: string; onClick: () => void } | null;
}) {
  const still = useReducedMotion();
  if (names.length === 0) return null;
  return (
    <motion.div
      role="status"
      className="relative flex items-center gap-3 border-t-[length:var(--rule-thin)] border-current bg-[var(--loud)] px-4 py-2.5 text-[var(--on-loud)]"
      initial={still ? false : { y: 24, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
    >
      <MoonStar className="size-5 shrink-0" strokeWidth={2.5} aria-hidden />
      <p className="min-w-0 flex-1 text-sm leading-snug font-bold">
        {names.length === 1 ? `${names[0]}'s phone is asleep.` : `${names.join(", ")}: phones asleep.`}{" "}
        <span className="font-semibold">{rescue ? rescue.detail : "Give them a poke."}</span>
      </p>
      {rescue ? (
        <Button variant="secondary" size="sm" onClick={rescue.onClick} className="shrink-0">
          {rescue.label}
        </Button>
      ) : null}
    </motion.div>
  );
}
