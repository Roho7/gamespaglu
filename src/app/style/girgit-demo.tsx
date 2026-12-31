"use client";

import { useState } from "react";
import { ClueBoard, type ClueSlip } from "@/components/girgit/clue-board";
import { ClueForm } from "@/components/girgit/clue-form";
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

/** Writing a clue, with no clock running. */
export function ClueFormDemo() {
  const [clue, setClue] = useState("");
  return <ClueForm clue={clue} onChange={setClue} deadlineAt={null} onSend={async () => true} />;
}
