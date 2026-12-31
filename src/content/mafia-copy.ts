import { beatFrom as beat, type Beat, type Pools } from "@/content/beats";
import type { MafiaOutcome, MafiaRole } from "@shared/protocol";

const AS_A: Record<MafiaRole, string> = {
  mafia: "Mafia",
  doctor: "the Doctor",
  villager: "a humble Villager",
};

const DEALT: Pools = {
  titles: ["Welcome to town", "New in town?", "A lovely, quiet town"],
  lines: ["Somebody here is not who they say they are. Look at your card."],
};

const NIGHT: Pools = {
  titles: ["Night falls", "Lights out", "The town sleeps", "Something stirs", "Shhh", "After hours"],
  lines: [
    "Everyone picks someone. Act natural.",
    "Phones out, poker faces on.",
    "The streets are quiet. Too quiet.",
    "Somebody at this table is up to no good tonight.",
    "Don't look at your neighbour's screen.",
    "Choose wisely.",
  ],
};

const DEATH: Pools = {
  titles: [
    "{name} sleeps with the fishes",
    "{name} got whacked",
    "RIP {name}",
    "{name} didn't make it",
    "{name} has been taken out",
    "Goodnight, {name}",
  ],
  lines: [
    "They were {role}. Somebody here knows exactly why.",
    "Turns out they were {role}. Pour one out.",
    "They were {role}. Look around. Who's sweating?",
    "They were {role}. The Mafia send their regards.",
  ],
};

const QUIET: Pools = {
  titles: ["Everyone woke up", "Not today, Mafia", "A quiet night", "All alive, somehow"],
  lines: [
    "Either the Doctor is a genius or the Mafia couldn't agree on dinner.",
    "Nobody died. Suspicious, honestly.",
    "The Doctor earned their fees tonight. Or did they?",
    "Not a scratch on anyone. Someone's luck is running out.",
  ],
};

const VOTE: Pools = {
  titles: ["Time to vote", "Point fingers", "Court is in session", "Judgement day", "Who's it gonna be?"],
  lines: [
    "Pick who goes. Or bottle it and pick No one.",
    "Votes are secret until they very much aren't.",
    "One name. No take-backs.",
    "Choose the face that looks most guilty.",
  ],
};

const EXILED = [
  "{name} was exiled",
  "{name} got thrown out",
  "{name} is barred",
  "{name} has been cancelled",
  "Bye bye, {name}",
  "{name} is outta here",
];

const CAUGHT = [
  "And they were Mafia. Nailed it.",
  "Mafia, confirmed. The town does a little dance.",
  "Caught red-handed. One less crook on the streets.",
];

const WRONGED = [
  "They were {role}. Oops.",
  "They were {role}. The Mafia are loving this.",
  "They were {role}. Someone owes them an apology.",
];

const SPARED: Pools = {
  titles: ["Nobody goes", "Hung jury", "The town bottled it", "Stalemate"],
  lines: [
    "Everyone lives to lie another day.",
    "No consensus. Night is coming anyway.",
    "Democracy, everybody.",
  ],
};

const ENDINGS: Record<MafiaOutcome, Pools> = {
  town: {
    titles: ["The town wins", "Justice, baby", "Mafia busted", "The streets are safe"],
    lines: ["Every last crook, caught. Take a bow.", "The good guys won. Try not to gloat. Gloat a little."],
  },
  mafia: {
    titles: ["The Mafia win", "The family runs this town", "Bada bing, bada boom", "It's their town now"],
    lines: [
      "The Mafia outnumber you. Kiss the ring.",
      "They lied to your face and you thanked them for it.",
    ],
  },
  aborted: {
    titles: ["Game called off", "Everybody go home"],
    lines: ["Nobody saw anything. Nobody scores."],
  },
};

export const mafiaBeats = {
  dealt: (seed: string): Beat => beat(DEALT, seed),
  night: (seed: string) => beat(NIGHT, seed),
  morning: (seed: string, died: { name: string; role: MafiaRole } | null) =>
    died ? beat(DEATH, seed, { name: died.name, role: AS_A[died.role] }) : beat(QUIET, seed),
  vote: (seed: string) => beat(VOTE, seed),
  verdict: (seed: string, out: { name: string; role: MafiaRole } | null) =>
    out
      ? beat({ titles: EXILED, lines: out.role === "mafia" ? CAUGHT : WRONGED }, seed, {
        name: out.name,
        role: AS_A[out.role],
      })
      : beat(SPARED, seed),
  over: (seed: string, outcome: MafiaOutcome) => beat(ENDINGS[outcome], seed),
};

/** What a dead player's card says about who they were. */
export const ROLE_PAST: Record<MafiaRole, string> = {
  mafia: "You were Mafia.",
  doctor: "You were the Doctor.",
  villager: "You were a Villager.",
};

/** What the ghosts sent back, read out with the morning news. */
export const whisperLine = (name: string) => `A cold draught. The ghosts are pointing at ${name}.`;

/** The one mechanical instruction on the card at night, the same for every role. */
export const HOW_TO_PICK = "Tap a name on the board, then lock it in";

/** What your card says about who you are and what to do tonight. */
export const ROLE_BRIEF: Record<MafiaRole, string> = {
  mafia: "You are Mafia. Pick someone to whack tonight. Your crew has to agree, or nobody gets got.",
  doctor: "You are the Doctor. Pick someone to save tonight. Yourself counts. The same face two nights running doesn't.",
  villager: "You are a Villager. Pick who you think is Mafia. It changes nothing tonight, but the replay remembers who called it.",
};
