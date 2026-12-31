import { beatFrom as beat, type Beat, type Pools } from "@/content/beats";
import type { TiktikiEnding } from "@shared/protocol";

type GuessEnding = Exclude<TiktikiEnding, "bold" | "fled">;

const DEAL: Pools = {
  titles: ["Where are we?", "Look around", "Somebody's listening", "Walls have ears", "Act like you belong"],
  lines: [
    "Starting from {name}, ask someone about the place.",
    "{name} is the first to ask. Ask someone about the place.",
  ],
};

const TRIAL: Pools = {
  titles: ["Accused!", "J'accuse!", "Somebody is sus!", "Hmm...."],
  lines: [
    "{accuser} thinks {accused} is the Tiktiki.",
    "{accuser} has put {accused} on trial.",
    "{accused} has been accused by {accuser}.",
  ],
};

const ACQUITTED: Pools = {
  titles: ["Not guilty", "Case dismissed", "{accused} walks", "Not today"],
  lines: [
    "It had to be unanimous. {noes} said innocent.",
    "{noes} said innocent, so {accused} stays. Back to the questions.",
  ],
};

const BOLTED: Pools = {
  titles: ["The accused walked out", "Trial's off", "Gone before the verdict"],
  lines: ["They left mid-trial, and they weren't the Tiktiki. Back to the questions."],
};

const UNMASKED: Record<GuessEnding, Pools> = {
  caught: {
    titles: ["Gotcha, {tiktiki}", "Caught on the wall", "Lizard spotted", "Busted"],
    lines: [
      "{tiktiki} was the Tiktiki. Name the place and they still win.",
      "{tiktiki} is the Tiktiki. One guess at the place could still steal it.",
    ],
  },
  framed: {
    titles: ["Wrong lizard", "Oops", "Innocent!", "Framed"],
    lines: [
      "{accused} was innocent. {tiktiki} was the Tiktiki all along.",
      "You convicted {accused}. {tiktiki} is laughing.",
    ],
  },
  clock: {
    titles: ["Time's up", "Out of time", "The clock wins"],
    lines: [
      "Nobody caught {tiktiki}. They were the Tiktiki all along.",
      "{tiktiki} was the Tiktiki, and lasted the whole round.",
    ],
  },
};

const OVER = {
  town: {
    titles: ["The table wins", "Squashed", "Off the wall", "Lizard down"],
    lines: ["{tiktiki} guessed {guess}. We were at {place}."],
  },
  escaped: {
    titles: ["The Tiktiki wins", "Clean getaway", "Smooth criminal"],
    lines: ["{tiktiki} was the Tiktiki, and guessed {guess}. We were at {place}."],
  },
  bold: {
    titles: ["Outrageous", "Mic drop", "The audacity"],
    lines: ["{tiktiki} was the Tiktiki, stood up mid-round and said {guess}. Dead right."],
  },
  blown: {
    titles: ["Too soon", "Bold. Wrong", "Cover blown"],
    lines: ["{tiktiki} was the Tiktiki and called {guess}. We were at {place}."],
  },
  fled: {
    titles: ["Tail dropped", "Gone up the wall", "They bolted"],
    lines: ["{tiktiki} was the Tiktiki and left the room. We were at {place}. A point each."],
  },
  aborted: { titles: ["Round called off", "Everybody go home"], lines: ["Nobody scores."] },
};

export const tiktikiBeats = {
  deal: (seed: string, name: string): Beat => beat(DEAL, seed, { name }),
  trial: (seed: string, accuser: string, accused: string) => beat(TRIAL, seed, { accuser, accused }),
  acquitted: (seed: string, accused: string, noes: string) => beat(ACQUITTED, seed, { accused, noes }),
  bolted: (seed: string) => beat(BOLTED, seed),
  unmasked: (seed: string, ending: GuessEnding, tiktiki: string, accused: string) =>
    beat(UNMASKED[ending], seed, { tiktiki, accused }),
  over: (seed: string, result: keyof typeof OVER, slots: Record<string, string>) => beat(OVER[result], seed, slots),
};

/** The marquee during questioning. The same on every phone. */
export const ASK_RULE = "Whoever answers asks next. No asking back.";

/** For when somebody's mind goes blank. Every one works in every place, so asking it gives nothing away. */
export const QUESTIONS = [
  "What did you wear to come here?",
  "How long is the queue usually?",
  "Would you bring your mother here?",
  "What does it smell like right now?",
  "Who here is being paid to be here?",
  "What's the worst thing you could drop here?",
  "Is it louder than you expected?",
  "Would you come here on a first date?",
  "What's on the floor?",
  "How did you get in?",
  "When did you last come here, honestly?",
  "What would get us thrown out?",
  "Do you need to book?",
  "Can I sit down anywhere?",
  "What time does it get busy?",
  "Would a small child enjoy this?",
  "What would you steal from here?",
  "What are you supposed to do with your hands?",
  "Is anybody here having a bad day?",
  "How much money have you spent here?",
  "What's above us?",
  "Would you eat here?",
  "Could you fall asleep here?",
  "What happens if the power goes out?",
] as const;

/** What an innocent player sees for trying to blow a cover they don't have. Nobody else is told. */
export const NOT_A_LIZARD = "You already know where we are. Smooth, though.";

export const TIKTIKI_LABEL = "You're the Tiktiki";
