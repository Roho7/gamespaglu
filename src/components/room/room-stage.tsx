"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { PaletteGrain } from "@/components/artwork/palette-grain";
import { PageCorners } from "@/components/layout/page-corners";
import { SideDrawer } from "@/components/layout/side-drawer";
import { PhaseCurtain, type CurtainBeat } from "@/components/room/phase-curtain";
import { RematchCountdown } from "@/components/room/rematch-countdown";
import { TapToast } from "@/components/room/tap-toast";
import { useOnline } from "@/lib/hooks/use-online";
import { usePersisted } from "@/lib/hooks/use-persisted";
import type { RoomHandle } from "@/lib/hooks/use-room";
import { useWakeLock } from "@/lib/hooks/use-wake-lock";
import { theme, type Palette } from "@/lib/palettes";
import { primeAudio, yourTurn } from "@/lib/sound-and-haptics";
import { cn } from "@/lib/utils";
import type { Done, GameId, PublicPlayer, Result } from "@shared/protocol";

const TOAST_MS = 2600;

/** Everything a room screen does that isn't its game: toasts, sending moves, and knowing it is cut off. */
export function useRoomStage<G extends GameId>(room: RoomHandle<G>, reconnecting: boolean) {
  const [toast, setToast] = useState<string | null>(null);
  const online = useOnline();

  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(null), TOAST_MS);
    return () => clearTimeout(id);
  }, [toast]);

  const tell = useCallback(async (reply: Promise<Result<Done>>, done?: string) => {
    primeAudio();
    const r = await reply;
    if (!r.ok) setToast(r.error.message);
    else if (done) setToast(done);
    return r.ok;
  }, []);

  return useMemo(
    () => ({ toast, setToast, tell, online, cutOff: !online || reconnecting, start: () => void tell(room.start()) }),
    [toast, tell, online, reconnecting, room],
  );
}

/** True until this player has looked at the card dealt to them in `deal`. Survives a reload. */
export function useFreshDeal(game: GameId, deal: string | null) {
  const [seen, setSeen] = usePersisted<string>(`${game}:dealt`, "");
  return { fresh: deal !== null && seen !== deal, done: () => setSeen(deal ?? "") };
}

/** A nudge on the one phone the table has just started waiting for. */
export function useTurnNudge(turn: string | null) {
  useEffect(() => {
    if (turn) yourTurn();
  }, [turn]);
}

/**
 * The play surface every room game is staged on: the grain, the corners, the field, the strip for
 * sleepers and the band, with the curtain and the rematch countdown over the top. It keeps the
 * screen awake, because a phone that locks itself is a player the whole table waits for.
 */
export function RoomStage({
  title,
  palette,
  players,
  startsAt,
  toast,
  beat,
  onLift,
  rules,
  corners,
  menu,
  backdrop,
  overlay,
  strip,
  band,
  fieldClassName,
  children,
}: {
  title: string;
  palette: Palette;
  players: PublicPlayer[];
  startsAt: number | null;
  toast: string | null;
  beat: (CurtainBeat & { id: string }) | null;
  onLift: () => void;
  rules: React.ReactNode;
  corners?: React.ReactNode;
  menu: React.ReactNode;
  /** Replaces the grain, for a lobby with a photo behind it. */
  backdrop?: React.ReactNode;
  /** Pinned over the field: the card tab. */
  overlay?: React.ReactNode;
  strip?: React.ReactNode;
  band: React.ReactNode;
  fieldClassName?: string;
  children: React.ReactNode;
}) {
  useWakeLock(true);
  return (
    <div {...theme(palette)} className="mb-stage flex h-dvh flex-col">
      <TapToast message={toast} />
      <RematchCountdown key={startsAt ?? "idle"} startsAt={startsAt} palette={palette} />
      <PhaseCurtain beat={beat} palette={palette} onDone={onLift} />
      <div className="mb-label mb-label-bleed min-h-0 flex-1">
        {backdrop ?? <PaletteGrain palette={palette} tone="ink" className="absolute inset-0" />}
        <div {...theme(palette, { flipped: true })} className="mb-label-field relative flex min-h-0 flex-1 flex-col">
          <h1 className="sr-only">{title}</h1>
          <PageCorners
            room={players}
            extra={
              <>
                <SideDrawer label="How to play" icon="?" title="How to play" className="mb-square-btn mb-display-sm text-2xl">
                  {rules}
                </SideDrawer>
                {corners}
                {menu}
              </>
            }
          />
          {overlay}
          <div className={cn("relative flex min-h-0 flex-1 flex-col overflow-x-hidden overflow-y-auto px-5 pt-16 pb-6 sm:px-8", fieldClassName)}>
            {children}
          </div>
        </div>
        {strip}
        <div className="relative flex">{band}</div>
      </div>
    </div>
  );
}

/** The headline of a play surface: what to do now, in one line. */
export function StageHeader({ when, title, children }: { when: string; title: string; children?: React.ReactNode }) {
  return (
    <header className="space-y-1.5 text-center">
      <p className="mb-caps text-sm opacity-60">{when}</p>
      <h2 className="mb-display mb-shadow text-4xl leading-none text-balance">{title}</h2>
      {children ? <p className="text-sm font-semibold text-balance opacity-90">{children}</p> : null}
    </header>
  );
}
