import { plural } from "@/content/beats";
import { NO_ONE, type MafiaPublicPlayer, type MafiaRecord } from "@shared/protocol";

export type Award = { title: string; playerId: string; why: string };

const MOST = 4;

/** The player with the highest count, if anyone scored at all and nobody matched them. */
function clearLeader(counts: Map<string, number>): [string, number] | null {
  const [first, second] = [...counts].sort((a, b) => b[1] - a[1]);
  return first && first[1] > 0 && first[1] !== second?.[1] ? first : null;
}

/** What a finished game says about the people who played it, read off the replay. */
export function mafiaAwards(roster: MafiaPublicPlayer[], records: MafiaRecord[]): Award[] {
  const isMafia = (id: string) => roster.find((p) => p.id === id)?.role === "mafia";
  const doctor = roster.find((p) => p.role === "doctor")?.id;
  const nights = records.filter((r) => r.kind === "night");
  const votes = records.filter((r) => r.kind === "vote");
  const calls = [...nights.flatMap((n) => n.suspicions), ...votes.flatMap((v) => v.ballots)].filter(
    (b) => b.targetId !== NO_ONE && !isMafia(b.voterId),
  );

  const tally = (ids: string[]) => {
    const counts = new Map<string, number>();
    for (const id of ids) counts.set(id, (counts.get(id) ?? 0) + 1);
    return counts;
  };

  const awards: Award[] = [];
  const hound = clearLeader(tally(calls.filter((c) => isMafia(c.targetId)).map((c) => c.voterId)));
  if (hound) awards.push({ title: "Bloodhound", playerId: hound[0], why: `Fingered the Mafia ${plural(hound[1], "time", "times")}.` });

  const menace = clearLeader(
    tally(votes.flatMap((v) => v.ballots).filter((b) => b.targetId !== NO_ONE && !isMafia(b.voterId) && !isMafia(b.targetId)).map((b) => b.voterId)),
  );
  if (menace) awards.push({ title: "Town menace", playerId: menace[0], why: `Voted against ${plural(menace[1], "innocent", "innocents")}.` });

  const saves = nights.filter((n) => n.kill && n.kill === n.save).length;
  if (doctor && saves) awards.push({ title: "Guardian angel", playerId: doctor, why: `Stopped ${plural(saves, "murder", "murders")}.` });

  const suspected = new Set(calls.map((c) => c.targetId));
  const ghost = roster.find((p) => p.role === "mafia" && !suspected.has(p.id));
  if (ghost && calls.length) awards.push({ title: "Butter wouldn't melt", playerId: ghost.id, why: "Mafia, and nobody innocent ever suspected them." });

  const first = nights.find((n) => n.died)?.died;
  if (first) awards.push({ title: "First to go", playerId: first, why: "Barely sat down." });
  return awards.slice(0, MOST);
}
