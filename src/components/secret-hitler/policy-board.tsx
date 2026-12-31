"use client";

import { Eye, Search, Skull, Stamp, Trophy, UserRoundPlus, type LucideIcon } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { PARTY_PALETTE } from "@/components/secret-hitler/role-card";
import { POLICY_LABEL, POWER_LABEL, POWER_NEXT } from "@/content/secret-hitler-copy";
import { theme } from "@/lib/palettes";
import { cn } from "@/lib/utils";
import {
  CHAOS_AT,
  FASCIST_BOARDS,
  FASCIST_TO_WIN,
  HITLER_ZONE,
  LIBERAL_TO_WIN,
  VETO_AT,
  type ShBoard,
  type ShParty,
  type ShPower,
} from "@shared/protocol";

const POWER_ICON: Record<ShPower, LucideIcon> = {
  investigate: Search,
  "special-election": UserRoundPlus,
  peek: Eye,
  execute: Skull,
};

function Slot({ filled, icon: Icon, label }: { filled: boolean; icon?: LucideIcon; label: string }) {
  const still = useReducedMotion();
  return (
    <li
      aria-label={label}
      className="relative flex h-11 min-w-0 items-center justify-center border-[length:var(--rule-thin)] border-dashed border-[var(--cw-shadow)]"
    >
      {Icon ? <Icon className="size-5" strokeWidth={2.5} aria-hidden /> : null}
      <AnimatePresence initial={false}>
        {filled ? (
          <motion.span
            aria-hidden
            className="absolute inset-[-2px] flex items-center justify-center bg-[var(--cw-shadow)] text-[var(--cw-base)] shadow-[2px_2px_0_var(--cw-highlight)]"
            initial={still ? { opacity: 0 } : { opacity: 0, scale: 3, rotate: -20 }}
            animate={{ opacity: 1, scale: 1, rotate: 0 }}
            transition={{ type: "spring", stiffness: 380, damping: 24, delay: still ? 0 : 0.2 }}
          >
            <Stamp className="size-5" strokeWidth={2.5} />
          </motion.span>
        ) : null}
      </AnimatePresence>
    </li>
  );
}

function Track({
  party,
  count,
  goal,
  children,
  detail,
}: {
  party: ShParty;
  count: number;
  goal: number;
  children: React.ReactNode;
  detail?: string;
}) {
  return (
    <section {...theme(PARTY_PALETTE[party])} className="bg-[var(--cw-base)] px-2.5 pt-2 pb-2.5 text-[var(--cw-shadow)]">
      <header className="mb-1.5 flex items-baseline justify-between gap-2">
        <h3 className="mb-display-sm text-xl leading-none">{POLICY_LABEL[party]}</h3>
        <p className="mb-display-sm text-lg leading-none tabular-nums">
          {count} of {goal}
        </p>
      </header>
      {children}
      {detail ? <p className="mt-1.5 text-xs leading-tight font-bold">{detail}</p> : null}
    </section>
  );
}

/** The two policy tracks, the failed-election count and the deck, small enough to sit above the seats. */
export function PolicyBoard({
  board,
  liberal,
  fascist,
  tracker,
  deckCount,
  discardCount,
}: {
  board: ShBoard;
  liberal: number;
  fascist: number;
  tracker: number;
  deckCount: number;
  discardCount: number;
}) {
  const powers = FASCIST_BOARDS[board];
  const next = powers[fascist];
  const warnings = [
    next ? `${POWER_NEXT[next]}.` : null,
    fascist >= HITLER_ZONE ? "Elect Hitler Chancellor now and it's over." : null,
    fascist >= VETO_AT ? "Chancellors can ask for a veto." : null,
  ].filter(Boolean);
  return (
    <section className="space-y-2" aria-label="Policy board">
      <Track party="liberal" count={liberal} goal={LIBERAL_TO_WIN}>
        <ol className="grid grid-cols-5 gap-1.5">
          {Array.from({ length: LIBERAL_TO_WIN }, (_, i) => {
            const win = i === LIBERAL_TO_WIN - 1;
            return <Slot key={i} filled={i < liberal} icon={win ? Trophy : undefined} label={i < liberal ? "Enacted" : win ? "Liberals win" : "Empty"} />;
          })}
        </ol>
      </Track>
      <Track party="fascist" count={fascist} goal={FASCIST_TO_WIN} detail={warnings.join(" ") || undefined}>
        <ol className="grid grid-cols-6 gap-1.5">
          {Array.from({ length: FASCIST_TO_WIN }, (_, i) => {
            const power = powers[i] ?? null;
            const win = i === FASCIST_TO_WIN - 1;
            return (
              <Slot
                key={i}
                filled={i < fascist}
                icon={win ? Trophy : power ? POWER_ICON[power] : undefined}
                label={i < fascist ? "Enacted" : win ? "Fascists win" : power ? POWER_LABEL[power] : "Empty"}
              />
            );
          })}
        </ol>
      </Track>
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-sm font-bold">
        <div className="flex items-center gap-2">
          <span>Failed votes</span>
          <ol className="flex gap-1" aria-label={`${tracker} of ${CHAOS_AT} failed elections`}>
            {Array.from({ length: CHAOS_AT }, (_, i) => (
              <li
                key={i}
                className={cn("size-4 border-[length:var(--rule-thin)] border-current transition-colors", i < tracker && "bg-[var(--loud)]")}
              />
            ))}
          </ol>
          {tracker === CHAOS_AT - 1 ? <span className="text-[var(--cw-highlight)]">One more is chaos</span> : null}
        </div>
        <span className="tabular-nums opacity-80">
          {deckCount} to draw · {discardCount} binned
        </span>
      </div>
    </section>
  );
}
