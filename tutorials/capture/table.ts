import { randomUUID } from "node:crypto";

import type { Page } from "playwright";
import { io, type Socket } from "socket.io-client";

import type {
  ClientToServer,
  GameId,
  GameTypes,
  JoinedRoom,
  Result,
  RoomStateOf,
  ServerToClient,
} from "../../shared/protocol";

const SERVER_URL = process.env.GAME_SERVER_URL ?? "http://localhost:8080";
const BATCH = 16;
const MAX_BATCHES = 400;

const until = async (what: string, ready: () => boolean) => {
  for (let i = 0; i < 200; i++) {
    if (ready()) return;
    await new Promise((done) => setTimeout(done, 25));
  }
  throw new Error(`timed out waiting for ${what}`);
};

const must = <T>(what: string, result: Result<T>): T => {
  if (!result.ok) throw new Error(`${what}: ${result.error.message}`);
  return result.data;
};

/** One player at a room game, played over a socket. The page can sit in this seat at the same time. */
export class Player<G extends GameId> {
  readonly device = randomUUID();
  private readonly socket: Socket<ServerToClient, ClientToServer> = io(SERVER_URL, { transports: ["websocket"] });
  private latest: RoomStateOf<G> | null = null;

  constructor(readonly name: string) {
    this.socket.on("room:state", (state) => {
      this.latest = state as RoomStateOf<G>;
    });
  }

  get state(): RoomStateOf<G> {
    if (!this.latest) throw new Error(`${this.name} isn't in a room`);
    return this.latest;
  }

  get id() {
    return this.state.you;
  }

  get seated() {
    return this.latest !== null;
  }

  create(game: G) {
    return new Promise<JoinedRoom>((done, fail) => {
      this.socket.emit("room:create", { deviceId: this.device, name: this.name, game }, (r) => {
        try {
          done(must(`${this.name} hosting`, r));
        } catch (e) {
          fail(e);
        }
      });
    });
  }

  async join(game: G, code: string) {
    const joined = await this.socket.emitWithAck("room:join", { deviceId: this.device, name: this.name, game, code });
    must(`${this.name} joining`, joined);
  }

  async start() {
    must("starting", await this.socket.emitWithAck("round:start", {}));
  }

  async act(action: GameTypes[G]["action"]) {
    must(`${this.name} playing ${JSON.stringify(action)}`, await this.socket.emitWithAck("game:act", { action }));
  }

  leave() {
    this.socket.disconnect();
  }
}

/** A room full of `Player`s, so one page can film a game that needs a phone each. The first name hosts. */
export class Table<G extends GameId> {
  private constructor(
    readonly game: G,
    readonly code: string,
    readonly players: Player<G>[],
  ) {}

  static async open<G extends GameId>(game: G, names: readonly string[], seatedCount = names.length): Promise<Table<G>> {
    const players = names.map((name) => new Player<G>(name));
    const { code } = await players[0].create(game);
    const table = new Table(game, code, players);
    for (const player of players.slice(1, seatedCount)) await player.join(game, code);
    return table;
  }

  static async dealUntil<G extends GameId>(
    game: G,
    names: readonly string[],
    wanted: (table: Table<G>) => boolean,
  ): Promise<Table<G>> {
    for (let batch = 0; batch < MAX_BATCHES; batch++) {
      const tables = await Promise.all(
        Array.from({ length: BATCH }, async () => {
          const table = await Table.open(game, names);
          await table.players[0].start();
          await table.settled("the deal", (p) => Boolean(p.state.round && p.state.your));
          return table;
        }),
      );
      const match = tables.find(wanted);
      for (const table of tables) if (table !== match) table.close();
      if (match) return match;
    }
    throw new Error(`no ${game} deal matched after ${BATCH * MAX_BATCHES} rooms`);
  }

  player(name: string): Player<G> {
    const found = this.players.find((p) => p.name === name);
    if (!found) throw new Error(`nobody called ${name} at this table`);
    return found;
  }

  byId(id: string): Player<G> {
    const found = this.players.find((p) => p.seated && p.id === id);
    if (!found) throw new Error(`nobody with id ${id} at this table`);
    return found;
  }

  async settled(what: string, ready: (player: Player<G>) => boolean) {
    await until(what, () => this.players.every((p) => p.seated && ready(p)));
  }

  async film(page: Page, url: string, name: string, { showDealScreen = false } = {}) {
    const player = this.player(name);
    const roundNo = player.state.round?.roundNo;
    if (new URL(page.url() === "about:blank" ? "http://nowhere" : page.url()).origin !== new URL(url).origin) {
      await page.goto(url, { waitUntil: "domcontentloaded" });
    }
    await page.evaluate(
      ([game, device, code, dealt]) => {
        localStorage.setItem("gp:rooms:device", JSON.stringify(device));
        localStorage.setItem(`gp:${game}:room`, JSON.stringify(code));
        localStorage.setItem(`gp:${game}:dealt`, JSON.stringify(dealt));
      },
      [this.game, player.device, this.code, showDealScreen ? "" : `${this.code}:${roundNo}`],
    );
    await page.goto(url, { waitUntil: "networkidle" });
    await page.waitForTimeout(1200);
  }

  close() {
    for (const player of this.players) player.leave();
  }
}
