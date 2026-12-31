import { beatFrom, type Beat, type Pools } from "@/content/beats";
import { whimsy } from "@/lib/whimsy";
import type { GirgitOutcome } from "@shared/protocol";

const CLUES_UP: Pools = {
  titles: ["Clues on the table", "Pens down", "Somebody's bluffing", "Read the room"],
  lines: ["One of these was written by someone with no idea.", "One of these is a very confident guess."],
};

const VOTE: Pools = {
  titles: ["Who's the Girgit?", "Point fingers", "Name names", "Time to vote"],
  lines: ["Pick whoever wrote the clue that could mean anything."],
};

const DEAD_HEAT: Pools = {
  titles: ["Dead heat", "You're all suspects", "Useless"],
  lines: ["Everyone's tied, so everyone votes again. Tie twice and the Girgit walks."],
};

const SPLIT: Pools = {
  titles: ["It's a tie", "Split decision", "Tiebreaker"],
  lines: ["Switch to one of the tied, or stand by your vote. Tie again and the Girgit walks."],
};

const CAUGHT: Pools = {
  titles: ["Got you, {girgit}", "Caught mid-change", "Wrong colour, {girgit}"],
  lines: ["{girgit} is the Girgit. One guess at the word could still save them."],
};

type Ending = Exclude<GirgitOutcome, "girgit-escaped"> | "framed" | "tied";

const ENDINGS: Record<Ending, Pools> = {
  framed: {
    titles: ["Wrong one", "Oops", "{accused} was innocent"],
    lines: ["You voted out {accused}. {girgit} was the Girgit, and watched you do it."],
  },
  tied: {
    titles: ["The Girgit walks", "Nobody could agree", "Slipped away"],
    lines: ["No majority, no catch. {girgit} was the Girgit."],
  },
  "girgit-guessed": {
    titles: ["Stolen", "Worked it out", "Unbelievable"],
    lines: ["Caught, but {girgit} guessed it anyway: {word}."],
  },
  "girgit-caught": {
    titles: ["Caught cold", "The table wins", "Nowhere to hide"],
    lines: ["{girgit} was the Girgit and had no idea. It was {word}."],
  },
  "girgit-fled": {
    titles: ["The Girgit legged it", "Ran for the trees"],
    lines: ["{girgit} was the Girgit and left the room. It was {word}."],
  },
  aborted: { titles: ["Round called off"], lines: ["Nobody scores. The Girgit keeps their secret."] },
};

export const girgitBeats = {
  cluesUp: (seed: string): Beat => beatFrom(CLUES_UP, seed),
  vote: (seed: string, revote: "dead-heat" | "split" | null) =>
    beatFrom(revote === "dead-heat" ? DEAD_HEAT : revote === "split" ? SPLIT : VOTE, seed),
  caught: (seed: string, girgit: string) => beatFrom(CAUGHT, seed, { girgit }),
  over: (seed: string, ending: Ending, slots: Record<string, string>) => beatFrom(ENDINGS[ending], seed, slots),
};

const OPENERS = [
  "{name} goes first. Why “{clue}”?",
  "Start with {name}. What did “{clue}” mean?",
  "{name}, explain “{clue}” to the class.",
];

/** Who the table grills first, and about what. The same on every phone, so nobody chose it. */
export function opener(seed: string, clues: { name: string; clue: string }[]): string | null {
  if (clues.length === 0) return null;
  const { name, clue } = whimsy(clues, `${seed}:opener`);
  return whimsy(OPENERS, `${seed}:line`).replace("{name}", name).replace("{clue}", clue);
}
