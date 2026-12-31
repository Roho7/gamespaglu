"use client";

import { motion, useReducedMotion } from "motion/react";
import { PlayerAvatar } from "@/components/room/player-avatar";
import type { Palette } from "@/lib/palettes";
import { cn } from "@/lib/utils";

export type SeatSlip = {
  id: string;
  name: string;
  you?: boolean;
  away?: boolean;
  out?: boolean;
  /** Struck across the face of someone who is out. */
  stamp?: string;
  note?: string;
  badge?: string | null;
  selected?: boolean;
  open?: boolean;
  abstain?: boolean;
};

const TILT = ["-rotate-[0.6deg]", "rotate-[0.5deg]", "rotate-[0.3deg]", "-rotate-[0.4deg]"];

/** Everyone at the table, two to a row. Seats you can pick take the loud rule and lift when chosen. */
export function SeatBoard({
  slips,
  palette,
  onSelect,
}: {
  slips: SeatSlip[];
  /** The screen's palette, which the faces are printed in. */
  palette: Palette;
  onSelect?: (id: string) => void;
}) {
  const still = useReducedMotion();
  return (
    <ul className="grid grid-cols-2 gap-3">
      {slips.map((s, i) => {
        const tappable = Boolean(onSelect && s.open);
        const Seat = tappable ? "button" : "div";
        const tags = [s.you ? "you" : null, s.away ? "away" : null, s.note ?? null].filter(Boolean).join(" · ");
        return (
          <motion.li
            key={s.id}
            className={cn("flex", s.abstain && "col-span-2", !s.abstain && TILT[i % TILT.length])}
            initial={still ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.03, type: "spring", stiffness: 420, damping: 30 }}
          >
            <Seat
              {...(tappable ? { type: "button" as const, onClick: () => onSelect?.(s.id) } : {})}
              aria-pressed={tappable ? Boolean(s.selected) : undefined}
              className={cn(
                "relative flex min-w-0 flex-1 items-center gap-2.5 p-1.5 pr-2.5 text-left transition-[transform,box-shadow] duration-150",
                "border-[length:var(--rule-thin)] border-[color:var(--cw-secondary)] bg-[var(--cw-primary)] shadow-[4px_4px_0_var(--shadow-ink)]",
                s.abstain && "justify-center border-dashed bg-transparent py-3 shadow-none",
                tappable && "border-[color:var(--loud)] active:translate-[3px] active:shadow-[1px_1px_0_var(--shadow-ink)]",
                s.selected &&
                "-translate-y-1 border-[color:var(--cw-secondary)] bg-[var(--cw-highlight)] text-[var(--on-loud)] shadow-[5px_7px_0_var(--shadow-ink)]",
                s.out && "translate-y-0.5 shadow-none",
              )}
            >
              {s.abstain ? null : (
                <span aria-hidden className="relative size-12 shrink-0">
                  <span
                    className={cn(
                      "block size-full overflow-hidden bg-[var(--loud)]",
                      s.out && "opacity-50",
                      s.selected && "border-[length:var(--rule-thin)] border-[color:var(--shadow-ink)]",
                    )}
                  >
                    <PlayerAvatar seed={s.name} palette={palette} className="size-full scale-125" />
                  </span>
                  {s.stamp ? (
                    <span className="mb-display-sm pointer-events-none absolute inset-x-[-8%] top-1/2 -translate-y-1/2 -rotate-[12deg] bg-destructive py-0.5 text-center text-sm leading-none whitespace-nowrap text-destructive-foreground">
                      {s.stamp}
                    </span>
                  ) : null}
                </span>
              )}
              <span className={cn("flex min-w-0 flex-col gap-0.5", s.out && "opacity-70")}>
                <span className={cn("mb-display-sm truncate text-2xl leading-none", s.out && "line-through decoration-2")}>
                  {s.name}
                </span>
                {tags ? <span className="text-xs leading-tight font-bold text-balance opacity-85">{tags}</span> : null}
              </span>
              {s.badge ? (
                <span
                  className={cn(
                    "mb-display-sm absolute -top-2 -right-2 flex h-7 min-w-7 items-center justify-center px-1 text-lg tabular-nums shadow-[2px_2px_0_var(--shadow-ink)]",
                    s.selected ? "bg-[var(--on-loud)] text-[var(--loud)]" : "bg-[var(--loud)] text-[var(--on-loud)]",
                  )}
                >
                  {s.badge}
                </span>
              ) : null}
            </Seat>
          </motion.li>
        );
      })}
    </ul>
  );
}
