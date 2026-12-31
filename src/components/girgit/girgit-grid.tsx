"use client";

import { cn } from "@/lib/utils";

/** Past this, a word only fits a quarter of a phone in the smaller size. */
const LONG_WORD = 9;

/**
 * The 4x4 grid. This is the board, and the only board — nothing goes on the
 * table.
 *
 * Cells are solid tiles in the dark ink with the pop ink as type, set in the
 * condensed display face so long words fit four across. Only a tile you can
 * tap (the caught Girgit's guess) gets the loud rule and hard shadow. `compact`
 * makes room for the clues once the table is reading those instead.
 *
 * Nothing here ever marks the secret. A highlighted cell is legible by POSITION
 * from across a table — you do not even have to read it — so the secret is
 * shown only in the hold-to-peek card. `markIndex` is for the reveal, once
 * there is no secret left to keep.
 */
export function GirgitGrid({
  cells,
  onPick,
  markIndex,
  guessIndex,
  pickedIndex,
  compact,
  disabled,
}: {
  cells: string[];
  onPick?: (index: number) => void;
  markIndex?: number | null;
  guessIndex?: number | null;
  /** The tile the Girgit has picked but not called. */
  pickedIndex?: number | null;
  compact?: boolean;
  disabled?: boolean;
}) {
  const pickable = Boolean(onPick) && !disabled;

  return (
    <div lang="en" className={cn("grid grid-cols-4", compact ? "gap-1.5" : "gap-2")}>
      {cells.map((word, i) => {
        const marked = markIndex === i || pickedIndex === i;
        const guessed = guessIndex === i && guessIndex !== markIndex;
        return (
          <button
            key={`${word}-${i}`}
            type="button"
            disabled={!pickable}
            aria-label={pickable ? `Guess ${word}` : undefined}
            aria-pressed={pickable ? pickedIndex === i : undefined}
            onClick={() => onPick?.(i)}
            className={cn(
              "mb-display-sm flex items-center justify-center px-1",
              compact ? "min-h-10 py-1" : "min-h-14 py-1.5",
              "border-[length:var(--rule-thin)] text-center leading-[1.05]",
              compact || word.split(/[\s-]/).some((w) => w.length > LONG_WORD) ? "text-sm" : "text-base",
              "break-words hyphens-auto transition-transform",
              marked
                ? "border-[color:var(--loud)] bg-[var(--loud)] text-[var(--on-loud)]"
                : guessed
                  ? "border-dashed border-[color:var(--cw-shadow)] bg-transparent text-[var(--cw-shadow)] line-through"
                  : "border-[color:var(--cw-secondary)] bg-[var(--cw-primary)] text-[var(--cw-highlight)]",
              pickable &&
              !marked &&
              "border-[color:var(--loud)] shadow-[3px_3px_0_var(--loud)] active:translate-[3px] active:shadow-none",
              !pickable && "cursor-default",
            )}
          >
            {word}
          </button>
        );
      })}
    </div>
  );
}
