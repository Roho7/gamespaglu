"use client";

import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { PaletteGrain } from "@/components/artwork/palette-grain";
import { PlayerAvatar } from "@/components/room/player-avatar";
import type { Beat } from "@/content/beats";
import { theme, type Palette } from "@/lib/palettes";
import { blip } from "@/lib/sound-and-haptics";
import { cn } from "@/lib/utils";

const HOLD_MS = 2800;
const LEAD_MS = 500;
const SLIP_MS = 260;
const SLIPS_MS = 2000;
const slipGap = (count: number) => Math.min(SLIP_MS, SLIPS_MS / count);
const FADE_S = 0.35;

/** One ballot, turned over in front of everyone before the result. */
export type CurtainBallot = { id: string; name: string; says: string; loud?: boolean };

export type CurtainBeat = Beat & {
  /** Read out one at a time, before the title lands. */
  ballots?: CurtainBallot[];
  /** Whose moment this is. Their faces drop in over the title. */
  faces?: { name: string; stamp?: string }[];
  /** The sound, played as the title lands. */
  cue?: () => void;
  /** Prints this one curtain in another palette. */
  palette?: Palette;
};

/**
 * Raises a curtain each time `moment` changes, and never for the moment a phone arrives in, so
 * reopening the page mid-game goes straight to the board.
 */
export function useCurtain(moment: string | null) {
  const [seen, setSeen] = useState(moment);
  const [raised, setRaised] = useState<string | null>(null);
  if (moment !== seen) {
    setSeen(moment);
    setRaised(moment);
  }
  const lift = useCallback(() => setRaised(null), []);
  return { raised: raised !== null && raised === moment, lift };
}

function Ballots({ ballots, still }: { ballots: CurtainBallot[]; still: boolean | null }) {
  return (
    <span className="grid w-full max-w-sm grid-cols-2 gap-2">
      {ballots.map((b, i) => (
        <motion.span
          key={b.id}
          className={cn(
            "flex min-w-0 flex-col items-start gap-0.5 border-[length:var(--rule-thin)] border-[color:var(--loud)] px-2.5 py-1.5 text-left",
            b.loud ? "bg-[var(--loud)] text-[var(--on-loud)]" : "bg-[var(--cw-primary)]",
          )}
          initial={still ? false : { opacity: 0, rotateX: -90, scale: 1.15 }}
          animate={{ opacity: 1, rotateX: 0, scale: 1 }}
          transition={{ delay: (LEAD_MS + i * slipGap(ballots.length)) / 1000, type: "spring", stiffness: 520, damping: 26 }}
        >
          <span className="mb-caps w-full truncate text-sm opacity-80">{b.name}</span>
          <span className="mb-display-sm w-full truncate text-xl leading-none">{b.says}</span>
        </motion.span>
      ))}
    </span>
  );
}

/**
 * The title card between beats of the game. A vote is read out ballot by ballot first; then the
 * faces drop in, the title pushes slowly towards you, and the card fades out over the screen it was
 * announcing. Every phone raises it at the same moment with the same words. A tap lifts it early.
 */
export function PhaseCurtain({
  beat,
  palette: page,
  onDone,
}: {
  beat: (CurtainBeat & { id: string }) | null;
  palette: Palette;
  onDone: () => void;
}) {
  const still = useReducedMotion();
  const palette = beat?.palette ?? page;
  const raised = beat?.id ?? null;
  const count = beat?.ballots?.length ?? 0;
  const lead = count && !still ? LEAD_MS * 2 + count * slipGap(count) : 0;
  const hold = lead + HOLD_MS + (still && count ? HOLD_MS : 0);
  const cue = beat?.cue;

  useEffect(() => {
    if (!raised) return;
    const slips = lead ? Array.from({ length: count }, (_, i) => setTimeout(blip, LEAD_MS + i * slipGap(count))) : [];
    const timers = [...slips, setTimeout(() => cue?.(), lead), setTimeout(onDone, hold)];
    return () => timers.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [raised, onDone]);

  const at = lead / 1000;
  return (
    <AnimatePresence>
      {beat ? (
        <motion.button
          key={beat.id}
          type="button"
          aria-live="assertive"
          onClick={onDone}
          {...theme(palette)}
          className="mb-label mb-label-bleed fixed inset-0 z-50 m-0 overflow-hidden"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: FADE_S }}
        >
          <PaletteGrain palette={palette} tone="ink" className="absolute inset-0" />
          <span
            {...theme(palette, { flipped: true })}
            className="mb-label-field relative flex flex-col items-center justify-center gap-5 px-6 text-center"
          >
            {beat.ballots?.length ? <Ballots ballots={beat.ballots} still={still} /> : null}
            {beat.faces?.length ? (
              <span className="flex max-w-sm flex-wrap justify-center gap-3">
                {beat.faces.map((f, i) => (
                  <motion.span
                    key={f.name}
                    className={cn(
                      "relative block border-[length:var(--rule-thin)] border-[color:var(--cw-highlight)] bg-[var(--loud)] shadow-[5px_5px_0_var(--shadow-ink)]",
                      beat.faces!.length > 2 ? "size-16" : "size-28",
                    )}
                    initial={still ? { opacity: 0 } : { opacity: 0, y: -260, rotate: i % 2 ? 24 : -24 }}
                    animate={{ opacity: 1, y: 0, rotate: i % 2 ? 2 : -2 }}
                    transition={{ delay: at + i * 0.09, type: "spring", stiffness: 260, damping: 17 }}
                  >
                    <span className="block size-full overflow-hidden">
                      <PlayerAvatar seed={f.name} palette={palette} className="size-full scale-125" />
                    </span>
                    {f.stamp ? (
                      <motion.span
                        className="mb-display-sm absolute inset-x-[-14%] top-[55%] block bg-destructive py-1 text-2xl leading-none text-destructive-foreground"
                        initial={still ? { opacity: 0, rotate: -10 } : { opacity: 0, scale: 2.6, rotate: -28 }}
                        animate={{ opacity: 1, scale: 1, rotate: -10 }}
                        transition={{ delay: at + 0.55, type: "spring", stiffness: 480, damping: 22 }}
                      >
                        {f.stamp}
                      </motion.span>
                    ) : null}
                  </motion.span>
                ))}
              </span>
            ) : null}
            <motion.span
              className="mb-display mb-shadow relative block text-6xl leading-[0.95] text-balance"
              initial={{ opacity: 0, scale: still ? 1 : 0.7 }}
              animate={{ opacity: 1, scale: still ? 1 : 1.06 }}
              transition={{
                opacity: { duration: FADE_S, delay: at },
                scale: { duration: HOLD_MS / 1000, delay: at, ease: [0.16, 1, 0.3, 1] },
              }}
            >
              {beat.title}
            </motion.span>
            <motion.span
              className="relative block max-w-xs text-base font-semibold text-balance"
              initial={{ opacity: 0, y: still ? 0 : 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: FADE_S, delay: at + FADE_S }}
            >
              {beat.line}
            </motion.span>
          </span>
        </motion.button>
      ) : null}
    </AnimatePresence>
  );
}
