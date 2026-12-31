"use client";

import { useState } from "react";
import { Settings } from "lucide-react";
import { SideDrawer } from "@/components/layout/side-drawer";
import { Button } from "@/components/ui/button";
import type { PublicPlayer } from "@shared/protocol";

/** A button that asks once before it does something the table can't take back. */
export function ConfirmButton({
  children,
  ask,
  yes,
  onConfirm,
  variant = "secondary",
}: {
  children: React.ReactNode;
  ask: string;
  yes: string;
  onConfirm: () => void;
  variant?: "secondary" | "tertiary";
}) {
  const [asking, setAsking] = useState(false);
  if (!asking) {
    return (
      <Button variant={variant} size="sm" onClick={() => setAsking(true)}>
        {children}
      </Button>
    );
  }
  return (
    <div role="alertdialog" aria-label={ask} className="w-full space-y-2 border-[length:var(--rule-thin)] border-dashed border-current p-3">
      <p className="text-sm font-bold">{ask}</p>
      <div className="flex flex-wrap gap-2">
        <Button
          size="sm"
          onClick={() => {
            setAsking(false);
            onConfirm();
          }}
        >
          {yes}
        </Button>
        <Button variant="tertiary" size="sm" onClick={() => setAsking(false)}>
          Never mind
        </Button>
      </div>
    </div>
  );
}

/** One host power in the room drawer: the button, and what it does to everyone. */
export function MenuAction({ label, detail, onClick }: { label: string; detail: string; onClick: () => void }) {
  return (
    <div className="space-y-1.5">
      <Button variant="secondary" size="sm" onClick={onClick}>
        {label}
      </Button>
      <p className="text-sm opacity-70">{detail}</p>
    </div>
  );
}

/**
 * The gear drawer every room game shares: the game's own settings, then ending the round, showing
 * someone the door, and leaving. Anything that would cost the table a game asks first.
 */
export function RoomMenu({
  code,
  players,
  you,
  isHost,
  live,
  callOff,
  kickCost,
  leaveCost,
  onAbort,
  onKick,
  onLeave,
  children,
}: {
  code: string;
  players: PublicPlayer[];
  you: string;
  isHost: boolean;
  /** A game is running, so ending it or walking out costs something. */
  live: boolean;
  callOff: string;
  /** What removing someone does to a running game. */
  kickCost: string;
  /** What leaving does to a running game. */
  leaveCost: string;
  onAbort: () => void;
  onKick: (player: PublicPlayer) => void;
  onLeave: () => void;
  children?: React.ReactNode;
}) {
  const others = players.filter((p) => p.id !== you);
  return (
    <SideDrawer
      label="Room"
      icon={<Settings className="size-5" strokeWidth={2.5} aria-hidden />}
      title={`Room ${code}`}
      className="mb-square-btn"
    >
      {children}
      {isHost && live ? (
        <div className="space-y-1.5">
          <ConfirmButton ask={`Call it off? ${callOff}`} yes="Call it off" onConfirm={onAbort}>
            Call it off
          </ConfirmButton>
          <p className="text-sm opacity-70">{callOff}</p>
        </div>
      ) : null}
      {isHost && others.length ? (
        <div className="space-y-2">
          <p className="mb-caps text-sm opacity-60">Show someone the door</p>
          <div className="flex flex-wrap gap-2">
            {others.map((p) => (
              <ConfirmButton
                key={p.id}
                variant="tertiary"
                ask={live ? `Remove ${p.name}? ${kickCost}` : `Remove ${p.name} from the room?`}
                yes={`Remove ${p.name}`}
                onConfirm={() => onKick(p)}
              >
                {p.name}
              </ConfirmButton>
            ))}
          </div>
          <p className="text-sm opacity-70">For someone who has actually gone home. {live ? kickCost : ""}</p>
        </div>
      ) : null}
      {live ? (
        <ConfirmButton variant="tertiary" ask={`Leave mid-game? ${leaveCost}`} yes="Leave" onConfirm={onLeave}>
          Leave the room
        </ConfirmButton>
      ) : (
        <Button variant="tertiary" size="sm" onClick={onLeave}>
          Leave the room
        </Button>
      )}
    </SideDrawer>
  );
}
