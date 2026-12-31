"use client";

import { useState } from "react";
import { Dices } from "lucide-react";
import { Button } from "@/components/ui/button";
import { QUESTIONS } from "@/content/tiktiki-copy";

/** A question for when your mind goes blank. Every phone has it, and no question fits only one place. */
export function QuestionPrompt() {
  const [at, setAt] = useState<number | null>(null);
  return (
    <div className="flex w-full flex-col items-center gap-2 text-center">
      {at === null ? null : (
        <p aria-live="polite" key={at} className="mb-display-sm animate-punch text-2xl text-balance text-[var(--cw-highlight)]">
          “{QUESTIONS[at]}”
        </p>
      )}
      <Button
        variant="tertiary"
        size="sm"
        onClick={() =>
          setAt((was) =>
            was === null
              ? Math.floor(Math.random() * QUESTIONS.length)
              : (was + 1 + Math.floor(Math.random() * (QUESTIONS.length - 1))) % QUESTIONS.length,
          )
        }
      >
        <Dices className="size-4" strokeWidth={2.5} aria-hidden />
        {at === null ? "Can't think of a question?" : "Another one"}
      </Button>
    </div>
  );
}
