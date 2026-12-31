"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Crown, Share2 } from "lucide-react";
import { PlayerAvatar } from "@/components/room/player-avatar";
import { Button } from "@/components/ui/button";
import type { Palette } from "@/lib/palettes";
import type { PublicPlayer } from "@shared/protocol";

/** Hands the invite to the phone's share sheet, or the clipboard. Says what happened, or null if the player backed out. */
async function sendInvite(code: string): Promise<string | null> {
  const url = `${window.location.origin}${window.location.pathname}?code=${code}`;
  try {
    if (navigator.share) {
      await navigator.share({ title: document.title, text: `Get in here. Room ${code}.`, url });
      return null;
    }
    await navigator.clipboard.writeText(url);
    return "Link copied. Send it to the table.";
  } catch (err) {
    return err instanceof DOMException && err.name === "AbortError" ? null : `Couldn't share it. The code is ${code}.`;
  }
}

/** The waiting room: the code to read out, the faces as they arrive, and the seats still empty. */
export function RoomLobby({
  code,
  players,
  minPlayers,
  maxPlayers,
  palette,
  invite = true,
  onToast,
  children,
}: {
  code: string;
  players: PublicPlayer[];
  minPlayers: number;
  maxPlayers: number;
  palette: Palette;
  /** Off where there is nobody to invite, as in the local room. */
  invite?: boolean;
  onToast: (message: string) => void;
  /** What the table will be dealt, or the host's settings. */
  children?: React.ReactNode;
}) {
  const still = useReducedMotion();
  const empty = Math.max(0, minPlayers - players.length);
  return (
    <div className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center gap-4 text-center">
      <div>
        <p className="mb-caps text-sm">Room code</p>
        <p className="mb-display mb-shadow pl-[0.12em] text-8xl tracking-[0.12em]">{code}</p>
      </div>
      {invite ? (
        <Button
          variant="tertiary"
          size="sm"
          onClick={() => void sendInvite(code).then((said) => (said ? onToast(said) : undefined))}
        >
          <Share2 className="size-4" strokeWidth={2.5} aria-hidden />
          Send the link
        </Button>
      ) : null}
      <ul className="flex flex-wrap justify-center gap-3 pt-2">
        <AnimatePresence>
          {players.map((p) => (
            <motion.li
              key={p.id}
              className="flex w-16 flex-col items-center gap-1"
              initial={still ? { opacity: 0 } : { opacity: 0, scale: 0.3, rotate: -20 }}
              animate={{ opacity: p.connected ? 1 : 0.5, scale: 1, rotate: 0 }}
              exit={{ opacity: 0, scale: still ? 1 : 0.3 }}
              transition={{ type: "spring", stiffness: 420, damping: 18 }}
            >
              <span className="relative size-14 border-[length:var(--rule-thin)] border-[color:var(--cw-secondary)] bg-[var(--loud)] shadow-[3px_3px_0_var(--shadow-ink)]">
                <span className="block size-full overflow-hidden">
                  <PlayerAvatar seed={p.name} palette={palette} className="size-full scale-125" />
                </span>
                {p.isHost ? (
                  <Crown
                    aria-label="Host"
                    className="absolute -top-3 -right-2 size-6 rotate-12 fill-[var(--cw-highlight)] text-[var(--on-loud)]"
                    strokeWidth={2}
                  />
                ) : null}
              </span>
              <span className="w-full truncate text-xs font-bold">{p.name}</span>
            </motion.li>
          ))}
        </AnimatePresence>
        {Array.from({ length: empty }, (_, i) => (
          <li key={`empty-${i}`} aria-hidden className="flex w-16 flex-col items-center gap-1 opacity-45">
            <span className="mb-display-sm grid size-14 place-items-center border-[length:var(--rule-thin)] border-dashed border-current text-2xl">?</span>
          </li>
        ))}
      </ul>
      <p className="mb-caps text-sm opacity-80">
        {players.length} in · {minPlayers} to {maxPlayers} play
      </p>
      {children}
    </div>
  );
}
