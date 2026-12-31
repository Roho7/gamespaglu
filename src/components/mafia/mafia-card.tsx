"use client";

import { PaletteGrain } from "@/components/artwork/palette-grain";
import { DitheredPhoto } from "@/components/home/dithered-photo";
import { FATE_LABEL, ROLE_LABEL } from "@/components/mafia/mafia-rules";
import { RoleEmblem } from "@/components/mafia/role-emblem";
import { StitchBorder } from "@/components/stitch/stitch-border";
import { HOW_TO_PICK, ROLE_BRIEF, ROLE_PAST } from "@/content/mafia-copy";
import { ROLE_ART } from "@/content/role-art";
import { useImageReady } from "@/lib/hooks/use-image-ready";
import { theme, type Palette } from "@/lib/palettes";
import { cn } from "@/lib/utils";
import type { MafiaFate, MafiaYourRound } from "@shared/protocol";

type Props = { your: MafiaYourRound; nameOf: (id: string) => string; palette: Palette };

function Secrets({ your, nameOf }: Omit<Props, "palette">) {
  switch (your.role) {
    case "mafia":
      return (
        <div className="space-y-1">
          <p className="font-bold">
            {your.team.length ? `Your crew: ${your.team.map(nameOf).join(", ")}` : "Lone wolf. No crew, no witnesses."}
          </p>
          {your.teamPicks.map(({ playerId, targetId }) => (
            <p key={playerId}>
              {!targetId
                ? `${nameOf(playerId)} hasn't picked yet.`
                : targetId === your.pick
                  ? `You and ${nameOf(playerId)} both want ${nameOf(targetId)} gone. Done deal.`
                  : `${nameOf(playerId)} wants ${nameOf(targetId)} gone.`}
            </p>
          ))}
        </div>
      );
    case "doctor":
      return your.lastSave ? (
        <p className="font-bold">Last night you patched up {nameOf(your.lastSave)}. Spread the love tonight.</p>
      ) : null;
    case "villager":
      return null;
  }
}

function CardArt({ your, palette }: Omit<Props, "nameOf">) {
  const art = ROLE_ART[your.role];
  const ready = useImageReady(art);
  return (
    <div className="relative h-[36%] shrink-0 overflow-hidden border-b-[length:var(--rule-thin)] border-[color:var(--cw-secondary)]">
      {ready ? (
        <DitheredPhoto image={art} palette={palette} originY={0.15} className="absolute inset-0" />
      ) : (
        <>
          <PaletteGrain palette={palette} tone="field" className="absolute inset-0" />
          <RoleEmblem role={your.role} className="absolute inset-0 m-auto size-32" />
        </>
      )}
    </div>
  );
}

/** A Mafia card, face up: who you are, what to do with it, and what only you know. */
export function MafiaCard({
  your,
  nameOf,
  palette,
  night,
  fate,
  className = "w-[min(20rem,82vw)]",
}: Props & { night: boolean; fate: MafiaFate | null; className?: string }) {
  return (
    <div {...theme(palette, { flipped: true })} className={cn("mb-label aspect-[5/7] p-2.5", className)}>
      <div
        className="mb-label-field relative m-0 flex h-full flex-col overflow-hidden"
      >
        <CardArt your={your} palette={palette} />
        {fate ? (
          <p className="mb-display absolute inset-x-[-12%] top-[22%] z-20 -rotate-[8deg] border-y-[length:var(--rule)] border-[color:var(--on-loud)] bg-[var(--loud)] py-1 text-center text-6xl leading-none text-[var(--on-loud)] shadow-[0_6px_0_var(--shadow-ink)]">
            {FATE_LABEL[fate]}
          </p>
        ) : null}
        <div className="relative flex min-h-0 flex-1 flex-col gap-1.5 px-5 pt-4 pb-6 text-sm leading-snug">
          <StitchBorder className="inset-1.5" />
          <p className="mb-display mb-shadow mt-2 text-4xl leading-none">{ROLE_LABEL[your.role]}</p>
          <p>{your.alive ? ROLE_BRIEF[your.role] : ROLE_PAST[your.role]}</p>
          <Secrets your={your} nameOf={nameOf} />
          {night && your.alive ? (
            <p className="mb-caps mt-auto text-sm text-[var(--loud)]">{HOW_TO_PICK}</p>
          ) : null}
        </div>
      </div>
    </div>
  );
}
