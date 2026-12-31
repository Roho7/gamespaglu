import { Award as Rosette } from "lucide-react";
import { PlayerAvatar } from "@/components/room/player-avatar";
import type { Palette } from "@/lib/palettes";

/** The end-of-game prizes: whose they are, and what they did to deserve it. */
export function AwardList({
  awards,
  palette,
}: {
  awards: { title: string; name: string; why: string }[];
  palette: Palette;
}) {
  if (awards.length === 0) return null;
  return (
    <ul className="space-y-2">
      {awards.map((a) => (
        <li
          key={a.title}
          className="flex items-center gap-3 border-[length:var(--rule-thin)] border-dashed border-[color:var(--cw-secondary)] bg-[var(--cw-primary)] p-2"
        >
          <span aria-hidden className="size-12 shrink-0 overflow-hidden bg-[var(--loud)]">
            <PlayerAvatar seed={a.name} palette={palette} className="size-full scale-125" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="mb-display-sm block text-xl leading-none text-[var(--cw-highlight)]">{a.title}</span>
            <span className="block text-sm leading-snug font-semibold">
              {a.name}. {a.why}
            </span>
          </span>
          <Rosette className="size-6 shrink-0 text-[var(--cw-highlight)]" strokeWidth={2} aria-hidden />
        </li>
      ))}
    </ul>
  );
}
