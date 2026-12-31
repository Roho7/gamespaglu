"use client";

import { useState } from "react";
import { BandButton } from "@/components/layout/band-button";
import { MarqueeBanner } from "@/components/layout/marquee-banner";
import { HoldToPeek } from "@/components/room/hold-to-peek";
import { useCurtain, type CurtainBeat } from "@/components/room/phase-curtain";
import { PlayerAvatar } from "@/components/room/player-avatar";
import { BandNote, CutOffBand, SleeperStrip, StartBand } from "@/components/room/room-band";
import { RoomLobby } from "@/components/room/room-lobby";
import { MenuAction, RoomMenu } from "@/components/room/room-menu";
import { RoomStage, StageHeader, useRoomStage, useTurnNudge } from "@/components/room/room-stage";
import { SeatBoard, type SeatSlip } from "@/components/room/seat-board";
import { AccuseDrawer } from "@/components/tiktiki/accuse-drawer";
import { PlaceCardFace } from "@/components/tiktiki/place-card";
import { PlaceList } from "@/components/tiktiki/place-list";
import { PlacesDrawer } from "@/components/tiktiki/places-drawer";
import { QuestionPrompt } from "@/components/tiktiki/question-prompt";
import { RoundClock } from "@/components/tiktiki/round-clock";
import { TiktikiRules } from "@/components/tiktiki/tiktiki-rules";
import { Chip } from "@/components/ui/controls";
import { listOf, plural } from "@/content/beats";
import { ASK_RULE, NOT_A_LIZARD, tiktikiBeats } from "@/content/tiktiki-copy";
import type { RoomHandle } from "@/lib/hooks/use-room";
import { paletteById } from "@/lib/palettes";
import { dayBreaks, gavel, revealHit } from "@/lib/sound-and-haptics";
import {
  ROUND_MINUTES_OPTIONS,
  SCORE_RIGHT_GUESS,
  placeName,
  thePlace,
  type PlaceId,
  type RoomStateOf,
  type TiktikiAction,
  type TiktikiPublicRound,
} from "@shared/protocol";

const NEON = paletteById("neon");
const LEMON = paletteById("lemon");

type TiktikiRoom = RoomStateOf<"tiktiki">;
type NameOf = (id: string) => string;

const missed = (round: TiktikiPublicRound) => round.guessId !== round.placeId;

const townWon = (round: TiktikiPublicRound) =>
  round.outcome === "fled" || ((round.outcome === "caught" || round.outcome === "bold") && missed(round));

function overBeat(round: TiktikiPublicRound, seed: string, nameOf: NameOf): CurtainBeat {
  if (round.outcome === "aborted" || !round.placeId || !round.tiktikiId) {
    return { ...tiktikiBeats.over(seed, "aborted", {}), cue: revealHit };
  }
  const tiktiki = nameOf(round.tiktikiId);
  const result =
    round.outcome === "fled"
      ? "fled"
      : round.outcome === "bold"
        ? missed(round) ? "blown" : "bold"
        : townWon(round) ? "town" : "escaped";
  return {
    ...tiktikiBeats.over(seed, result, {
      tiktiki,
      place: thePlace(round.placeId),
      guess: round.guessId ? thePlace(round.guessId) : "nothing at all",
    }),
    faces: [{ name: tiktiki, stamp: townWon(round) ? "Squashed" : undefined }],
    cue: revealHit,
  };
}

function beatFor(phase: TiktikiRoom["phase"], round: TiktikiPublicRound, seed: string, nameOf: NameOf): CurtainBeat | null {
  const trial = round.trial;
  const ballots = trial?.ballots?.map((b) => ({
    id: b.voterId,
    name: nameOf(b.voterId),
    says: b.guilty ? "Guilty" : "Innocent",
    loud: b.guilty,
  }));
  const accused = trial ? nameOf(trial.accusedId) : "";
  switch (phase) {
    case "questioning":
      return trial?.convicted === false
        ? {
            ...tiktikiBeats.acquitted(
              seed,
              accused,
              listOf((trial.ballots ?? []).filter((b) => !b.guilty).map((b) => nameOf(b.voterId)), "Somebody"),
            ),
            ballots,
            cue: dayBreaks,
          }
        : {
            ...(round.accusers.length ? tiktikiBeats.bolted(seed) : tiktikiBeats.deal(seed, nameOf(round.firstAskerId))),
            cue: dayBreaks,
          };
    case "accusation":
      return trial
        ? { ...tiktikiBeats.trial(seed, nameOf(trial.accuserId), accused), faces: [{ name: accused, stamp: "Accused" }], cue: gavel }
        : null;
    case "guess": {
      const { ending } = round;
      if (!ending || ending === "bold" || ending === "fled") return null;
      return {
        ...tiktikiBeats.unmasked(seed, ending, round.tiktikiId ? nameOf(round.tiktikiId) : "", accused),
        ballots: ending === "clock" ? undefined : ballots,
        faces: ending === "clock" ? undefined : [{ name: accused, stamp: ending === "caught" ? "Tiktiki" : "Innocent" }],
        cue: revealHit,
      };
    }
    case "over":
      return overBeat(round, seed, nameOf);
    default:
      return null;
  }
}

/**
 * The Tiktiki play surface. During questioning it is a clock, the turn sign and one hold-to-peek
 * card, the same on every phone; the places are a drawer away. A trial freezes the clock and asks
 * everyone else for a verdict. Rounds end on the Tiktiki's guess, or the moment they blow their cover.
 */
export function TiktikiRoomScreen({
  state,
  room,
  reconnecting,
}: {
  state: TiktikiRoom;
  room: RoomHandle<"tiktiki">;
  reconnecting: boolean;
}) {
  const { round, your, phase } = state;
  const moment = round ? `${state.code}:${round.roundNo}:${phase}:${round.accusers.length}` : null;
  const stage = useRoomStage(room, reconnecting);
  const curtain = useCurtain(moment);
  const [guess, setGuess] = useState<{ moment: string; id: PlaceId } | null>(null);

  const isHost = state.hostId === state.you;
  const live = round !== null && phase !== "over";
  const palette = round && phase === "over" && round.outcome !== "aborted" && townWon(round) ? LEMON : NEON;
  const seatOf = (id: string) => state.players.find((s) => s.id === id);
  const nameOf: NameOf = (id) => round?.roster.find((p) => p.id === id)?.name ?? seatOf(id)?.name ?? "Someone";
  const beat = round && moment ? beatFor(phase, round, moment, nameOf) : null;
  const trial = round?.trial ?? null;
  const playing = Boolean(your) && Boolean(round?.roster.find((p) => p.id === state.you)?.present);
  const chosen = guess?.moment === moment ? guess.id : null;
  const send = (action: TiktikiAction, done?: string) => void stage.tell(room.act(action), done);

  const judging = phase === "accusation" && playing && trial?.accusedId !== state.you && your?.verdict === null;
  const guessing = phase === "guess" && your?.tiktiki === true;
  useTurnNudge(!curtain.raised && (judging || guessing) ? moment : null);

  const asleep = (round?.roster ?? [])
    .filter((p) => p.present && seatOf(p.id)?.connected === false)
    .filter((p) =>
      phase === "accusation"
        ? p.id !== trial?.accusedId && !trial?.votedBy.includes(p.id)
        : phase === "guess" && p.id === round?.tiktikiId,
    )
    .map((p) => p.name);
  const rescue =
    phase === "guess"
      ? {
          label: "Call time",
          detail: "No guess, no bonus.",
          onClick: () => send({ type: "guess:forfeit" }, "Time's up"),
        }
      : {
          label: "Bang the gavel",
          detail: "Missing votes count as innocent.",
          onClick: () => send({ type: "verdict:close" }, "Gavel's down"),
        };

  const votesIn = trial ? `${trial.votedBy.length} of ${trial.total} votes in` : "";

  const callPlace = (placeId: PlaceId) =>
    your?.tiktiki ? send({ type: "guess", placeId }) : stage.setToast(NOT_A_LIZARD);

  function band() {
    if (stage.cutOff) return <CutOffBand online={stage.online} />;
    if (!round || phase === "over") {
      return (
        <StartBand
          isHost={isHost}
          host={nameOf(state.hostId)}
          players={state.players.length}
          minPlayers={state.minPlayers}
          first={!round}
          deal="Deal the cards"
          again="Run it back"
          onStart={stage.start}
        />
      );
    }
    if (!your || !playing) return <BandNote detail="You're in next round">Pull up a chair</BandNote>;
    switch (phase) {
      case "questioning":
        return (
          <AccuseDrawer
            key={moment}
            suspects={round.roster
              .filter((p) => p.present && p.id !== state.you)
              .map((p) => ({ id: p.id, name: p.name, away: !seatOf(p.id)?.connected }))}
            palette={palette}
            used={round.accusers.includes(state.you)}
            onAccuse={(id) => send({ type: "accuse", targetId: id })}
          />
        );
      case "accusation":
        if (trial?.accusedId === state.you) {
          return <BandNote detail={votesIn}>They&apos;re onto you. Look innocent.</BandNote>;
        }
        if (your.verdict !== null) {
          return <BandNote detail={votesIn}>You said {your.verdict ? "guilty" : "innocent"}</BandNote>;
        }
        return (
          <>
            <BandButton onClick={() => send({ type: "verdict", guilty: true })} detail="Lock 'em up">
              Guilty
            </BandButton>
            <BandButton onClick={() => send({ type: "verdict", guilty: false })} detail="Let 'em go">
              Innocent
            </BandButton>
          </>
        );
      case "guess":
        return guessing ? (
          <BandButton
            onClick={() => chosen && send({ type: "guess", placeId: chosen })}
            disabled={!chosen}
            detail={chosen ? "Final answer?" : "Tap a place first"}
          >
            {chosen ? placeName(chosen) : "Call it"}
          </BandButton>
        ) : (
          <BandNote detail="Nobody help them">{round.tiktikiId ? nameOf(round.tiktikiId) : "The Tiktiki"} is guessing…</BandNote>
        );
      default:
        return null;
    }
  }

  const cardFace = your ? (your.tiktiki ? null : your.placeId) : undefined;
  const card =
    cardFace !== undefined && playing ? (
      <HoldToPeek shape="card" label="Hold to peek" className="mx-auto">
        <PlaceCardFace face={cardFace} palette={palette} className="w-[min(20rem,82vw)]" />
      </HoldToPeek>
    ) : null;

  const portrait = (id: string) => (
    <span className="size-28 overflow-hidden border-[length:var(--rule-thin)] border-[color:var(--cw-secondary)] bg-[var(--loud)] shadow-[5px_5px_0_var(--shadow-ink)]">
      <PlayerAvatar seed={nameOf(id)} palette={palette} className="size-full scale-125" />
    </span>
  );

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
        >
          {isHost ? (
            <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
              <span className="mb-caps text-sm opacity-70">Clock</span>
              {ROUND_MINUTES_OPTIONS.map((m) => (
                <Chip
                  key={m}
                  active={state.settings.roundMinutes === m}
                  onClick={() => void stage.tell(room.configure({ roundMinutes: m }))}
                >
                  {m} min
                </Chip>
              ))}
            </div>
          ) : (
            <p className="mb-caps text-sm">{state.settings.roundMinutes}-minute rounds</p>
          )}
        </RoomLobby>
      );
    }

    switch (phase) {
      case "questioning":
        return (
          <div className="mx-auto my-auto flex w-full max-w-md flex-col items-center gap-6">
            <RoundClock deadlineAt={round.deadlineAt} msLeft={round.msLeft} roundMs={round.roundMs} />
            <MarqueeBanner
              headline={round.accusers.length ? "Back to the questions" : `${nameOf(round.firstAskerId)} asks first`}
              detail={ASK_RULE}
              className="w-full"
            />
            {card}
            <QuestionPrompt />
          </div>
        );
      case "accusation":
        return trial ? (
          <div className="mx-auto my-auto flex w-full max-w-md flex-col items-center gap-5">
            {portrait(trial.accusedId)}
            <StageHeader
              when="Clock stopped"
              title={trial.accusedId === state.you ? "You're on trial" : `${nameOf(trial.accusedId)} is on trial`}
            >
              {trial.accusedId === state.you
                ? "Talk your way out. One vote for innocent and you walk."
                : `${nameOf(trial.accuserId)} says guilty. Everyone has to agree, or they walk.`}
            </StageHeader>
            {card}
          </div>
        ) : null;
      case "guess":
        return guessing ? (
          <div className="mx-auto w-full max-w-md space-y-4">
            <StageHeader when="One guess" title="Where are we?">
              Name the place for {plural(SCORE_RIGHT_GUESS, "point", "points")}.
            </StageHeader>
            <PlaceList places={round.suspects} selected={chosen} onTap={(id) => moment && setGuess({ moment, id })} />
          </div>
        ) : (
          <div className="mx-auto my-auto flex w-full max-w-md flex-col items-center gap-5">
            {round.tiktikiId ? portrait(round.tiktikiId) : null}
            <StageHeader when="One guess" title={beat?.title ?? ""}>
              {beat?.line}
            </StageHeader>
          </div>
        );
      case "over": {
        const slips: SeatSlip[] = round.roster.map((p) => {
          const seat = seatOf(p.id);
          const got = round.points?.[p.id] ?? 0;
          return {
            id: p.id,
            name: p.name,
            you: p.id === state.you,
            away: !p.present,
            note: [p.id === round.tiktikiId ? "Tiktiki" : null, seat ? plural(seat.score, "pt", "pts") : null].filter(Boolean).join(" · "),
            badge: got ? `+${got}` : null,
            selected: p.id === round.tiktikiId,
          };
        });
        return (
          <div className="mx-auto w-full max-w-md space-y-5">
            <StageHeader when={`Round ${round.roundNo}`} title={beat?.title ?? ""}>
              {beat?.line}
            </StageHeader>
            {round.placeId && round.outcome !== "aborted" ? (
              <PlaceCardFace face={round.placeId} palette={palette} className="mx-auto w-44 -rotate-[0.4deg]" />
            ) : null}
            <SeatBoard slips={slips} palette={palette} />
          </div>
        );
      }
      default:
        return null;
    }
  }

  return (
    <RoomStage
      title="Tiktiki"
      palette={palette}
      players={state.players}
      startsAt={state.startsAt}
      toast={stage.toast}
      beat={beat && moment && curtain.raised ? { ...beat, id: moment } : null}
      onLift={curtain.lift}
      rules={<TiktikiRules />}
      corners={
        live ? (
          <PlacesDrawer
            key={round.roundNo}
            places={round.suspects}
            onCall={phase === "questioning" && playing && !stage.cutOff ? callPlace : undefined}
          />
        ) : null
      }
      menu={
        <RoomMenu
          code={state.code}
          players={state.players}
          you={state.you}
          isHost={isHost}
          live={live}
          callOff="Ends this round. Nobody scores, nobody heard anything."
          kickCost="The round carries on without them, unless they were the Tiktiki."
          leaveCost="If you're the Tiktiki, the round ends and everyone else scores."
          onAbort={() => void stage.tell(room.abort(), "Round called off")}
          onKick={(p) => void stage.tell(room.kick(p.id), `${p.name} has left the building`)}
          onLeave={() => void room.leave()}
        >
          {isHost && phase === "accusation" ? <MenuAction {...rescue} /> : null}
        </RoomMenu>
      }
      strip={!stage.cutOff && live ? <SleeperStrip names={asleep} rescue={isHost ? rescue : null} /> : null}
      band={band()}
    >
      {field()}
    </RoomStage>
  );
}
