"use client";

import { useState } from "react";
import { Ghost } from "lucide-react";
import { BandButton } from "@/components/layout/band-button";
import { mafiaAwards } from "@/components/mafia/awards";
import { GameReplay } from "@/components/mafia/game-replay";
import { MafiaCard } from "@/components/mafia/mafia-card";
import { FATE_LABEL, MafiaRules, ROLE_LABEL, mixLine } from "@/components/mafia/mafia-rules";
import { AwardList } from "@/components/room/award-list";
import { DealScreen } from "@/components/room/deal-screen";
import { HoldToPeek } from "@/components/room/hold-to-peek";
import { useCurtain, type CurtainBeat } from "@/components/room/phase-curtain";
import { BandNote, CutOffBand, SleeperStrip, StartBand } from "@/components/room/room-band";
import { RoomLobby } from "@/components/room/room-lobby";
import { MenuAction, RoomMenu } from "@/components/room/room-menu";
import { RoomStage, StageHeader, useFreshDeal, useRoomStage } from "@/components/room/room-stage";
import { SeatBoard, type SeatSlip } from "@/components/room/seat-board";
import { listOf, plural } from "@/content/beats";
import { mafiaBeats, whisperLine } from "@/content/mafia-copy";
import type { RoomHandle } from "@/lib/hooks/use-room";
import { paletteById } from "@/lib/palettes";
import { dayBreaks, gavel, nightFalls, revealHit } from "@/lib/sound-and-haptics";
import {
  NO_ONE,
  sideOf,
  type MafiaAction,
  type MafiaPublicRound,
  type RoomStateOf,
  type VoteTarget,
} from "@shared/protocol";

const DAY = paletteById("cherry");
const NIGHT = paletteById("cobalt");

type MafiaRoom = RoomStateOf<"mafia">;

function beatFor(phase: MafiaRoom["phase"], round: MafiaPublicRound, seed: string): CurtainBeat | null {
  const player = (id: string | null) => round.roster.find((r) => r.id === id);
  const fallen = (id: string | null) => {
    const p = player(id);
    return p?.role ? { name: p.name, role: p.role } : null;
  };
  switch (phase) {
    case "night":
      return { ...(round.night === 1 ? mafiaBeats.dealt(seed) : mafiaBeats.night(seed)), cue: nightFalls };
    case "day": {
      const died = fallen(round.news?.died ?? null);
      return {
        ...mafiaBeats.morning(seed, died),
        faces: died ? [{ name: died.name, stamp: FATE_LABEL.killed }] : undefined,
        cue: died ? revealHit : dayBreaks,
      };
    }
    case "vote":
      return { ...mafiaBeats.vote(seed), cue: gavel };
    case "verdict": {
      const result = round.vote?.result;
      const out = fallen(result?.out ?? null);
      const says = (t: VoteTarget) => (t === NO_ONE ? "No one" : (player(t)?.name ?? "Someone"));
      return {
        ...mafiaBeats.verdict(seed, out),
        ballots: result?.ballots.map((b) => ({
          id: b.voterId,
          name: player(b.voterId)?.name ?? "Someone",
          says: says(b.targetId),
          loud: b.targetId === result.out,
        })),
        faces: out ? [{ name: out.name, stamp: FATE_LABEL.voted }] : undefined,
        cue: revealHit,
      };
    }
    case "over":
      return {
        ...mafiaBeats.over(seed, round.outcome ?? "aborted"),
        faces: round.roster.filter((p) => p.role && sideOf(p.role) === round.outcome).map((p) => ({ name: p.name })),
        cue: revealHit,
      };
    default:
      return null;
  }
}

/**
 * The Mafia play surface. Every living player's screen says the same words and offers the same
 * seats at night; what a pick means lives only on the hold-to-peek card. The dead keep playing:
 * they point at a suspect, and the living hear the favourite in the morning. The palette turns
 * cobalt at night and cherry by day.
 */
export function MafiaRoomScreen({
  state,
  room,
  reconnecting,
}: {
  state: MafiaRoom;
  room: RoomHandle<"mafia">;
  reconnecting: boolean;
}) {
  const { round, your, phase } = state;
  const deal = round ? `${state.code}:${round.roundNo}` : null;
  const moment = round ? `${deal}:${round.night}:${phase}` : null;
  const stage = useRoomStage(room, reconnecting);
  const curtain = useCurtain(moment);
  const card = useFreshDeal("mafia", deal);
  const [choice, setChoice] = useState<{ moment: string; id: string } | null>(null);

  const isHost = state.hostId === state.you;
  const alive = your?.alive ?? false;
  const over = phase === "over";
  const live = round !== null && !over;
  const night = phase === "night";
  const palette = night ? NIGHT : DAY;
  const beat = round && moment ? beatFor(phase, round, moment) : null;
  const seatOf = (id: string) => state.players.find((s) => s.id === id);
  const nameOf = (id: string) => round?.roster.find((p) => p.id === id)?.name ?? seatOf(id)?.name ?? "Someone";
  const send = (action: MafiaAction, done?: string) => void stage.tell(room.act(action), done);

  const picking = night && alive;
  const haunting = night && your !== null && !alive;
  const voting = phase === "vote" && alive && !your?.vote;
  const settled = picking ? your?.pick : haunting ? your?.whisper : phase === "vote" ? your?.vote : null;
  const chosen = choice?.moment === moment ? choice.id : null;
  const current = chosen ?? settled ?? null;
  const ballots = phase === "verdict" ? (round?.vote?.result?.ballots ?? []) : [];
  const against = (id: string) => ballots.filter((b) => b.targetId === id).map((b) => nameOf(b.voterId));

  const slips: SeatSlip[] = (round?.roster ?? []).map((p) => {
    const seat = seatOf(p.id);
    const won = over && p.role && round?.outcome === sideOf(p.role);
    const votes = against(p.id);
    const notes = [
      p.role ? ROLE_LABEL[p.role] : null,
      over && seat ? plural(seat.score, "pt", "pts") : null,
      votes.length ? `from ${listOf(votes)}` : null,
      phase === "vote" && round?.vote?.votedBy.includes(p.id) ? "voted" : null,
    ];
    return {
      id: p.id,
      name: p.name,
      you: p.id === state.you,
      away: seat ? !seat.connected : false,
      out: !p.alive,
      stamp: p.fate ? FATE_LABEL[p.fate] : undefined,
      note: notes.filter(Boolean).join(" · ") || undefined,
      badge: over ? (won ? "+1" : null) : votes.length ? String(votes.length) : null,
      selected: current === p.id,
      open: p.alive && !stage.cutOff && (picking || haunting || (voting && p.id !== state.you)),
    };
  });
  const abstained = against(NO_ONE);
  if (phase === "vote" || abstained.length) {
    slips.push({
      id: NO_ONE,
      name: "No one",
      abstain: true,
      note: abstained.length ? `from ${listOf(abstained)}` : "Nobody goes tonight",
      badge: abstained.length ? String(abstained.length) : null,
      selected: current === NO_ONE,
      open: voting && !stage.cutOff,
    });
  }

  const breathing = (round?.roster ?? []).filter((p) => p.alive);
  const allAsleep = breathing.length > 0 && breathing.every((p) => seatOf(p.id)?.connected === false);
  const asleep = breathing
    .filter((p) => seatOf(p.id)?.connected === false)
    .filter((p) => allAsleep || (night && (round?.waitingOn ?? 0) > 0) || (phase === "vote" && !round?.vote?.votedBy.includes(p.id)))
    .map((p) => p.name);
  const rescue = night
    ? {
        label: "Wake the town",
        detail: "Picks not made count for nothing.",
        onClick: () => send({ type: "night:end" }, "Rise and shine"),
      }
    : phase === "vote"
      ? {
          label: "Close the polls",
          detail: "Anyone still dithering forfeits their ballot.",
          onClick: () => send({ type: "vote:close" }, "Polls are closed"),
        }
      : phase === "day"
        ? { label: "Call the vote", detail: "Nobody left awake to argue.", onClick: () => send({ type: "vote:call" }) }
        : { label: "Bring on the night", detail: "Nobody left awake to argue.", onClick: () => send({ type: "night:fall" }) };

  const ballotsIn = `${round?.vote?.votesIn ?? 0} of ${round?.vote?.total ?? 0} ballots in`;

  function header() {
    if (!round) return null;
    const when = night ? `Night ${round.night}` : over ? "Game over" : `Day ${round.night}`;
    const whisper = round.news?.whisper;
    switch (phase) {
      case "night":
        return haunting ? (
          <StageHeader when={when} title="Haunt someone">
            Point at who you suspect. The living hear the ghosts&apos; favourite in the morning.
          </StageHeader>
        ) : (
          <StageHeader when={when} title={settled ? "Locked in. Act natural" : "Pick someone"}>
            Everybody picks, every night. What yours does is on your card.
          </StageHeader>
        );
      case "day":
        return (
          <div className="space-y-4">
            <StageHeader when={when} title="Talk it out">
              {round.news?.died ? `${nameOf(round.news.died)} is dead and somebody here did it.` : "Nobody died. Make of that what you will."}{" "}
              Accuse, defend, lie. Then vote.
            </StageHeader>
            {whisper ? (
              <p className="flex items-center gap-3 border-[length:var(--rule-thin)] border-dashed border-current px-3 py-2.5 text-left text-sm font-bold">
                <Ghost className="size-6 shrink-0" strokeWidth={2.25} aria-hidden />
                {whisperLine(nameOf(whisper))}
              </p>
            ) : null}
          </div>
        );
      case "vote":
        return (
          <StageHeader when={when} title="Who goes?">
            Most votes is out, and their card is turned over. A tie saves everyone.
          </StageHeader>
        );
      default:
        return beat ? (
          <StageHeader when={when} title={beat.title}>
            {beat.line}
          </StageHeader>
        ) : null;
    }
  }

  function band() {
    if (stage.cutOff) return <CutOffBand online={stage.online} />;
    if (!round || over) {
      return (
        <StartBand
          isHost={isHost}
          host={nameOf(state.hostId)}
          players={state.players.length}
          minPlayers={state.minPlayers}
          first={!round}
          deal="Deal the roles"
          again="Run it back"
          onStart={stage.start}
        />
      );
    }
    if (!your) return <BandNote detail="You're in next game">Pull up a chair</BandNote>;
    if (haunting) {
      const pointed = your.whisper !== null && (!chosen || chosen === your.whisper);
      return (
        <BandButton
          onClick={() => chosen && send({ type: "ghost:whisper", targetId: chosen }, "Boo. They'll hear it in the morning.")}
          disabled={!chosen || pointed}
          detail={your.whisper ? `Pointing at ${nameOf(your.whisper)}${pointed ? " · tap to switch" : ""}` : "Ghosts can't talk, but they can point"}
        >
          {pointed ? "Haunted" : "Haunt"}
        </BandButton>
      );
    }
    if (!alive) {
      return <BandNote detail="You get to haunt someone at nightfall">Ghosts don&apos;t talk</BandNote>;
    }
    switch (phase) {
      case "night": {
        const waiting = `Waiting on ${plural(round.waitingOn, "slowpoke", "slowpokes")}`;
        const changed = chosen !== null && chosen !== your.pick;
        return (
          <BandButton
            onClick={() => chosen && send({ type: "night:pick", targetId: chosen }, "Locked. Act natural.")}
            disabled={!changed}
            detail={your.pick && !changed ? `${waiting} · tap to switch` : waiting}
          >
            {your.pick ? (changed ? "Switch to them" : "Locked in") : "Lock it in"}
          </BandButton>
        );
      }
      case "day":
        return (
          <BandButton onClick={() => send({ type: "vote:call" })} detail="Anyone can call it">
            Put it to a vote
          </BandButton>
        );
      case "vote":
        return your.vote ? (
          <BandNote detail={ballotsIn}>You voted {your.vote === NO_ONE ? "for no one" : `out ${nameOf(your.vote)}`}</BandNote>
        ) : (
          <BandButton
            onClick={() => chosen && send({ type: "vote:cast", targetId: chosen }, "Ballot's in")}
            disabled={!chosen}
            detail={ballotsIn}
          >
            Cast it
          </BandButton>
        );
      case "verdict":
        return (
          <BandButton onClick={() => send({ type: "night:fall" })} detail="When everyone's done shouting">
            Bring on the night
          </BandButton>
        );
      default:
        return null;
    }
  }

  const face = (className?: string) =>
    your ? (
    <MafiaCard
      className={className}
      your={your}
      nameOf={nameOf}
      palette={palette}
      night={night}
      fate={round?.roster.find((p) => p.id === state.you)?.fate ?? null}
    />
  ) : null;

  return (
    <>
      <RoomStage
        title="Mafia"
        palette={palette}
        players={state.players}
        startsAt={state.startsAt}
        toast={stage.toast}
        beat={beat && moment && curtain.raised ? { ...beat, id: moment } : null}
        onLift={curtain.lift}
        rules={<MafiaRules />}
        menu={
          <RoomMenu
            code={state.code}
            players={state.players}
            you={state.you}
            isHost={isHost}
            live={live}
            callOff="Ends this game. Nobody scores, nobody saw anything."
            kickCost="They're out, and everyone sees what they were."
            leaveCost="You're out, and everyone sees what you were."
            onAbort={() => void stage.tell(room.abort(), "Game called off")}
            onKick={(p) => void stage.tell(room.kick(p.id), `${p.name} has left the building`)}
            onLeave={() => void room.leave()}
          >
            {isHost && (night || phase === "vote") ? <MenuAction {...rescue} /> : null}
          </RoomMenu>
        }
        overlay={
          round && your && !over ? (
            <HoldToPeek shape="tab" label="Your card" className="absolute right-0 bottom-6 z-20">
              {face()}
            </HoldToPeek>
          ) : null
        }
        strip={!stage.cutOff && live ? <SleeperStrip names={asleep} rescue={isHost ? rescue : null} /> : null}
        band={band()}
        fieldClassName={round ? "pb-44" : undefined}
      >
        {!round ? (
          <RoomLobby
            code={state.code}
            players={state.players}
            minPlayers={state.minPlayers}
            maxPlayers={state.maxPlayers}
            palette={palette}
            invite={Boolean(room.join)}
            onToast={stage.setToast}
          >
            {state.players.length >= state.minPlayers ? <p className="mb-caps text-sm">{mixLine(state.players.length)}</p> : null}
          </RoomLobby>
        ) : (
          <div className="mx-auto my-auto w-full max-w-md space-y-5">
            {header()}
            {over && round.replay ? (
              <AwardList
                palette={palette}
                awards={mafiaAwards(round.roster, round.replay).map((a) => ({ ...a, name: nameOf(a.playerId) }))}
              />
            ) : null}
            <SeatBoard
              key={moment}
              slips={slips}
              palette={palette}
              onSelect={(id) => moment && setChoice({ moment, id })}
            />
            {over && round.replay?.length ? (
              <section className="space-y-2 border-t-[length:var(--rule-thin)] border-current pt-3">
                <h3 className="mb-display-sm text-xl">The whole sordid story</h3>
                <GameReplay records={round.replay} nameOf={nameOf} />
              </section>
            ) : null}
          </div>
        )}
      </RoomStage>
      {live && your && card.fresh && !curtain.raised ? (
        <DealScreen name={nameOf(state.you)} palette={palette} onDone={card.done}>
          {face("w-full")}
        </DealScreen>
      ) : null}
    </>
  );
}
