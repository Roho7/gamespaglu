"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { PlayerAvatar } from "@/components/room/player-avatar";
import type { Palette } from "@/lib/palettes";
import { cn } from "@/lib/utils";

function Office({ title, name, palette, delay = 0 }: { title: string; name: string | null; palette: Palette; delay?: number }) {
  const still = useReducedMotion();
  return (
    <div className="flex min-w-0 flex-1 flex-col items-center gap-1.5 text-center">
      <p className="mb-caps text-sm text-[var(--cw-highlight)]">{title}</p>
      <div
        className={cn(
          "relative size-20 border-[length:var(--rule-thin)]",
          name ? "border-[color:var(--cw-highlight)]" : "border-dashed border-[color:var(--cw-secondary)]",
        )}
      >
        <AnimatePresence mode="popLayout">
          {name ? (
            <motion.span
              key={name}
              className="absolute inset-0 block overflow-hidden bg-[var(--loud)] shadow-[4px_4px_0_var(--shadow-ink)]"
              initial={still ? { opacity: 0 } : { opacity: 0, y: -60, rotate: -12 }}
              animate={{ opacity: 1, y: 0, rotate: 0 }}
              exit={{ opacity: 0, y: still ? 0 : 40 }}
              transition={{ type: "spring", stiffness: 340, damping: 22, delay }}
            >
              <PlayerAvatar seed={name} palette={palette} className="size-full scale-125" />
            </motion.span>
          ) : (
            <motion.span
              key="empty"
              className="mb-display-sm absolute inset-0 grid place-items-center text-4xl opacity-60"
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.6 }}
              exit={{ opacity: 0 }}
            >
              ?
            </motion.span>
          )}
        </AnimatePresence>
      </div>
      <p className="mb-display-sm w-full truncate text-2xl leading-none">{name ?? "Nobody yet"}</p>
    </div>
  );
}

/** The government being argued about: who is President, and who they want beside them. */
export function Ticket({
  president,
  chancellor,
  elected,
  palette,
}: {
  president: string;
  chancellor: string | null;
  /** The vote has passed, so the nominee is the Chancellor. */
  elected: boolean;
  palette: Palette;
}) {
  return (
    <section
      aria-label="The government"
      className="flex items-center gap-2 border-[length:var(--rule-thin)] border-[color:var(--cw-secondary)] bg-[var(--cw-primary)] px-3 py-3 shadow-[4px_4px_0_var(--shadow-ink)]"
    >
      <Office title="President" name={president} palette={palette} />
      <span aria-hidden className="mb-display text-5xl">&amp;</span>
      <Office title={elected ? "Chancellor" : chancellor ? "Nominee" : "Chancellor"} name={chancellor} palette={palette} delay={0.05} />
    </section>
  );
}
