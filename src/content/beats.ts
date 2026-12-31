import { fill, whimsy } from "@/lib/whimsy";

/** One beat of a game, as the curtain and the headline print it. */
export type Beat = { title: string; line: string };

export type Pools = { titles: readonly string[]; lines: readonly string[] };

/** Every phone passes the same seed for the same moment, so the table reads the same joke at once. */
export const beatFrom = (pools: Pools, seed: string, slots: Record<string, string> = {}): Beat => ({
  title: fill(whimsy(pools.titles, `${seed}:title`), slots),
  line: fill(whimsy(pools.lines, `${seed}:line`), slots),
});

export const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** "Asha", "Asha and Bunty", "Asha, Bunty and Chiku". */
export const listOf = (names: string[], nobody = "Nobody") =>
  names.length <= 1 ? (names[0] ?? nobody) : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;
