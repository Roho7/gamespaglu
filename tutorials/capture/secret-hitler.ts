import type { Page } from "playwright";

import { type Policy, type ShRole } from "../../shared/protocol";
import type { Recording } from "./recording";
import { Table } from "./table";

type ShTable = Table<"secret-hitler">;

const GAME = "secret-hitler";
const NAMES = ["Asha", "Ben", "Kiko", "Meera", "Zoya", "Dev", "Sam"] as const;
const SMALL = NAMES.slice(0, 5);
const DOUBTERS = ["Meera", "Zoya"];

const button = (page: Page, name: string | RegExp) => page.getByRole("button", { name });

const curtain = (page: Page) => page.locator('button[aria-live="assertive"]');

const fascistTrack = (page: Page) => page.getByLabel("Policy board").locator("section").nth(1);

const failedVotes = (page: Page) => page.getByText("Failed votes").locator("..");

const roleOf = (table: ShTable, name: string): ShRole | undefined => table.player(name).state.your?.role;

const round = (table: ShTable) => {
  const now = table.players[0].state.round;
  if (!now) throw new Error("no round on the table");
  return now;
};

const presidentOf = (table: ShTable) => table.byId(round(table).president);

const playUrl = ({ baseUrl }: Recording) => `${baseUrl}/secret-hitler/new`;

const ROLE_LABEL: Record<ShRole, string> = { liberal: "Liberal", fascist: "Fascist", hitler: "Hitler" };

async function film(rec: Recording, table: ShTable, name: string, options?: { showDealScreen: boolean }) {
  await table.film(rec.page, playUrl(rec), name, options);
  const role = roleOf(table, name);
  rec.screen({ name, role: role && !options?.showDealScreen ? ROLE_LABEL[role] : undefined });
}

const showsRole = (rec: Recording, table: ShTable, name: string) =>
  rec.screen({ name, role: ROLE_LABEL[roleOf(table, name)!] });

const castAsScripted = (table: ShTable) =>
  table.players.every(({ name }) => {
    const role = roleOf(table, name);
    if (name === "Ben") return role === "hitler";
    return role === (name === "Kiko" || name === "Sam" ? "fascist" : "liberal");
  });

async function phase(table: ShTable, wanted: string) {
  await table.settled(`the ${wanted} phase`, (p) => p.state.phase === wanted);
}

async function curtainDown(page: Page) {
  await curtain(page).waitFor({ state: "detached", timeout: 15_000 });
  await page.waitForTimeout(300);
}

async function nominate(table: ShTable, chancellor: string) {
  await presidentOf(table).act({ type: "nominate", targetId: table.player(chancellor).id });
  await phase(table, "vote");
}

async function ballots(table: ShTable, ja: (name: string) => boolean, skip: string[] = []) {
  const alive = new Set(round(table).roster.filter((p) => p.alive).map((p) => p.id));
  for (const player of table.players) {
    if (alive.has(player.id) && !skip.includes(player.name)) await player.act({ type: "vote", ja: ja(player.name) });
  }
}

const handOf = (table: ShTable, name: string): Policy[] => table.player(name).state.your?.hand ?? [];

async function passFascist(table: ShTable, chancellor: string) {
  const president = presidentOf(table).name;
  await nominate(table, chancellor);
  await ballots(table, () => true);
  await phase(table, "president");
  const drawn = handOf(table, president);
  const honest = roleOf(table, chancellor) !== "liberal" && drawn.filter((p) => p === "fascist").length > 1;
  const binned = Math.max(0, drawn.indexOf(honest ? "fascist" : "liberal"));
  await table.player(president).act({ type: "discard", index: binned });
  await phase(table, "chancellor");
  const index = handOf(table, chancellor).indexOf("fascist");
  if (index < 0) throw new Error("no Fascist policy to enact, the deck ran Liberal");
  await table.player(chancellor).act({ type: "enact", index });
}

async function failVote(table: ShTable, chancellor: string) {
  const { terms } = round(table);
  await nominate(table, chancellor);
  await ballots(table, () => false);
  await table.settled("the failed vote", (p) => p.state.round!.terms.length > terms.length);
}

async function lobby(rec: Recording) {
  const { page, mark, dwell, baseUrl } = rec;
  rec.screen(null);
  await page.goto(baseUrl, { waitUntil: "networkidle" });
  await page.locator('[data-home-slide] a[href*="secret-hitler"]').first().scrollIntoViewIfNeeded();
  await page.waitForTimeout(900);
  await mark("home");
  await dwell(5);

  const table = await Table.open(GAME, NAMES, 2);
  await film(rec, table, "Asha");
  await mark("lobby");
  await dwell(0.5);
  for (const player of table.players.slice(2)) {
    await player.join(GAME, table.code);
    await dwell(0.45);
  }
  await dwell(4);
  table.close();
}

async function firstGovernment(rec: Recording): Promise<ShTable> {
  const { page, mark, dwell, focus } = rec;
  const table = await Table.dealUntil(
    GAME,
    NAMES,
    (t) => presidentOf(t).name === "Asha" && castAsScripted(t),
  );
  await film(rec, table, "Asha");
  await mark("board");
  await dwell(5);

  await focus("seat-kiko", button(page, /^Kiko/).first());
  await mark("nominate");
  await dwell(3);
  await button(page, /^Kiko/).first().click();
  await mark("nominee");
  await dwell(4);
  await button(page, "Nominate Kiko").click();
  await curtain(page).waitFor({ state: "detached" });
  await page.waitForTimeout(500);
  await mark("vote");
  await focus("ballot-ja", button(page, /^Ja/));
  await focus("ballot-nein", button(page, /^Nein/));
  await dwell(5);
  await button(page, /^Ja/).click();
  await dwell(0.6);
  await ballots(table, (name) => !DOUBTERS.includes(name), ["Asha"]);
  await curtain(page).waitFor();
  await page.waitForTimeout(250);
  await mark("flip");
  await dwell(5.2);
  await phase(table, "president");
  const drawn = handOf(table, "Asha");
  if (drawn.filter((p) => p === "liberal").length !== 1) {
    table.close();
    return firstGovernment(rec);
  }

  await curtainDown(page);
  await mark("elected");
  await dwell(1.5);
  const down = button(page, "Turn your policies over").first();
  await focus("hand", down.locator(".."));
  await mark("draw");
  await dwell(0.8);
  await down.click();
  await dwell(4);
  await mark("bin");
  await dwell(0.3);
  await button(page, "Fascist policy").first().click();
  await dwell(1);
  await button(page, /Bin it/).click();
  await dwell(1.2);
  await phase(table, "chancellor");

  await film(rec, table, "Meera");
  await mark("hush");
  await dwell(3.5);

  await film(rec, table, "Kiko");
  await focus("pair", button(page, "Turn your policies over").first().locator(".."));
  await mark("pair");
  await dwell(0.8);
  await button(page, "Turn your policies over").first().click();
  await dwell(3);
  await mark("betray");
  await dwell(0.3);
  await button(page, "Fascist policy").click();
  await dwell(0.8);
  await button(page, /Enact it/).click();
  await dwell(3);

  return table;
}

async function cards(rec: Recording, table: ShTable) {
  const { page, mark, dwell, focus } = rec;
  for (const name of ["Asha", "Kiko", "Ben"]) {
    const who = name.toLowerCase();
    await film(rec, table, name, { showDealScreen: true });
    const card = button(page, "Hold to turn your card over");
    await focus(`card-${who}`, card);
    await mark(`deal-${who}`);
    await dwell(5);
    const box = await card.boundingBox();
    if (!box) throw new Error("no card on the deal screen");
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    showsRole(rec, table, name);
    await mark(`role-${who}`);
    await dwell(2);
    const knows = card.locator(".font-bold");
    if (await knows.locator("p").count()) await focus(`knows-${who}`, knows);
    await dwell(6);
    await page.mouse.up();
  }
}

async function failedVotesShot(rec: Recording, table: ShTable) {
  const { page, mark, dwell, focus } = rec;
  await film(rec, table, "Ben");
  await focus("just-served", page.getByText(/just served/).nth(1));
  await mark("limits");
  await dwell(7);

  await film(rec, table, "Meera");
  await mark("nein");
  await failVote(table, "Zoya");
  await dwell(5.4);
  await curtainDown(page);
  await failVote(table, "Zoya");
  await curtain(page).waitFor();
  await curtainDown(page);
  await film(rec, table, "Zoya");
  await focus("tracker", failedVotes(page));
  await mark("tracker");
  await dwell(6);
}

async function powers(rec: Recording, table: ShTable) {
  const { page, mark, dwell, focus } = rec;
  await focus("powers", fascistTrack(page));
  await mark("powers");
  await dwell(5);

  await passFascist(table, "Sam");
  await phase(table, "power");
  await film(rec, table, "Meera");
  await mark("investigate");
  await dwell(1.5);
  await button(page, /^Kiko/).first().click();
  await dwell(1.2);
  await button(page, "Check Kiko").click();
  await curtain(page).waitFor();
  await curtainDown(page);
  await focus("party-card", page.getByText(/Kiko is in the/));
  await mark("party-card");
  await dwell(7);

  await passFascist(table, "Ben");
  await phase(table, "power");
  await film(rec, table, "Zoya");
  await mark("appoint");
  await dwell(1.2);
  await button(page, /^Asha/).first().click();
  await dwell(0.8);
  await button(page, "Appoint Asha").click();
  await dwell(3);
  await curtainDown(page);
  await film(rec, table, "Ben");
  await focus("danger", fascistTrack(page));
  await mark("danger");
  await dwell(7);
}

async function shot(rec: Recording, table: ShTable) {
  const { page, mark, dwell, focus } = rec;
  await passFascist(table, "Sam");
  await phase(table, "power");
  await film(rec, table, "Asha");
  await mark("gun");
  await dwell(5);
  await mark("aim");
  await dwell(0.4);
  await button(page, /^Ben/).first().click();
  await focus("seat-ben", button(page, /^Ben/).first());
  await dwell(5);
  await mark("trigger");
  await dwell(2);
  await button(page, "Shoot Ben").click();
  await curtain(page).waitFor();
  await page.waitForTimeout(250);
  await mark("shoot");
  await dwell(3.4);
  await curtainDown(page);
  await mark("won");
  await dwell(9);
  const first = page.getByRole("heading", { name: "The paper trail" }).locator("..").locator("li").last();
  await mark("confess");
  await first.evaluate((el) => el.scrollIntoView({ behavior: "smooth", block: "center" }));
  await dwell(1.6);
  await focus("truth", first);
  await dwell(7);
  await mark("again");
  await dwell(5);
}

async function useAnyPower(table: ShTable) {
  await table.settled("the policy", (p) => p.state.phase === "power" || p.state.phase === "nominate");
  const { power, roster } = round(table);
  if (table.players[0].state.phase !== "power" || !power) return;
  const president = presidentOf(table);
  if (power === "peek") return president.act({ type: "peek:done" });
  const target = roster.find((p) => p.alive && !p.investigated && p.id !== president.id && p.name !== "Ben");
  if (!target) throw new Error(`nobody to ${power}`);
  await president.act({ type: power, targetId: target.id });
}

function openChancellor(table: ShTable) {
  const found = round(table).roster.find(
    (p) => p.alive && !p.termLimited && p.id !== round(table).president && p.name !== "Ben",
  );
  if (!found) throw new Error("nobody can be Chancellor");
  return found.name;
}

async function hitlerElected(rec: Recording) {
  const { page, mark, dwell } = rec;
  const table = await Table.dealUntil(GAME, NAMES, (t) => presidentOf(t).name === "Kiko" && castAsScripted(t));
  for (let passed = 1; passed <= 3; passed++) {
    await passFascist(table, openChancellor(table));
    await useAnyPower(table);
    await phase(table, "nominate");
  }
  await nominate(table, "Ben");
  await film(rec, table, "Ben");
  await button(page, /^Ja/).click();
  await ballots(table, () => true, ["Ben"]);
  await curtain(page).waitFor();
  await page.waitForTimeout(150);
  await mark("hitler-elected");
  await dwell(3.2);
  table.close();
}

async function peek(rec: Recording) {
  const { page, mark, dwell, focus } = rec;
  const table = await Table.dealUntil(GAME, SMALL, (t) => presidentOf(t).name === "Meera" && castAsScripted(t));
  for (let passed = 1; passed <= 3; passed++) {
    await passFascist(table, openChancellor(table));
    if (passed < 3) await phase(table, "nominate");
  }
  await phase(table, "power");
  await film(rec, table, "Asha");
  const down = button(page, "Turn your policies over").first();
  await focus("peek", down.locator(".."));
  await mark("peek");
  await dwell(0.4);
  await down.click();
  await dwell(5);
  table.close();
}

export default async function capture(rec: Recording) {
  await lobby(rec);
  const table = await firstGovernment(rec);
  await cards(rec, table);
  await failedVotesShot(rec, table);
  await powers(rec, table);
  await shot(rec, table);
  table.close();
  await hitlerElected(rec);
  await peek(rec);
}
