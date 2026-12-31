"use client";

import { useState } from "react";
import { EyeOff } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { PARTY_PALETTE } from "@/components/secret-hitler/party-palette";
import { StitchBorder } from "@/components/stitch/stitch-border";
import { POLICY_LABEL } from "@/content/secret-hitler-copy";
import { theme } from "@/lib/palettes";
import { blip } from "@/lib/sound-and-haptics";
import { cn } from "@/lib/utils";
import type { Policy } from "@shared/protocol";

function PolicyTile({
  policy,
  up,
  index,
  selected,
  onTap,
}: {
  policy: Policy;
  up: boolean;
  index: number;
  selected: boolean;
  onTap?: () => void;
}) {
  const still = useReducedMotion();
  const side = "absolute inset-0 flex flex-col items-center justify-center gap-1 border-[length:var(--rule-thin)] [backface-visibility:hidden]";
  return (
    <button
      type="button"
      aria-pressed={up && onTap ? selected : undefined}
      aria-label={up ? `${POLICY_LABEL[policy]} policy` : "Turn your policies over"}
      onClick={onTap}
      className={cn(
        "relative aspect-[3/4] min-w-0 flex-1 transition-transform duration-150 [perspective:700px]",
        selected && "-translate-y-3",
        !onTap && "cursor-default",
      )}
    >
      <motion.span
        className="absolute inset-0 block [transform-style:preserve-3d]"
        initial={false}
        animate={{ rotateY: up ? 180 : 0 }}
        transition={still ? { duration: 0 } : { type: "spring", stiffness: 260, damping: 24, delay: index * 0.08 }}
      >
        <span className={cn(side, "border-[color:var(--on-loud)] bg-[var(--loud)] text-[var(--on-loud)]")}>
          <StitchBorder variant="field" className="inset-1.5" />
          <span className="mb-display-sm text-xl">Policy</span>
        </span>
        <span
          {...theme(PARTY_PALETTE[policy])}
          className={cn(
            side,
            "[transform:rotateY(180deg)] border-[var(--cw-shadow)] bg-[var(--cw-base)] text-[var(--cw-shadow)]",
            selected ? "shadow-[4px_10px_0_var(--shadow-ink)] outline-[length:var(--rule)] outline-[var(--cw-highlight)]" : "shadow-[4px_4px_0_var(--shadow-ink)]",
          )}
        >
          {up ? <span className="mb-display-sm text-[clamp(1.2rem,6vw,1.8rem)] leading-none">{POLICY_LABEL[policy]}</span> : null}
        </span>
      </motion.span>
    </button>
  );
}

/**
 * The policies in your hand, dealt face down so nobody reads them over your shoulder. A tap turns
 * them all over; after that a tap picks one, if there is one to pick. Key it by turn.
 */
export function PolicyHand({
  policies,
  chosen,
  onChoose,
  note,
}: {
  policies: Policy[];
  chosen?: number | null;
  /** Absent when they are only yours to look at. */
  onChoose?: (index: number) => void;
  /** What the order or the choice means, shown once they are face up. */
  note: string;
}) {
  const [up, setUp] = useState(false);
  return (
    <section className="space-y-3">
      <div className="mx-auto flex max-w-sm gap-3 pt-3">
        {policies.map((policy, i) => (
          <PolicyTile
            key={i}
            policy={policy}
            up={up}
            index={i}
            selected={up && chosen === i}
            onTap={
              up
                ? onChoose && (() => onChoose(i))
                : () => {
                    blip();
                    setUp(true);
                  }
            }
          />
        ))}
      </div>
      <div className="flex items-center justify-center gap-3 text-center text-sm font-bold">
        <p>{up ? note : "Cup your phone, then tap to turn them over."}</p>
        {up ? (
          <button type="button" onClick={() => setUp(false)} className="flex shrink-0 items-center gap-1.5 p-2 underline decoration-2">
            <EyeOff className="size-4" strokeWidth={2.5} aria-hidden />
            Hide
          </button>
        ) : null}
      </div>
    </section>
  );
}
