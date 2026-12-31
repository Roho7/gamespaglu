"use client";

import { useState } from "react";
import { DitheredPhoto } from "@/components/home/dithered-photo";
import { ClueBoard, WritingBoard, type ClueSlip } from "@/components/girgit/clue-board";
import { ClueForm } from "@/components/girgit/clue-form";
import { GirgitGrid } from "@/components/girgit/girgit-grid";
import { PhaseCountdown } from "@/components/girgit/phase-countdown";
import { GirgitRules } from "@/components/girgit/room-panels";
import { WordCard } from "@/components/girgit/word-card";
import { BandButton } from "@/components/layout/band-button";
import { HoldToPeek } from "@/components/room/hold-to-peek";
import { useCurtain, type CurtainBeat } from "@/components/room/phase-curtain";
import { BandNote, CutOffBand, SleeperStrip, StartBand } from "@/components/room/room-band";
import { RoomLobby } from "@/components/room/room-lobby";
import { MenuAction, RoomMenu } from "@/components/room/room-menu";
import { RoomStage, StageHeader, useRoomStage, useTurnNudge } from "@/components/room/room-stage";
import { Chip } from "@/components/ui/controls";
import { listOf, plural } from "@/content/beats";
import { girgitBeats, opener } from "@/content/girgit-copy";
import type { RoomHandle } from "@/lib/hooks/use-room";
import { paletteById, roundPalette } from "@/lib/palettes";
import { gavel, revealHit } from "@/lib/sound-and-haptics";
import {
  CLUE_SECONDS_OPTIONS,
  PACKS,
  SCORE_GIRGIT_ESCAPED,
  SCORE_GIRGIT_GUESSED,
  SCORE_INNOCENT,
  type GirgitAction,
  type GirgitPublicRound,
  type RoomStateOf,
} from "@shared/protocol";

const GIRGIT_PALETTE = paletteById("jungle");
const LOBBY_IMAGE = "/backgrounds/chameleon.jpg";

type GirgitRoom = RoomStateOf<"girgit">;
type NameOf = (id: string | null) => string;

const cellAt = (round: GirgitPublicRound, i: number | null) => (i === null ? "nothing" : `“${round.cells[i]}”`);

function revealBeat(round: GirgitPublicRound, seed: string, nameOf: NameOf): CurtainBeat {
  const girgit = nameOf(round.girgitId);
  const accused = nameOf(round.accused);
  const outcome = round.outcome ?? "aborted";
  const slots = { girgit, accused, word: cellAt(round, round.secretIndex) };
  if (outcome === "aborted") return { ...girgitBeats.over(seed, outcome, slots), cue: revealHit };
  if (outcome !== "girgit-escaped") {
    return {
      ...girgitBeats.over(seed, outcome, slots),
      faces: [{ name: girgit, stamp: outcome === "girgit-guessed" ? "Escaped" : "Girgit" }],
      cue: revealHit,
    };
  }
  return {
    ...girgitBeats.over(seed, round.accused ? "framed" : "tied", slots),
    ballots: ballotsOf(round, nameOf),
    faces: round.accused ? [{ name: accused, stamp: "Innocent" }] : [{ name: girgit, stamp: "Girgit" }],
    cue: revealHit,
  };
}

const ballotsOf = (round: GirgitPublicRound, nameOf: NameOf) =>
  round.votes?.map((v) => ({
    id: v.voterId,
    name: nameOf(v.voterId),
    says: nameOf(v.targetId),
    loud: v.targetId === round.accused,
  }));

function beatFor(phase: GirgitRoom["phase"], round: GirgitPublicRound, seed: string, nameOf: NameOf): CurtainBeat | null {
  switch (phase) {
    case "discuss":
      return {
        ...girgitBeats.cluesUp(seed),
        ballots: round.roster.map((p) => ({
          id: p.id,
          name: p.name,
          says: round.clues.find((c) => c.playerId === p.id)?.word ?? "Nothing",
        })),
        cue: revealHit,
      };
    case "vote":
      return { ...girgitBeats.vote(seed, round.revote?.kind ?? null), cue: gavel };
    case "escape":
      return {
        ...girgitBeats.caught(seed, nameOf(round.accused)),
        ballots: ballotsOf(round, nameOf),
        faces: [{ name: nameOf(round.accused), stamp: "Girgit" }],
        cue: revealHit,
      };
    case "reveal":
      return revealBeat(round, seed, nameOf);
    default:
      return null;
  }
}

/**
 * The Girgit play surface. Sixteen words and one held secret; then the clues turn over together and
 * the board belongs to them. The theme is never printed: sixteen words that belong together state
 * their own category, so the headline says what to do or what just happened instead.
 */
export function RoomScreen({
  state,
  room,
  reconnecting,
}: {
  state: GirgitRoom;
  room: RoomHandle<"girgit">;
  reconnecting: boolean;
}) {
  const { round, your, phase } = state;
  const revote = round?.revote ?? null;
  const moment = round ? `${state.code}:${round.roundNo}:${phase}:${revote?.kind ?? "first"}` : null;
  const stage = useRoomStage(room, reconnecting);
  const curtain = useCurtain(moment);
  const [choice, setChoice] = useState<{ moment: string; id: string } | null>(null);
  const [draft, setDraft] = useState<{ roundNo: number; clue: string } | null>(null);
  const [cell, setCell] = useState<{ moment: string; index: number } | null>(null);

  const isHost = state.hostId === state.you;
  const live = round !== null && phase !== "reveal";
  const palette = round ? roundPalette(state.code, round.roundNo) : GIRGIT_PALETTE;
  const seatOf = (id: string) => state.players.find((p) => p.id === id);
  const nameOf: NameOf = (id) =>
    round?.roster.find((p) => p.id === id)?.name ?? state.players.find((p) => p.id === id)?.name ?? "Someone";
  const beat = round && moment ? beatFor(phase, round, moment, nameOf) : null;
  const send = (action: GirgitAction, done?: string) => stage.tell(room.act(action), done);

  const voting = phase === "vote" && your !== null && !your.hasVoted;
  const guessing = phase === "escape" && your?.isGirgit === true;
  const chosen = choice?.moment === moment ? choice.id : null;
  const picked = cell?.moment === moment ? cell.index : null;
  useTurnNudge((phase === "clues" && your && !your.hasClued) || guessing ? moment : null);

  const asleep = (round?.roster ?? [])
    .filter((p) => seatOf(p.id)?.connected === false)
    .filter((p) => (phase === "vote" ? !round?.votedBy.includes(p.id) : phase === "escape" && p.id === round?.accused))
    .map((p) => p.name);
  const rescue =
    phase === "escape"
      ? { label: "Call time", detail: "Their guess counts as a miss.", onClick: () => void send({ type: "escape:forfeit" }, "Time's up") }
      : {
          label: "Close the polls",
          detail: "Votes not locked in don't count.",
          onClick: () => void send({ type: "vote:close" }, "Polls are closed"),
        };

  const won = (id: string): number => {
    const girgit = id === round?.girgitId;
    switch (round?.outcome) {
      case "girgit-escaped":
        return girgit ? SCORE_GIRGIT_ESCAPED : 0;
      case "girgit-guessed":
        return girgit ? SCORE_GIRGIT_GUESSED : 0;
      case "girgit-caught":
      case "girgit-fled":
        return girgit ? 0 : SCORE_INNOCENT;
      default:
        return 0;
    }
  };

  const revealed = phase === "reveal" && round?.outcome !== "aborted";
  const slips: ClueSlip[] = (round?.roster ?? []).map((p) => {
    const seat = seatOf(p.id);
    const votes = round?.voteCounts[p.id] ?? 0;
    const voters = phase === "vote" ? [] : (round?.votes ?? []).filter((v) => v.targetId === p.id).map((v) => nameOf(v.voterId));
    const notes = [
      revealed && p.id === round?.girgitId ? "Girgit" : null,
      phase === "reveal" && seat ? plural(seat.score, "pt", "pts") : null,
      voters.length ? `votes: ${listOf(voters)}` : null,
      phase === "vote" && round?.votedBy.includes(p.id) ? "voted" : null,
    ];
    return {
      id: p.id,
      name: p.name,
      clue: round?.clues.find((c) => c.playerId === p.id)?.word ?? null,
      you: p.id === state.you,
      away: seat ? !seat.connected : true,
      dim: round?.skipped.includes(p.id),
      marked: revealed && p.id === round?.girgitId,
      badge: revealed ? (won(p.id) ? `+${won(p.id)}` : null) : phase === "vote" && votes ? String(votes) : null,
      selected: voting && chosen === p.id,
      note: notes.filter(Boolean).join(" · ") || undefined,
    };
  });
  const unpickable = [
    state.you,
    ...(revote?.kind === "split" ? slips.map((p) => p.id).filter((id) => !revote.candidates.includes(id)) : []),
  ];

  function field() {
    if (!round) {
      return (
        <RoomLobby
          code={state.code}
          players={state.players}
          minPlayers={state.minPlayers}
          maxPlayers={state.maxPlayers}
          palette={palette}
          invite={Boolean(room.join)}
          onToast={stage.setToast}
        />
      );
    }
    const when = `Round ${round.roundNo}`;
    const clues = (
      <ClueBoard
        key={phase === "discuss" ? moment : "clues"}
        slips={slips}
        palette={palette}
        onSelect={voting && !stage.cutOff ? (id) => moment && setChoice({ moment, id }) : undefined}
        disabledIds={unpickable}
      />
    );
    const peek = your ? (
      <HoldToPeek shape="bar" label="Hold to see your word">
        <WordCard word={your.secretIndex === null ? null : round.cells[your.secretIndex]} palette={palette} />
      </HoldToPeek>
    ) : null;

    switch (phase) {
      case "clues":
        return (
          <>
            <StageHeader when={when} title="One clue each">
              Prove you know the word. Don&apos;t give it to the Girgit.
            </StageHeader>
            <GirgitGrid cells={round.cells} />
            {peek}
            <WritingBoard
              slips={round.roster.map((p) => ({
                id: p.id,
                name: p.name,
                written: round.cluedBy.includes(p.id),
                away: seatOf(p.id)?.connected === false,
              }))}
            />
          </>
        );
      case "discuss":
        return (
          <>
            <StageHeader when={when} title="Find the Girgit">
              {opener(
                `${state.code}:${round.roundNo}`,
                round.clues.map((c) => ({ name: nameOf(c.playerId), clue: c.word })),
              )}
            </StageHeader>
            {clues}
            <GirgitGrid cells={round.cells} compact />
            {peek}
          </>
        );
      case "vote":
        return (
          <>
            <StageHeader when={when} title={beat?.title ?? ""}>
              {beat?.line}
            </StageHeader>
            {clues}
            <GirgitGrid cells={round.cells} compact />
          </>
        );
      case "escape":
        return (
          <>
            <StageHeader when={when} title={guessing ? "Which word was it?" : `${nameOf(round.accused)} is guessing`}>
              {guessing ? "One guess. The clues are all you've got." : "Eyes off the grid. They're watching where you look."}
            </StageHeader>
            <GirgitGrid
              cells={round.cells}
              pickedIndex={picked}
              onPick={guessing && !stage.cutOff ? (index) => moment && setCell({ moment, index }) : undefined}
            />
            {clues}
          </>
        );
      default:
        return (
          <>
            <StageHeader when={when} title={beat?.title ?? ""}>
              {beat?.line}
            </StageHeader>
            {revealed && round.secretIndex !== null ? (
              <p className="mx-auto w-fit bg-[var(--loud)] px-4 py-2 text-center text-[var(--on-loud)] shadow-[5px_5px_0_var(--shadow-ink)]">
                <span className="mb-caps block text-sm">The word</span>
                <span className="mb-display-sm text-4xl">{round.cells[round.secretIndex]}</span>
                {round.escapeGuess !== null && round.escapeGuess !== round.secretIndex ? (
                  <span className="block text-sm font-bold">They guessed {round.cells[round.escapeGuess]}</span>
                ) : null}
              </p>
            ) : null}
            {clues}
            <GirgitGrid cells={round.cells} markIndex={round.secretIndex} guessIndex={round.escapeGuess} compact />
          </>
        );
    }
  }

  function band() {
    if (stage.cutOff) return <CutOffBand online={stage.online} />;
    if (!round || phase === "reveal") {
      return (
        <StartBand
          isHost={isHost}
          host={nameOf(state.hostId)}
          players={state.players.length}
          minPlayers={state.minPlayers}
          first={!round}
          deal="Deal the grid"
          again="Next round"
          onStart={stage.start}
        />
      );
    }
    if (!your) return <BandNote detail="You're in next round">Pull up a chair</BandNote>;
    const lockedIn = `${round.votesIn} of ${round.roster.length} locked in`;
    switch (phase) {
      case "clues":
        return (
          <div className="mb-band relative flex-1 flex-col gap-3 px-4 py-4">
            {round.deadlineAt ? (
              <PhaseCountdown deadlineAt={round.deadlineAt} totalSeconds={state.settings.clueSeconds} label="Clues close in" />
            ) : null}
            {your.hasClued ? (
              <p className="mb-display-sm py-2 text-center text-xl">
                Clue&apos;s in. Waiting on {plural(round.cluesTotal - round.cluesIn, "poet", "poets")}
              </p>
            ) : (
              <ClueForm
                clue={draft?.roundNo === round.roundNo ? draft.clue : ""}
                onChange={(clue) => setDraft({ roundNo: round.roundNo, clue })}
                deadlineAt={round.deadlineAt}
                onSend={(word) => send({ type: "clue:submit", word }, "Clue's in, face down")}
              />
            )}
          </div>
        );
      case "discuss":
        return (
          <BandButton onClick={() => void send({ type: "vote:call" })} detail="When you've argued enough">
            Call the vote
          </BandButton>
        );
      case "vote":
        return voting ? (
          <>
            <BandButton
              onClick={() => chosen && void send({ type: "vote:cast", targetId: chosen }, `Locked in: ${nameOf(chosen)}`)}
              disabled={!chosen}
              detail={lockedIn}
              className="flex-[3]"
            >
              {chosen ? `It's ${nameOf(chosen)}` : "Pick someone"}
            </BandButton>
            {your.canStay ? (
              <BandButton onClick={() => void send({ type: "vote:stay" }, "Standing your ground")} detail="Same vote" className="flex-[2]">
                Stay
              </BandButton>
            ) : null}
          </>
        ) : (
          <BandNote detail={lockedIn}>Your vote&apos;s in</BandNote>
        );
      case "escape":
        return guessing ? (
          <BandButton
            onClick={() => picked !== null && void send({ type: "escape:guess", cellIndex: picked })}
            disabled={picked === null}
            detail={picked === null ? "Tap a word first" : "Final answer?"}
          >
            {picked === null ? "Call it" : round.cells[picked]}
          </BandButton>
        ) : (
          <BandNote detail="Nobody help them">Hold your breath</BandNote>
        );
      default:
        return null;
    }
  }

  return (
    <RoomStage
      title="Girgit"
      palette={palette}
      players={state.players}
      startsAt={state.startsAt}
      toast={stage.toast}
      beat={beat && moment && curtain.raised ? { ...beat, id: moment } : null}
      onLift={curtain.lift}
      rules={<GirgitRules />}
      backdrop={
        round ? undefined : <DitheredPhoto image={LOBBY_IMAGE} palette={GIRGIT_PALETTE} className="absolute inset-0 opacity-30" />
      }
      menu={
        <RoomMenu
          code={state.code}
          players={state.players}
          you={state.you}
          isHost={isHost}
          live={live}
          callOff="Ends this round. Nobody scores."
          kickCost="The round carries on without them, unless they were the Girgit."
          leaveCost="If you're the Girgit, the round ends and everyone else scores."
          onAbort={() => void stage.tell(room.abort(), "Round called off")}
          onKick={(p) => void stage.tell(room.kick(p.id), `${p.name} has left the building`)}
          onLeave={() => void room.leave()}
        >
          {isHost && phase === "vote" ? <MenuAction {...rescue} /> : null}
          <div className="space-y-2">
            <p className="mb-caps text-sm opacity-60">Word packs</p>
            <div className="flex flex-wrap gap-2">
              {PACKS.map((pk) => {
                const on = state.settings.packs.includes(pk.id);
                const packs = on ? state.settings.packs.filter((p) => p !== pk.id) : [...state.settings.packs, pk.id];
                return (
                  <Chip
                    key={pk.id}
                    active={on}
                    disabled={!isHost || packs.length === 0}
                    onClick={() => void stage.tell(room.configure({ packs }), `${pk.label} ${on ? "off" : "on"}`)}
                  >
                    {pk.label}
                  </Chip>
                );
              })}
            </div>
            <p className="text-sm opacity-70">{isHost ? "Takes effect on the next deal." : "The host picks these."}</p>
          </div>
          <div className="space-y-2">
            <p className="mb-caps text-sm opacity-60">Clue timer</p>
            <div className="flex flex-wrap gap-2">
              {CLUE_SECONDS_OPTIONS.map((n) => (
                <Chip
                  key={n}
                  active={state.settings.clueSeconds === n}
                  disabled={!isHost}
                  onClick={() => void stage.tell(room.configure({ clueSeconds: n }), `Clue timer: ${n}s`)}
                >
                  {n}s
                </Chip>
              ))}
            </div>
            <p className="text-sm opacity-70">{isHost ? "Changes the round already running." : "The host sets this."}</p>
          </div>
        </RoomMenu>
      }
      strip={!stage.cutOff && live ? <SleeperStrip names={asleep} rescue={isHost ? rescue : null} /> : null}
      band={band()}
    >
      {round ? <div className="mx-auto my-auto w-full max-w-md space-y-4">{field()}</div> : field()}
    </RoomStage>
  );
}
