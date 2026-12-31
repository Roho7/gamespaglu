"use client";

import { useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { Eye } from "lucide-react";
import { PaletteGrain } from "@/components/artwork/palette-grain";
import { BandButton } from "@/components/layout/band-button";
import { useHold } from "@/components/room/hold-to-peek";
import { StitchBorder } from "@/components/stitch/stitch-border";
import { theme, type Palette } from "@/lib/palettes";
import { cn } from "@/lib/utils";

/**
 * The deal: one face-down card, before the game asks anything of you. Hold it to turn it over; the
 * way on unlocks once you have looked. Nobody waits for you to finish, and every phone runs the same
 * steps whatever it was dealt.
 */
export function DealScreen({
  name,
  palette,
  children,
  onDone,
}: {
  name: string;
  palette: Palette;
  /** The card, face up. It must fill an `aspect-[5/7]` frame. */
  children: React.ReactNode;
  onDone: () => void;
}) {
  const [looked, setLooked] = useState(false);
  const { held, handlers } = useHold(() => setLooked(true));
  const still = useReducedMotion();
  const side = "absolute inset-0 [backface-visibility:hidden]";

  return (
    <div {...theme(palette)} className="mb-label mb-label-bleed fixed inset-0 z-40">
      <PaletteGrain palette={palette} tone="ink" className="absolute inset-0" />
      <div
        {...theme(palette, { flipped: true })}
        className="mb-label-field relative flex flex-col items-center justify-center gap-6 px-6 text-center"
      >
        <header className="space-y-1.5">
          <p className="mb-caps text-sm opacity-70">Dealt to {name}</p>
          <h2 className="mb-display mb-shadow text-5xl leading-none">For your eyes only</h2>
        </header>
        <motion.button
          type="button"
          aria-label="Hold to turn your card over"
          className="relative aspect-[5/7] w-[min(19rem,72vw,42dvh)] touch-none select-none [perspective:1200px]"
          initial={still ? { opacity: 0 } : { opacity: 0, y: -420, rotate: -14 }}
          animate={{ opacity: 1, y: 0, rotate: 0 }}
          transition={{ type: "spring", stiffness: 210, damping: 22 }}
          {...(handlers as object)}
        >
          <motion.span
            className="absolute inset-0 block [transform-style:preserve-3d]"
            animate={{ rotateY: held ? 180 : 0 }}
            transition={still ? { duration: 0 } : { type: "spring", stiffness: 320, damping: 28 }}
          >
            <span
              className={cn(
                side,
                "flex flex-col items-center justify-center gap-4 bg-[var(--loud)] text-[var(--on-loud)] shadow-[8px_8px_0_var(--shadow-ink)]",
              )}
            >
              <StitchBorder dithered className="inset-3" />
              <Eye className="size-12" strokeWidth={2.25} aria-hidden />
              <span className="mb-display-sm text-3xl">Hold to look</span>
            </span>
            <span aria-hidden={!held} className={cn(side, "block text-left [transform:rotateY(180deg)]")}>
              {held ? children : null}
            </span>
          </motion.span>
        </motion.button>
        <p className="max-w-xs text-sm font-semibold opacity-85">
          {looked ? "Forgot already? Hold it again. Then poker face." : "Cup your phone. Your neighbours are nosy."}
        </p>
      </div>
      <div className="relative flex">
        <BandButton onClick={onDone} disabled={!looked} detail={looked ? "Your card stays one tap away" : "Look at your card first"}>
          Got it
        </BandButton>
      </div>
    </div>
  );
}
