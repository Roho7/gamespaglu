"use client";

import { PaletteGrain } from "@/components/artwork/palette-grain";
import { DitheredPhoto } from "@/components/home/dithered-photo";
import { TIKTIKI_ART, placeArt } from "@/content/place-art";
import { TIKTIKI_LABEL } from "@/content/tiktiki-copy";
import { useImageReady } from "@/lib/hooks/use-image-ready";
import { theme, type Palette } from "@/lib/palettes";
import { cn } from "@/lib/utils";
import { placeName, type PlaceId } from "@shared/protocol";

/** Null is the Tiktiki's card. */
export type CardFace = PlaceId | null;

function CardPhoto({ face, palette }: { face: CardFace; palette: Palette }) {
  const art = face ? placeArt(face) : TIKTIKI_ART;
  const ready = useImageReady(art);
  return ready ? (
    <DitheredPhoto image={art} palette={palette} grain={1} steps={4} className="absolute inset-0" />
  ) : (
    <PaletteGrain palette={palette} tone="field" className="absolute inset-0" />
  );
}

/** A card face: the picture takes 80%, the name sits in the band under it. */
export function PlaceCardFace({ face, palette, className }: { face: CardFace; palette: Palette; className?: string }) {
  return (
    <div className={cn("mb-label @container aspect-[5/7] p-2.5", className)}>
      <div
        {...theme(palette, { flipped: true })}
        className="mb-label-field relative m-0 flex h-full flex-col overflow-hidden"
      >
        <div className="relative h-[80%] shrink-0 overflow-hidden border-b-[length:var(--rule-thin)] border-[color:var(--cw-secondary)]">
          <CardPhoto face={face} palette={palette} />
        </div>
        <div className="relative flex flex-1 items-center justify-center px-4 text-center">
          <p className="mb-display mb-shadow text-[15cqw] leading-[0.95] text-balance">{face ? placeName(face) : TIKTIKI_LABEL}</p>
        </div>
      </div>
    </div>
  );
}
