"use client";

import { useHydrated } from "@/lib/hooks/use-persisted";
import { isRoomCode, normaliseCode } from "@shared/protocol";

/** The room code an invite link carries in `?code=`, once the page is running. */
export function useInviteCode(): string | null {
  const hydrated = useHydrated();
  if (!hydrated) return null;
  const code = normaliseCode(new URLSearchParams(window.location.search).get("code") ?? "");
  return isRoomCode(code) ? code : null;
}
