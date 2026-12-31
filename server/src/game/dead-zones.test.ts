import { beforeEach, describe, expect, test } from "vitest";
import { NO_ONE, type GameId, type RoomStateOf } from "../../../shared/protocol";
import type { Grid, RoundState } from "../girgit/engine";
import type { MafiaState } from "../mafia/engine";
import { holdingUp, type ShState } from "../secret-hitler/engine";
import { expectRefusalAsync, seeded } from "../test/helpers";
import type { TiktikiState } from "../tiktiki/engine";
import { MemoryRoomStore } from "./memory-store";
import { createGames } from "./registry";
import { RoomService } from "./service";

const GRID: Grid = { id: "g", theme: "g", pack: "everyday", cells: Array.from({ length: 16 }, (_, i) => `cell${i}`) };
const device = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;

let store: MemoryRoomStore;
let rooms: RoomService;

beforeEach(() => {
  store = new MemoryRoomStore();
  let id = 0;
  rooms = new RoomService({ store, games: createGames([GRID]), rng: seeded(11), now: () => 1_000, newId: () => `p${++id}` });
});

async function dealt<S>(game: GameId, size: number) {
  const host = await rooms.create(game, device(0), "Host");
  const code = host.room.code;
  const ids = [host.playerId];
  for (let i = 1; i < size; i++) ids.push((await rooms.join(code, game, device(i), `P${i}`)).playerId);
  await rooms.start(code, host.playerId);
  const state = () => store.peek(code)!.round!.state as S;
  const act = (by: string, action: unknown) => rooms.act(code, by, action);
  const sleep = (id: string) => rooms.setConnected(code, id, false);
  const see = <G extends GameId>(id: string) => rooms.view(store.peek(code)!, id) as RoomStateOf<G>;
  return { code, host: host.playerId, ids, state, act, sleep, see };
}

describe("a sleeping host", () => {
  test("lends the table their powers, and has them back on waking", async () => {
    const t = await dealt<MafiaState>("mafia", 5);
    const [host, standIn, other] = t.ids;
    await t.sleep(host);
    expect(t.see(standIn).hostId).toBe(standIn);
    await expectRefusalAsync("NOT_HOST", () => t.act(other, { type: "night:end" }));
    await t.act(standIn, { type: "night:end" });
    expect(t.state().phase).toBe("day");
    await rooms.setConnected(t.code, host, true);
    expect(t.see(standIn).hostId).toBe(host);
    await expectRefusalAsync("NOT_HOST", () => rooms.abort(t.code, standIn));
  });

  test("cannot stop the next game", async () => {
    const t = await dealt("girgit", 4);
    await rooms.abort(t.code, t.host);
    await t.sleep(t.host);
    await rooms.start(t.code, t.ids[1]);
    expect(t.see(t.ids[1])).toMatchObject({ phase: "clues", roundNo: 2 });
  });
});

describe("presence", () => {
  test("phones that never came back after a restart are marked away", async () => {
    const t = await dealt<MafiaState>("mafia", 5);
    await rooms.keepConnected(t.code, new Set(t.ids.slice(1)));
    expect(t.see(t.ids[1])).toMatchObject({ hostId: t.ids[1] });
    expect(t.see(t.ids[1]).players.map((p) => p.connected)).toEqual([false, true, true, true, true]);
  });
});

describe("Mafia", () => {
  test("a ghost holding the host's powers can move the day on when every living phone is asleep", async () => {
    const t = await dealt<MafiaState>("mafia", 7);
    await t.act(t.host, { type: "night:end" });
    await t.act(t.host, { type: "vote:call" });
    const out = t.ids.find((p) => p !== t.host && t.state().roles[p] === "villager")!;
    for (const p of t.ids) await t.act(p, { type: "vote:cast", targetId: p === out ? NO_ONE : out });
    expect(t.state()).toMatchObject({ phase: "verdict", fates: { [out]: "voted" } });
    for (const p of t.ids) if (p !== out) await t.sleep(p);
    await t.act(out, { type: "night:fall" });
    await t.act(out, { type: "night:end" });
    await t.act(out, { type: "vote:call" });
    expect(t.state().phase).toBe("vote");
  });
});

describe("Girgit", () => {
  async function voting() {
    const t = await dealt<RoundState>("girgit", 5);
    for (const [i, id] of t.ids.entries()) await t.act(id, { type: "clue:submit", word: `clue ${i}` });
    await t.act(t.ids[0], { type: "vote:call" });
    const girgit = t.state().girgit;
    return { ...t, girgit, innocents: t.ids.filter((p) => p !== girgit) };
  }

  test("nobody can read a clue before the clues close", async () => {
    const t = await dealt<RoundState>("girgit", 4);
    await t.act(t.ids[0], { type: "clue:submit", word: "shiny" });
    const { round } = t.see<"girgit">(t.ids[1]);
    expect(round).toMatchObject({ clues: [], cluedBy: [t.ids[0]] });
    expect(JSON.stringify(t.see(t.ids[1]))).not.toContain("shiny");
  });

  test("a vote settles when the last person it waits on leaves", async () => {
    const t = await voting();
    const [a, b, c, late] = t.innocents;
    for (const p of [a, b, c]) await t.act(p, { type: "vote:cast", targetId: t.girgit });
    await t.act(t.girgit, { type: "vote:cast", targetId: a });
    await rooms.leave(t.code, late);
    expect(t.state()).toMatchObject({ phase: "escape", accused: t.girgit });
  });

  test("a vote for someone who leaves is handed back", async () => {
    const t = await voting();
    const [a, b, gone] = t.innocents;
    await t.act(a, { type: "vote:cast", targetId: gone });
    await t.act(b, { type: "vote:cast", targetId: t.girgit });
    await rooms.leave(t.code, gone);
    expect(t.see<"girgit">(a).your?.hasVoted).toBe(false);
    expect(t.see<"girgit">(b).your?.hasVoted).toBe(true);
  });

  test("the host can close the polls on a sleeper", async () => {
    const t = await voting();
    const [a, b] = t.innocents;
    for (const p of [a, b]) await t.act(p, { type: "vote:cast", targetId: t.girgit });
    await expectRefusalAsync("NOT_HOST", () => t.act(t.ids[1], { type: "vote:close" }));
    await t.act(t.host, { type: "vote:close" });
    expect(t.state().phase).toBe("escape");
  });

  test("the Girgit leaving ends the round and pays everyone else", async () => {
    const t = await voting();
    const room = await rooms.leave(t.code, t.girgit);
    expect(t.state()).toMatchObject({ phase: "reveal", outcome: "girgit-fled" });
    expect(room!.players.map((p) => p.score)).toEqual([1, 1, 1, 1]);
  });

  test("time can be called on a caught Girgit only once their phone is away", async () => {
    const t = await voting();
    for (const p of t.innocents) await t.act(p, { type: "vote:cast", targetId: t.girgit });
    await t.act(t.girgit, { type: "vote:cast", targetId: t.innocents[0] });
    await expectRefusalAsync("WRONG_PHASE", () => t.act(t.host, { type: "escape:forfeit" }));
    await t.sleep(t.girgit);
    const acting = t.see(t.innocents[0]).hostId;
    await t.act(acting, { type: "escape:forfeit" });
    expect(t.state()).toMatchObject({ phase: "reveal", outcome: "girgit-caught" });
  });
});

describe("Tiktiki", () => {
  test("time can be called on a Tiktiki whose phone is away", async () => {
    const t = await dealt<TiktikiState>("tiktiki", 5);
    const spy = t.state().tiktikiId;
    const [accuser, ...rest] = t.ids.filter((p) => p !== spy);
    await t.act(accuser, { type: "accuse", targetId: spy });
    for (const p of rest) await t.act(p, { type: "verdict", guilty: true });
    await expectRefusalAsync("WRONG_PHASE", () => t.act(t.host, { type: "guess:forfeit" }));
    await t.sleep(spy);
    await t.act(t.see(accuser).hostId, { type: "guess:forfeit" });
    expect(t.state()).toMatchObject({ phase: "over", outcome: "caught", guessId: null });
  });
});

describe("Secret Hitler", () => {
  test("a game with the same phone always asleep still reaches the end", async () => {
    for (let sleeper = 0; sleeper < 5; sleeper++) {
      const t = await dealt<ShState>("secret-hitler", 5);
      await t.sleep(t.ids[sleeper]);
      const host = t.see(t.ids[(sleeper + 1) % 5]).hostId;
      for (let i = 0; i < 400 && t.state().phase !== "over"; i++) {
        const s = t.state();
        const awake = holdingUp(s).find((p) => p !== t.ids[sleeper]);
        if (!awake) {
          await t.act(host, { type: "cover" });
          continue;
        }
        const target = s.players.find((p) => p !== awake && !s.dead.includes(p) && !s.investigations.some((x) => x.target === p));
        switch (s.phase) {
          case "nominate":
            await t.act(awake, {
              type: "nominate",
              targetId: t.see<"secret-hitler">(host).round!.roster.find((p) => p.alive && !p.termLimited && p.id !== awake)!.id,
            });
            break;
          case "vote":
            await t.act(awake, { type: "vote", ja: true });
            break;
          case "president":
            await t.act(awake, { type: "discard", index: 0 });
            break;
          case "chancellor":
            await t.act(awake, { type: "enact", index: 0 });
            break;
          case "power":
            await t.act(awake, s.power === "peek" ? { type: "peek:done" } : { type: s.power, targetId: target });
            break;
        }
      }
      expect(t.state().phase).toBe("over");
    }
  });

  test("nobody can be covered for while their phone is on the table", async () => {
    const t = await dealt<ShState>("secret-hitler", 5);
    await expectRefusalAsync("WRONG_PHASE", () => t.act(t.host, { type: "cover" }));
  });

  test("a latecomer standing in for the host can still cover for a sleeper", async () => {
    const t = await dealt<ShState>("secret-hitler", 6);
    const late = (await rooms.join(t.code, "secret-hitler", device(9), "Late")).playerId;
    for (const p of t.ids) await t.sleep(p);
    expect(t.see(late).hostId).toBe(late);
    const { president } = t.state();
    await t.act(late, { type: "cover" });
    expect(t.state().president).not.toBe(president);
  });

  test("the paper trail remembers which hands were played blind", async () => {
    const t = await dealt<ShState>("secret-hitler", 5);
    const { president } = t.state();
    const chancellor = t.see<"secret-hitler">(t.host).round!.roster.find((p) => p.id !== president)!.id;
    await t.act(president, { type: "nominate", targetId: chancellor });
    for (const p of t.ids) await t.act(p, { type: "vote", ja: true });
    await t.sleep(president);
    await t.act(t.see(chancellor).hostId, { type: "cover" });
    expect(t.state().terms.at(-1)).toMatchObject({ covered: [president] });
  });

  test("a sleeping President loses the nomination without moving the election tracker", async () => {
    const t = await dealt<ShState>("secret-hitler", 5);
    const president = t.state().president;
    await t.sleep(president);
    await t.act(t.see(t.ids[0]).hostId, { type: "cover" });
    expect(t.state()).toMatchObject({ phase: "nominate", tracker: 0, news: { kind: "passed-over", targetId: president } });
    expect(t.state().president).not.toBe(president);
  });
});
