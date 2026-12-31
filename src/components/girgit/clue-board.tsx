"use client";

import { Check, PenLine } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { PlayerAvatar } from "@/components/room/player-avatar";
import type { Palette } from "@/lib/palettes";
import { cn } from "@/lib/utils";

/** One player's slip on the board. */
export type ClueSlip = {
  id: string;
  name: string;
  /** Null until the clues turn over, and for good if they ran out of time. */
  clue: string | null;
  you?: boolean;
  away?: boolean;
  /** A line under the clue: who voted for them, or their points. */
  note?: string;
  /** A tag in the corner: votes received, or points won at the reveal. */
  badge?: string | null;
  /** The Girgit, once revealed. */
  marked?: boolean;
  dim?: boolean;
  /** The name you have picked but not locked in. */
  selected?: boolean;
};

/**
 * Who has written, while the clues are still face down. A slip turns solid the moment its clue is
 * in, so the table can see who it is waiting for without seeing a word.
 */
export function WritingBoard({
  slips,
}: {
  slips: { id: string; name: string; written: boolean; away: boolean }[];
}) {
  return (
    <ul className="flex flex-wrap justify-center gap-1.5" aria-label="Who has written a clue">
      {slips.map((s) => (
        <li
          key={s.id}
          className={cn(
            "flex max-w-32 items-center gap-1.5 border-[length:var(--rule-thin)] px-2 py-1 text-sm font-bold",
            s.written
              ? "animate-punch border-[color:var(--loud)] bg-[var(--loud)] text-[var(--on-loud)]"
              : "border-dashed border-[color:var(--cw-secondary)]",
          )}
        >
          {s.written ? (
            <Check aria-label="Written" className="size-3.5 shrink-0" strokeWidth={3.5} />
          ) : (
            <PenLine aria-label={s.away ? "Away" : "Writing"} className="size-3.5 shrink-0 opacity-70" strokeWidth={2.5} />
          )}
          <span className="truncate">{s.name}</span>
        </li>
      ))}
    </ul>
  );
}

/**
 * The clues, one slip per player, two to a row so ten players still fit under the grid. They turn
 * over in order when the clues close. Slips are outlined where word tiles are filled, so a clue
 * never reads as one of the sixteen words. During the vote they become tap targets and take the
 * loud rule and hard shadow every tappable thing on the play surface has.
 */
export function ClueBoard({
  slips,
  palette,
  onSelect,
  disabledIds = [],
}: {
  slips: ClueSlip[];
  /** The screen's palette, which the faces are printed in. */
  palette: Palette;
  /** When present, slips become tap targets. */
  onSelect?: (playerId: string) => void;
  disabledIds?: string[];
}) {
  const still = useReducedMotion();
  return (
    <ul className="grid grid-cols-2 gap-2.5 [perspective:900px]">
      {slips.map((s, i) => {
        const selectable = Boolean(onSelect) && !disabledIds.includes(s.id);
        const Slip = selectable ? "button" : "div";
        const loud = s.marked || s.selected;
        return (
          <motion.li
            key={s.id}
            className={cn("flex", s.dim && "opacity-50")}
            initial={still ? false : { rotateX: -80, opacity: 0 }}
            animate={{ rotateX: 0, opacity: s.dim ? 0.5 : 1 }}
            transition={{ delay: i * 0.05, type: "spring", stiffness: 380, damping: 26 }}
          >
            <Slip
              {...(selectable
                ? { type: "button" as const, onClick: () => onSelect?.(s.id), "aria-pressed": Boolean(s.selected) }
                : {})}
              className={cn(
                "relative flex min-w-0 flex-1 flex-col items-start gap-1.5 bg-[var(--cw-base)] px-2.5 py-2 text-left",
                "border-[length:var(--rule-thin)]",
                loud ? "bg-[var(--loud)] text-[var(--on-loud)]" : null,
                s.clue || loud ? "border-[color:var(--cw-secondary)]" : "border-dashed border-[color:var(--cw-secondary)]",
                selectable &&
                "border-[color:var(--loud)] shadow-[3px_3px_0_var(--loud)] transition-transform active:translate-[3px] active:shadow-none",
                s.selected && "-translate-y-1 shadow-[4px_6px_0_var(--cw-highlight)]",
              )}
            >
              <span className="flex max-w-full items-center gap-1.5 pr-7 text-sm leading-none font-bold">
                <span aria-hidden className="size-6 shrink-0 overflow-hidden bg-[var(--loud)]">
                  <PlayerAvatar seed={s.name} palette={palette} className="size-full scale-125" />
                </span>
                <span className="truncate">{s.name}</span>
                {s.you ? <span className="opacity-70">you</span> : null}
                {s.away ? <span className="opacity-70">away</span> : null}
              </span>
              <span className={cn("mb-display-sm block max-w-full text-2xl leading-none break-words", !s.clue && "text-lg opacity-60")}>
                {s.clue ?? "Ran out of time"}
              </span>
              {s.note ? <span className="text-xs leading-tight font-bold opacity-85">{s.note}</span> : null}
              {s.badge ? (
                <span
                  className={cn(
                    "mb-display-sm absolute top-1.5 right-1.5 flex h-7 min-w-7 items-center justify-center px-1 text-lg tabular-nums",
                    loud ? "bg-[var(--on-loud)] text-[var(--loud)]" : "bg-[var(--loud)] text-[var(--on-loud)]",
                  )}
                >
                  {s.badge}
                </span>
              ) : null}
            </Slip>
          </motion.li>
        );
      })}
    </ul>
  );
}
