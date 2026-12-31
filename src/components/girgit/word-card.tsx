import { StitchBorder } from "@/components/stitch/stitch-border";
import { theme, type Palette } from "@/lib/palettes";
import { cn } from "@/lib/utils";

/**
 * Your word, face up. The Girgit's card is the same frame, the same size and the same ink, because
 * a neighbour who can tell the two apart from the corner of an eye has already won.
 */
export function WordCard({ word, palette, className }: { word: string | null; palette: Palette; className?: string }) {
  return (
    <div {...theme(palette, { flipped: true })} className={cn("mb-label @container aspect-[7/5] w-[min(21rem,86vw)] p-2.5", className)}>
      <div
        className="mb-label-field relative m-0 flex h-full flex-col items-center justify-center gap-3 px-6 text-center"
      >
        <StitchBorder className="inset-1.5" />
        <p className="mb-caps text-sm opacity-75">{word ? "The word is" : "No word for you"}</p>
        <p lang="en" className="mb-display mb-shadow text-[13cqw] leading-[0.95] text-balance break-words hyphens-auto">
          {word ?? "You're the Girgit"}
        </p>
        <p className="text-sm font-semibold">
          {word ? "Hint at it. Don't hand it over." : "Blend in. Sound like you know."}
        </p>
      </div>
    </div>
  );
}
