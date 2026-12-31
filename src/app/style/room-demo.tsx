"use client";

import { RoomMenu } from "@/components/room/room-menu";

const PLAYERS = ["Asha", "Bunty"].map((name, seat) => ({
  id: name,
  name,
  seat,
  connected: true,
  isHost: seat === 0,
  score: 0,
}));

/** The host's room menu mid-game, behind its square button. */
export function RoomMenuDemo() {
  return (
    <RoomMenu
      code="DEMO"
      players={PLAYERS}
      you="Asha"
      isHost
      live
      callOff="Ends this round. Nobody scores."
      kickCost="The round carries on without them."
      leaveCost="The round carries on without you."
      onAbort={() => {}}
      onKick={() => {}}
      onLeave={() => {}}
    />
  );
}
