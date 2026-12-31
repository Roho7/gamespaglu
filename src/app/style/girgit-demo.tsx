"use client";

import { ClueBoard, type ClueSlip } from "@/components/girgit/clue-board";
import { GirgitGrid } from "@/components/girgit/girgit-grid";
import { paletteById } from "@/lib/palettes";

/** The grid as the caught Girgit sees it: every tile tappable. */
export function PickableGridDemo({ cells }: { cells: string[] }) {
  return <GirgitGrid cells={cells} onPick={() => {}} />;
}

/** The clue board during the vote: every slip but yours is tappable. */
export function VotingBoardDemo({ slips }: { slips: ClueSlip[] }) {
  return (
    <ClueBoard slips={slips} palette={paletteById("jungle")} onSelect={() => {}} disabledIds={["you"]} />
  );
}
