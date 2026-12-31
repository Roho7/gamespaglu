import type { Metadata } from "next";
import { ArrowLeft, Settings } from "lucide-react";
import { PageCorners } from "@/components/layout/page-corners";
import { ClueFormDemo, PickableGridDemo, VotingBoardDemo } from "@/app/style/girgit-demo";
import { CurtainDemo, DealDemo, NightSeatsDemo, YourCardDemo } from "@/app/style/mafia-demo";
import { RoomScoreboard } from "@/components/scoreboard/room-scoreboard";
import { PlaceCardFace } from "@/components/tiktiki/place-card";
import { PlaceList } from "@/components/tiktiki/place-list";
import { RoundClock } from "@/components/tiktiki/round-clock";
import { RoomMenuDemo } from "@/app/style/room-demo";
import { ToastDemo } from "@/app/style/toast-demo";
import { Chip, Panel } from "@/components/ui/controls";
import { CheckboxDemo } from "@/app/style/checkbox-demo";
import { ClueBoard, WritingBoard, type ClueSlip } from "@/components/girgit/clue-board";
import { GirgitGrid } from "@/components/girgit/girgit-grid";
import { WordCard } from "@/components/girgit/word-card";
import { GameReplay } from "@/components/mafia/game-replay";
import { SeatBoard, type SeatSlip } from "@/components/room/seat-board";
import { WavelengthDial } from "@/components/wavelength/wavelength-dial";
import { AwardList } from "@/components/room/award-list";
import { HoldToPeek } from "@/components/room/hold-to-peek";
import { SleeperStrip } from "@/components/room/room-band";
import { PaperTrail } from "@/components/secret-hitler/paper-trail";
import { PolicyBoard } from "@/components/secret-hitler/policy-board";
import { PolicyHand } from "@/components/secret-hitler/policy-hand";
import { Ticket } from "@/components/secret-hitler/ticket";
import { QuestionPrompt } from "@/components/tiktiki/question-prompt";
import { MarqueeBanner } from "@/components/layout/marquee-banner";
import { Scoreboard } from "@/components/scoreboard/scoreboard";
import { PaletteGrain } from "@/components/artwork/palette-grain";
import { RotatePhoneHint } from "@/components/generator/rotate-phone-hint";
import { VineMarquee } from "@/components/stitch/vine-marquee";
import { Button } from "@/components/ui/button";
import { PixelChevron } from "@/components/stitch/pixel-chevron";
import { BriefingPanes } from "@/components/stitch/briefing-panes";
import { StitchBorder } from "@/components/stitch/stitch-border";
import { Input } from "@/components/ui/input";
import { paletteById, PALETTES, theme } from "@/lib/palettes";

/**
 * The living style guide, and the contract every screen is built against.
 *
 * Rule: a new component does not exist until it appears here. One screenshot of
 * this page verifies the whole system, which is the only reason the rest of the
 * site stays consistent.
 */
export const metadata: Metadata = {
  title: "Style",
  robots: { index: false, follow: false },
};

const DEMO_SLIPS: ClueSlip[] = [
  { id: "you", name: "Roho", you: true, clue: "Penalty" },
  { id: "asha", name: "Asha", clue: "Iconic" },
  { id: "bunty", name: "Bunty", clue: null },
  { id: "chiku", name: "Chiku", clue: null, dim: true },
];

const DEMO_SEATS: SeatSlip[] = [
  { id: "you", name: "Roho", you: true, open: true },
  { id: "asha", name: "Asha", open: true },
  { id: "bunty", name: "Bunty", away: true, open: true },
  { id: "chiku", name: "Chiku", out: true, stamp: "Whacked", note: "Doctor" },
];

const DEMO_NAMES: Record<string, string> = { you: "Roho", asha: "Asha", bunty: "Bunty", chiku: "Chiku" };

const DEMO_CELLS = [
  "Cristiano Ronaldo",
  "Lionel Messi",
  "Usain Bolt",
  "Roger Federer",
  "Serena Williams",
  "Michael Jordan",
  "LeBron James",
  "Muhammad Ali",
  "David Beckham",
  "Neymar",
  "Kobe Bryant",
  "Tiger Woods",
  "Rafael Nadal",
  "Tom Brady",
  "Lewis Hamilton",
  "Pelé",
];

function Row({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="space-y-3">
      <h2 className="mb-caps text-[0.65rem] opacity-60">{title}</h2>
      {children}
    </section>
  );
}

export default function StylePage() {
  return (
    <>
      <PageCorners />
      <main className="mx-auto w-full max-w-3xl flex-1 space-y-10 px-4 pt-20 pb-16">
        <h1 className="mb-display text-4xl">Style</h1>
        <p className="text-sm font-medium opacity-75">
          Muted print system. Every colour here comes from five palette tokens —{" "}
          <code>--cw-base</code>, <code>--cw-highlight</code>,{" "}
          <code>--cw-secondary</code>, <code>--cw-primary</code>,{" "}
          <code>--cw-shadow</code>. Components never name a colour;{" "}
          <code>npm run check:tokens</code> enforces it and{" "}
          <code>npm run check:contrast</code> proves each palette is readable.
        </p>

        <Row title="Palettes">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {PALETTES.map((cw) => (
              <div
                key={cw.id}
                {...theme(cw)}
                className="mb-frame p-4"
              >
                <p className="mb-display-sm text-lg">{cw.name}</p>
                <p className="mb-caps mt-1 text-[0.55rem] opacity-80">
                  {cw.id}
                </p>
                <div className="mt-3 flex gap-1.5">
                  <span className="size-5 border-[length:var(--rule-thin)] border-current bg-[var(--cw-secondary)]" />
                  <span className="size-5 border-[length:var(--rule-thin)] border-current bg-[var(--cw-primary)]" />
                  <span className="size-5 border-[length:var(--rule-thin)] border-current bg-[var(--cw-shadow)]" />
                </div>
              </div>
            ))}
          </div>
        </Row>

        <Row title="Type">
          <div className="space-y-2">
            <p className="mb-display text-5xl">Display, hard shadow</p>
            <p className="mb-display-sm text-2xl">Display small</p>
            <p className="mb-caps text-xs">Tracked small caps caption</p>
            <p className="text-base font-medium">
              Body copy, Montserrat regular. Readable at length, never set in
              the highlight ink.
            </p>
          </div>
        </Row>

        <Row title="Buttons — one structure, hierarchy by palette">
          <div className="flex flex-wrap items-center gap-3">
            <Button>Primary</Button>
            <Button variant="secondary">Secondary</Button>
            <Button variant="tertiary">Tertiary</Button>
            <Button disabled>Disabled</Button>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Button size="sm">Small</Button>
            <Button size="md">Medium</Button>
            <Button size="lg">Large</Button>
          </div>
          <div className="max-w-sm">
            <Button size="hero">Hero</Button>
          </div>
        </Row>

        <Row title="Toast — errors and confirmations, from sonner">
          <ToastDemo />
        </Row>

        <Row title="Controls">
          <div className="flex flex-wrap items-center gap-3">
            <span className="mb-square-btn mb-display-sm text-2xl">?</span>
            <span className="mb-square-btn">
              <Settings className="size-5" strokeWidth={2.5} aria-hidden />
            </span>
            <span className="mb-square-btn">
              <ArrowLeft className="size-5" strokeWidth={3} aria-hidden />
            </span>
            <Chip active>Selected</Chip>
            <Chip>Unselected</Chip>
            <CheckboxDemo />
            <div className="w-40">
              <Input placeholder="Add player or team" />
            </div>
          </div>
        </Row>

        <Row title="Panels and frames">
          <div className="grid gap-3 sm:grid-cols-2">
            <Panel>
              <p className="text-sm font-semibold">
                Kraft panel, for reading surfaces.
              </p>
            </Panel>
            <div className="mb-frame p-4">
              <p className="text-sm font-semibold">
                Frame recipe: outer rule, field, dotted inner rule.
              </p>
            </div>
          </div>
        </Row>

        <Row title="Vine marquee — either direction, blooms in and out at the edges">
          <div className="mb-frame space-y-3 p-4 text-[var(--cw-primary)]">
            <VineMarquee className="h-12" />
            <VineMarquee direction="right" className="h-12" />
          </div>
        </Row>

        <Row title="Pixel chevron — swipe this way, sewn a row at a time toward where it points">
          <div {...theme("tangerine")} className="mb-label flex-row justify-around p-6 text-[var(--cw-shadow)]">
            <PixelChevron direction="down" />
            <PixelChevron direction="left" />
            <PixelChevron direction="right" />
          </div>
        </Row>

        <Row title="Briefing tabs — one pane at a time">
          <div
            {...theme("arcade", { flipped: true })}
            className="flex h-72 flex-col bg-[var(--cw-base)] p-2"
          >
            <BriefingPanes
              panes={[
                {
                  id: "rules",
                  title: "How to play",
                  body: <p>Peek at the place. Ask around. Then point at the lizard.</p>,
                },
                {
                  id: "score",
                  title: "Scoring",
                  body: <p>Catch the lizard and the table scores. Anything else, the lizard does.</p>,
                },
              ]}
            />
          </div>
        </Row>

        <Row title="Stitch border — frames a band or panel, follows its ink">
          <div className="mb-band relative h-28 px-4 font-extrabold">
            <StitchBorder className="inset-3" />
            Framed band
          </div>
        </Row>

        <Row title="Dithered stitch border — the band action's frame, its rules a moving dither">
          <div className="mb-band-action py-10">
            <StitchBorder dithered className="inset-3" />
            <span className="mb-display-sm text-4xl">Band action</span>
          </div>
        </Row>

        <Row title="Rotate hint — sits in the band during a countdown">
          <div className="mb-band p-4">
            <RotatePhoneHint />
          </div>
        </Row>

        <Row title="Girgit — the grid. Never marks the secret">
          <div className="grid gap-4 sm:grid-cols-2">
            <div {...theme("neon", { flipped: true })} className="mb-label p-3">
              <div className="space-y-2 p-1">
                <p className="mb-caps text-[0.55rem] opacity-70">In play</p>
                <GirgitGrid cells={DEMO_CELLS} />
                <p className="text-[0.65rem] opacity-70">
                  No cell is marked. A lit cell is readable by position from
                  across a table without reading a word.
                </p>
              </div>
            </div>
            <div
              {...theme("tangerine", { flipped: true })}
              className="mb-label p-3"
            >
              <div className="space-y-2 p-1">
                <p className="mb-caps text-[0.55rem] opacity-70">
                  The caught Girgit&apos;s guess, then the reveal
                </p>
                <PickableGridDemo cells={DEMO_CELLS} />
                <GirgitGrid cells={DEMO_CELLS} markIndex={5} guessIndex={2} />
                <p className="text-[0.65rem] opacity-70">
                  Only tappable tiles take the loud rule and shadow. The secret
                  prints loud; a wrong guess is struck through.
                </p>
              </div>
            </div>
          </div>
        </Row>

        <Row title="Girgit — the clue board">
          <div className="grid gap-4 sm:grid-cols-2">
            <div {...theme("jungle", { flipped: true })} className="mb-label p-3">
              <div className="space-y-2 p-1">
                <p className="mb-caps text-[0.55rem] opacity-70">
                  Clues landing, then the vote
                </p>
                <ClueFormDemo />
                <WritingBoard
                  slips={DEMO_SLIPS.map((s) => ({ id: s.id, name: s.name, written: Boolean(s.clue), away: false }))}
                />
                <ClueBoard slips={DEMO_SLIPS} palette={paletteById("jungle")} />
                <VotingBoardDemo
                  slips={DEMO_SLIPS.map((s, i) => ({
                    ...s,
                    badge: i === 1 ? "2" : null,
                  }))}
                />
              </div>
            </div>
            <div {...theme("jungle", { flipped: true })} className="mb-label p-3">
              <div className="space-y-2 p-1">
                <p className="mb-caps text-[0.55rem] opacity-70">The reveal</p>
                <ClueBoard
                  palette={paletteById("jungle")}
                  slips={DEMO_SLIPS.map((s, i) => ({
                    ...s,
                    clue: s.clue ?? "Loud",
                    dim: false,
                    marked: i === 1,
                    badge: i === 1 ? null : "+1",
                    note: i === 1 ? "Girgit · 0 pts" : "1 pt",
                  }))}
                />
                <p className="text-[0.65rem] opacity-70">
                  Outlined, never filled, so a clue never reads as one of the
                  sixteen words. A name turns solid once its clue is in.
                </p>
              </div>
            </div>
          </div>
        </Row>

        <Row title="Girgit — the word card. Identical frame for both roles">
          <div className="grid gap-4 sm:grid-cols-2">
            <div {...theme("jungle")} className="mb-label p-3">
              <div className="p-2">
                <WordCard word="Boarding pass" palette={paletteById("jungle")} className="w-full" />
              </div>
            </div>
            <div {...theme("jungle")} className="mb-label p-3">
              <div className="p-2">
                <WordCard word={null} palette={paletteById("jungle")} className="w-full" />
              </div>
            </div>
          </div>
          <p className="text-sm opacity-75">
            Shown only while held. Both land in the same frame, in the same ink, so a
            neighbour watching someone press and hold learns nothing from what appears.
          </p>
        </Row>
        <Row title="Mafia — the seats. The same for every role at night">
          <div className="grid gap-4 sm:grid-cols-2">
            <div {...theme("cobalt", { flipped: true })} className="mb-label p-3">
              <div className="space-y-2 p-1">
                <p className="mb-caps text-[0.55rem] opacity-70">Night: choose a player</p>
                <NightSeatsDemo slips={DEMO_SEATS} />
              </div>
            </div>
            <div {...theme("cherry", { flipped: true })} className="mb-label p-3">
              <div className="space-y-2 p-1">
                <p className="mb-caps text-[0.55rem] opacity-70">The verdict, then game over</p>
                <SeatBoard
                  palette={paletteById("cherry")}
                  slips={[
                    ...DEMO_SEATS.map((s, i) => ({ ...s, open: false, badge: i === 1 ? "3" : null })),
                    { id: "no-one", name: "No one", abstain: true, badge: "1" },
                  ]}
                />
                <SeatBoard
                  palette={paletteById("cherry")}
                  slips={DEMO_SEATS.map((s, i) => ({
                    ...s,
                    open: false,
                    note: i === 1 ? "Mafia · 0 pts" : i === 3 ? "Doctor · 1 pt" : "Villager · 1 pt",
                    stamp: i === 1 ? "Exiled" : s.stamp,
                    out: i === 1 || s.out,
                    badge: i === 1 ? null : "+1",
                  }))}
                />
              </div>
            </div>
          </div>
        </Row>

        <Row title="Mafia — the curtain. Fades in, pushes in, fades out, same line on every phone">
          <CurtainDemo />
          <p className="text-sm opacity-75">
            Each beat draws its title and line from a pool by a seed shared across the room, so the
            table reads the same joke at the same moment and the next game draws a new one.
          </p>
        </Row>

        <Row title="The deal — one face-down card, held to turn over, before the game asks anything">
          <DealDemo />
        </Row>

        <Row title="Room — whose phone is asleep, and the host's way round them">
          <div {...theme("cobalt")} className="max-w-md">
            <SleeperStrip names={["Chiku"]} rescue={null} />
          </div>
        </Row>

        <Row title="Room menu — leaving, removing and calling off all ask first">
          <RoomMenuDemo />
        </Row>

        <Row title="Mafia — your card. One button and one frame for every role">
          <div className="grid gap-4 sm:grid-cols-2">
            <div {...theme("cobalt", { flipped: true })} className="mb-label p-3">
              <div className="p-2">
                <YourCardDemo role="mafia" />
              </div>
            </div>
            <div {...theme("cobalt", { flipped: true })} className="mb-label p-3">
              <div className="p-2">
                <YourCardDemo role="doctor" />
              </div>
            </div>
            <div {...theme("cobalt", { flipped: true })} className="mb-label p-3">
              <div className="p-2">
                <YourCardDemo role="dead" />
              </div>
            </div>
          </div>
          <p className="text-sm opacity-75">
            Hold either one. The card opens in the same fixed frame whatever is on it.
          </p>
        </Row>

        <Row title="Mafia — the replay, once the game is over">
          <div {...theme("cherry", { flipped: true })} className="mb-label max-w-xl p-4">
            <GameReplay
              nameOf={(id) => DEMO_NAMES[id] ?? "Someone"}
              records={[
                {
                  kind: "night",
                  night: 1,
                  kill: "chiku",
                  save: "asha",
                  died: "chiku",
                  suspicions: [{ voterId: "you", targetId: "bunty" }],
                  whisper: null,
                },
                {
                  kind: "vote",
                  day: 1,
                  ballots: [
                    { voterId: "you", targetId: "asha" },
                    { voterId: "bunty", targetId: "asha" },
                    { voterId: "asha", targetId: "no-one" },
                  ],
                  out: "asha",
                },
                { kind: "exit", playerId: "bunty" },
              ]}
            />
          </div>
        </Row>

        <Row title="Tiktiki — the card. 80% picture, the name in the band; the Tiktiki gets the lizard">
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
            <PlaceCardFace face="swimming-pool" palette={paletteById("neon")} />
            <PlaceCardFace face={null} palette={paletteById("neon")} />
            <PlaceCardFace face="gym" palette={paletteById("neon")} />
          </div>
          <p className="text-sm opacity-75">The third has no photo yet, so it prints the grain gradient.</p>
        </Row>

        <Row title="Tiktiki — hold to peek, the one button in the middle of the play surface">
          <div {...theme("neon", { flipped: true })} className="mb-label p-6">
            <HoldToPeek shape="card" label="Hold to peek" className="mx-auto">
              <PlaceCardFace face="laboratory" palette={paletteById("neon")} className="w-[min(20rem,82vw)]" />
            </HoldToPeek>
            <div className="mt-6">
              <QuestionPrompt />
            </div>
          </div>
        </Row>

        <Row title="Tiktiki — the clock and the notepad of places">
          <div {...theme("neon", { flipped: true })} className="mb-label max-w-md space-y-5 p-4">
            <RoundClock deadlineAt={null} msLeft={312_000} roundMs={480_000} />
            <PlaceList places={["beach", "bank", "circus", "hospital"]} crossed={new Set(["bank" as const])} selected="circus" />
          </div>
        </Row>

        <Row title="Room scoreboard — the room's own totals, the same on every phone">
          <div {...theme("miami", { flipped: true })} className="max-w-md p-4">
            <RoomScoreboard
              players={[
                { id: "a", name: "Asha", seat: 0, connected: true, isHost: true, score: 5 },
                { id: "b", name: "Bunty", seat: 1, connected: true, isHost: false, score: 2 },
                { id: "c", name: "Chiku", seat: 2, connected: false, isHost: false, score: 0 },
              ]}
            />
          </div>
        </Row>

        <Row title="Scoreboard — the live board, shared with the sheet and /scoreboard">
          <div className="max-w-xl">
            <Scoreboard />
          </div>
        </Row>

        <Row title="Marquee banner — the one instruction on a play surface">
          <div className="grid gap-4 sm:grid-cols-2">
            {(["cherry", "jungle"] as const).map((id) => (
              <div
                key={id}
                {...theme(id, { flipped: true })}
                className="mb-label p-4"
              >
                <MarqueeBanner
                  headline="Pass the phone to Ana"
                  detail="Ana is the Psychic. Everyone else, look away."
                />
              </div>
            ))}
          </div>
        </Row>

        <Row title="Secret Hitler — the policy board. Fresh 5-player, 7-player midgame, 9-player with veto unlocked">
          <div className="grid gap-4 sm:grid-cols-3">
            {(
              [
                ["small", 0, 0, 0, 17, 0],
                ["medium", 2, 2, 1, 9, 4],
                ["large", 4, 5, 2, 4, 4],
              ] as const
            ).map(([board, liberal, fascist, tracker, deckCount, discardCount]) => (
              <div key={board} {...theme("ballot", { flipped: true })} className="p-3">
                <PolicyBoard
                  board={board}
                  liberal={liberal}
                  fascist={fascist}
                  tracker={tracker}
                  deckCount={deckCount}
                  discardCount={discardCount}
                />
              </div>
            ))}
          </div>
        </Row>

        <Row title="Secret Hitler — the government, the hand, and the paper trail">
          <div className="grid gap-4 sm:grid-cols-3">
            <div {...theme("ballot", { flipped: true })} className="p-3">
              <Ticket president="Asha" chancellor="Bunty" elected={false} palette={paletteById("ballot")} />
            </div>
            <div {...theme("ballot", { flipped: true })} className="p-3">
              <PolicyHand policies={["fascist", "liberal", "fascist"]} note="Left is drawn first." />
            </div>
            <div {...theme("ballot", { flipped: true })} className="p-3">
              <PaperTrail
                nameOf={(id) => DEMO_NAMES[id] ?? "Someone"}
                terms={[
                  {
                    president: "asha",
                    chancellor: "bunty",
                    passed: true,
                    ballots: [
                      { voterId: "asha", ja: true },
                      { voterId: "bunty", ja: true },
                      { voterId: "you", ja: false },
                    ],
                    policy: "fascist",
                    chaos: null,
                    vetoed: false,
                    drawn: ["fascist", "liberal", "fascist"],
                    handed: ["fascist", "liberal"],
                    covered: [],
                  },
                ]}
              />
            </div>
          </div>
        </Row>

        <Row title="Awards — the end of a game, read off its replay">
          <div {...theme("cherry", { flipped: true })} className="max-w-md p-3">
            <AwardList
              palette={paletteById("cherry")}
              awards={[
                { title: "Bloodhound", name: "Asha", why: "Fingered the Mafia 3 times." },
                { title: "Town menace", name: "Bunty", why: "Voted against 2 innocents." },
              ]}
            />
          </div>
        </Row>

        <Row title="Wavelength — the dial. Covered, guessing, revealed, on grain">
          <div className="grid gap-4 sm:grid-cols-3">
            {(
              [
                ["miami", null, null],
                ["lemon", 38, null],
                ["cherry", 38, 44],
              ] as const
            ).map(([id, dial, target], i) => (
              <div key={i} {...theme(id)} className="mb-label p-4">
                <PaletteGrain
                  palette={paletteById(id)}
                  tone="field"
                  className="absolute inset-0"
                />
                <WavelengthDial
                  dial={dial}
                  target={target}
                  label="Cold to Hot"
                  palette={paletteById(id)}
                />
              </div>
            ))}
          </div>
          <p className="text-sm opacity-75">
            A covered dial draws no wedge at all, so it looks the same for every
            card and nothing about the target leaks before the reveal.
          </p>
        </Row>
      </main>
    </>
  );
}
