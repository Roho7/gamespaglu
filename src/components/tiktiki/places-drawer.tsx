"use client";

import { useState } from "react";
import { MapPinned, X } from "lucide-react";
import { BandButton } from "@/components/layout/band-button";
import { PlaceList } from "@/components/tiktiki/place-list";
import { Chip } from "@/components/ui/controls";
import { Drawer, DrawerClose, DrawerContent, DrawerTitle, DrawerTrigger } from "@/components/ui/drawer";
import { placeName, type PlaceId } from "@shared/protocol";

/**
 * The twelve places this round, behind a corner button. Crossing one out stays on this phone, so
 * you can rule places out as the questions go round. The Tiktiki can also call the place from here
 * mid-round, and every phone offers the same button so opening the drawer gives nobody away. Key it
 * by round so a new deal starts clean.
 */
export function PlacesDrawer({
  places,
  onCall,
}: {
  places: PlaceId[];
  /** Absent once the round is past the point where the place can be called. */
  onCall?: (id: PlaceId) => void;
}) {
  const [open, setOpen] = useState(false);
  const [crossed, setCrossed] = useState<ReadonlySet<PlaceId>>(new Set());
  const [calling, setCalling] = useState(false);
  const [picked, setPicked] = useState<PlaceId | null>(null);
  const bold = calling && Boolean(onCall);
  const toggle = (id: PlaceId) =>
    setCrossed((prev) => {
      const next = new Set(prev);
      if (!next.delete(id)) next.add(id);
      return next;
    });

  return (
    <Drawer open={open} onOpenChange={setOpen} swipeDirection="down">
      <DrawerTrigger aria-label="The places" className="mb-square-btn">
        <MapPinned className="size-5" strokeWidth={2.5} aria-hidden />
      </DrawerTrigger>
      <DrawerContent
        className="mx-auto flex w-full max-w-2xl flex-col border-[length:var(--rule)] border-[var(--ground-ink)] bg-[var(--ground)] text-[var(--ground-ink)]"
        style={{ ["--drawer-content-height" as string]: "86vh" }}
      >
        <div className="flex items-center justify-between gap-3 px-4 pt-4 pb-2">
          <DrawerTitle className="mb-display-sm text-2xl text-[var(--ground-ink)]">We&apos;re at one of these</DrawerTitle>
          <DrawerClose aria-label="Close the places" className="mb-square-btn">
            <X className="size-5" strokeWidth={3} aria-hidden />
          </DrawerClose>
        </div>
        {onCall ? (
          <div className="flex flex-wrap gap-2 px-4 pb-2 text-sm">
            <Chip active={!calling} onClick={() => setCalling(false)}>
              Cross off
            </Chip>
            <Chip active={calling} onClick={() => setCalling(true)}>
              Blow my cover
            </Chip>
          </div>
        ) : null}
        <p className="px-4 pb-3 text-sm font-semibold opacity-80">
          {bold
            ? "For the Tiktiki, feeling brave: name the place now. Right is 5 points. Wrong is a point to everyone else."
            : "Tap a place to cross it off. Only you see your notes."}
        </p>
        <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-6">
          <PlaceList
            places={places}
            crossed={crossed}
            selected={bold ? picked : null}
            onTap={bold ? setPicked : toggle}
          />
        </div>
        {bold ? (
          <div className="mb-band relative flex">
            <BandButton
              onClick={() => {
                if (!picked) return;
                setOpen(false);
                setCalling(false);
                onCall?.(picked);
              }}
              disabled={!picked}
              detail={picked ? "This ends the round" : "Tap a place first"}
            >
              {picked ? placeName(picked) : "Call it"}
            </BandButton>
          </div>
        ) : null}
      </DrawerContent>
    </Drawer>
  );
}
