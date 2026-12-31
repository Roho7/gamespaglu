"use client";

import { StitchBorder } from "@/components/stitch/stitch-border";
import { POLICY_LABEL, ROLE_BRIEF, ROLE_LABEL, ROLE_PAST } from "@/content/secret-hitler-copy";
import { theme } from "@/lib/palettes";
import { cn } from "@/lib/utils";
import { partyOf, type ShYourRound } from "@shared/protocol";

/** The ink each party is printed in, everywhere it appears. */
export const PARTY_PALETTE = { liberal: "cobalt", fascist: "cherry" } as const;

function Knowledge({ your, nameOf }: { your: ShYourRound; nameOf: (id: string) => string }) {
  const team = your.knows.filter((k) => k.role === "fascist").map((k) => nameOf(k.playerId));
  const hitler = your.knows.find((k) => k.role === "hitler");
  return (
    <div className="space-y-1 font-bold">
      {your.role === "fascist" ? (
        <>
          {hitler ? <p>Hitler is {nameOf(hitler.playerId)}.</p> : null}
          {team.length ? <p>Your fellow Fascists: {team.join(", ")}.</p> : null}
        </>
      ) : null}
      {your.role === "hitler" ? (
        <p>{team.length ? `Your Fascist: ${team.join(", ")}.` : "You don't know who your Fascists are. They know you."}</p>
      ) : null}
      {your.investigations.map((i) => (
        <p key={i.playerId}>
          You checked {nameOf(i.playerId)}: {POLICY_LABEL[i.party]} party.
        </p>
      ))}
    </div>
  );
}

/**
 * A Secret Role card, face up: who you are, what winning looks like, and what your night showed
 * you. The frame is the same whatever is on it, so a neighbour learns nothing from its size.
 */
export function RoleCard({
  your,
  nameOf,
  className = "w-[min(20rem,82vw)]",
}: {
  your: ShYourRound;
  nameOf: (id: string) => string;
  className?: string;
}) {
  const party = partyOf(your.role);
  return (
    <div {...theme(PARTY_PALETTE[party])} className={cn("mb-label aspect-[5/7] p-2.5", className)}>
      <div className="mb-label-field relative m-0 flex h-full flex-col gap-2.5 overflow-hidden px-6 pt-7 pb-8 text-sm leading-snug">
        <StitchBorder className="inset-1.5" />
        <p className="mb-caps text-sm opacity-80">Your secret role</p>
        <p className="mb-display mb-shadow text-6xl leading-none">{ROLE_LABEL[your.role]}</p>
        <p className="mb-caps text-sm">{POLICY_LABEL[party]} party</p>
        <p className="font-semibold">{your.alive ? ROLE_BRIEF[your.role] : ROLE_PAST[your.role]}</p>
        <Knowledge your={your} nameOf={nameOf} />
      </div>
    </div>
  );
}
