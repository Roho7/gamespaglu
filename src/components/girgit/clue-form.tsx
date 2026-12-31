"use client";

import { useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MAX_CLUE_LENGTH } from "@shared/protocol";

const LAST_CALL_MS = 900;

/**
 * Where you write your clue. Whatever is typed when the clock runs down is sent for you, so nobody
 * is skipped with a clue sitting in the box. The page keeps the draft, so a dropped signal cannot lose it.
 */
export function ClueForm({
  clue,
  onChange,
  deadlineAt,
  onSend,
}: {
  clue: string;
  onChange: (clue: string) => void;
  deadlineAt: number | null;
  onSend: (word: string) => Promise<boolean>;
}) {
  const draft = useRef("");
  const send = useRef(onSend);

  useEffect(() => {
    draft.current = clue.trim();
    send.current = onSend;
  }, [clue, onSend]);

  useEffect(() => {
    if (!deadlineAt) return;
    const id = setTimeout(() => {
      if (draft.current) void send.current(draft.current);
    }, Math.max(0, deadlineAt - Date.now() - LAST_CALL_MS));
    return () => clearTimeout(id);
  }, [deadlineAt]);

  return (
    <form
      className="flex w-full max-w-sm items-center gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        if (clue.trim()) void onSend(clue.trim());
      }}
    >
      <Input
        value={clue}
        maxLength={MAX_CLUE_LENGTH}
        onChange={(e) => onChange(e.target.value)}
        placeholder="One or two words"
        aria-label="Your clue"
        autoComplete="off"
        enterKeyHint="send"
        className="flex-1"
      />
      <Button type="submit" disabled={!clue.trim()}>
        Send
      </Button>
    </form>
  );
}
