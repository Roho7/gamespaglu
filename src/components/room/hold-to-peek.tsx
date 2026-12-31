"use client";

import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Eye } from "lucide-react";
import { blip } from "@/lib/sound-and-haptics";
import { cn } from "@/lib/utils";

/**
 * Handlers for a control that shows a secret only while it is held, by finger or by keyboard. A
 * phone that loses focus lets go, so a card is never left face up.
 */
export function useHold(onPeek?: () => void) {
  const [held, setHeld] = useState(false);
  const release = () => setHeld(false);
  const press = () => {
    setHeld(true);
    blip();
    onPeek?.();
  };
  const isKey = (key: string) => key === " " || key === "Enter";
  return {
    held,
    handlers: {
      onPointerDown: (e: React.PointerEvent<HTMLElement>) => {
        press();
        e.currentTarget.setPointerCapture(e.pointerId);
      },
      onPointerUp: release,
      onPointerCancel: release,
      onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
      onKeyDown: (e: React.KeyboardEvent) => {
        if (!isKey(e.key) || e.repeat) return;
        e.preventDefault();
        press();
      },
      onKeyUp: (e: React.KeyboardEvent) => {
        if (isKey(e.key)) release();
      },
      onBlur: release,
    },
  };
}

const SHAPES = {
  tab: {
    button:
      "h-40 w-12 flex-col gap-2 shadow-[-4px_4px_0_var(--shadow-ink)] active:-translate-x-1",
    inset: "inset-1.5",
    icon: "size-5",
    words: "rotate-180 [writing-mode:vertical-rl]",
    from: 160,
  },
  card: {
    button:
      "aspect-[5/7] w-36 flex-col gap-3 shadow-[6px_6px_0_var(--shadow-ink)] active:translate-[3px] active:shadow-[2px_2px_0_var(--shadow-ink)]",
    inset: "inset-2",
    icon: "size-8",
    words: "",
    from: 0,
  },
  bar: {
    button:
      "h-12 w-full shrink-0 gap-3 shadow-[0_4px_0_var(--shadow-ink)] active:translate-y-[2px] active:shadow-none",
    inset: "inset-1",
    icon: "size-5",
    words: "",
    from: 0,
  },
} as const;

/**
 * The one secret on a play surface. Hold to see your card, let go to hide it. Every phone shows the
 * same button and the card opens in the same frame whatever is on it, so a neighbour watching learns
 * nothing. `tab` hangs off the screen's edge; `card` sits in the middle
 * of it; `bar` runs across it under something bigger.
 */
export function HoldToPeek({
  shape,
  label,
  children,
  className,
}: {
  shape: keyof typeof SHAPES;
  label: string;
  /** The card, face up. */
  children: React.ReactNode;
  className?: string;
}) {
  const { held, handlers } = useHold();
  const still = useReducedMotion();
  const s = SHAPES[shape];

  return (
    <>
      <button
        type="button"
        aria-label="Hold to peek at your card"
        className={cn(
          "relative flex touch-none items-center justify-center bg-[var(--loud)] text-[var(--on-loud)] transition-transform select-none",
          s.button,
          className,
        )}
        {...handlers}
      >
        <span aria-hidden className={cn("absolute border border-dashed border-current opacity-70", s.inset)} />
        <Eye className={s.icon} strokeWidth={2.5} aria-hidden />
        <span className={cn("mb-caps text-sm", s.words)}>{held ? "Let go" : label}</span>
      </button>

      <AnimatePresence>
        {held ? (
          <motion.div
            key="card"
            aria-live="polite"
            className="pointer-events-none fixed inset-0 z-40 flex items-center justify-center bg-[color-mix(in_srgb,var(--ground)_80%,transparent)] [perspective:1000px]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
          >
            <motion.div
              initial={still ? { opacity: 0 } : { opacity: 0, rotateY: -110, x: s.from, scale: 0.8 }}
              animate={{ opacity: 1, rotateY: 0, x: 0, scale: 1 }}
              exit={still ? { opacity: 0 } : { opacity: 0, rotateY: 80, x: s.from, scale: 0.85 }}
              transition={{ type: "spring", stiffness: 420, damping: 30 }}
            >
              {children}
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </>
  );
}
