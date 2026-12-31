"use client";

import { useState } from "react";
import { BandButton } from "@/components/layout/band-button";
import { DealScreen } from "@/components/room/deal-screen";
import { HoldToPeek } from "@/components/room/hold-to-peek";
import { useCurtain, type CurtainBeat } from "@/components/room/phase-curtain";
import { BandNote, CutOffBand, SleeperStrip, StartBand } from "@/components/room/room-band";
import { RoomLobby } from "@/components/room/room-lobby";
import { RoomMenu } from "@/components/room/room-menu";
import { RoomStage, StageHeader, useFreshDeal, useRoomStage, useTurnNudge } from "@/components/room/room-stage";
import { SeatBoard, type SeatSlip } from "@/components/room/seat-board";
import { PaperTrail } from "@/components/secret-hitler/paper-trail";
import { PolicyBoard } from "@/components/secret-hitler/policy-board";
import { PolicyHand } from "@/components/secret-hitler/policy-hand";
import { PARTY_PALETTE, RoleCard } from "@/components/secret-hitler/role-card";
import { SecretHitlerRules, shMixLine } from "@/components/secret-hitler/secret-hitler-rules";
import { Ticket } from "@/components/secret-hitler/ticket";
import { StitchedPanel } from "@/components/stitch/stitched-panel";
import { Button } from "@/components/ui/button";
import { plural, type Beat } from "@/content/beats";
import {
  POLICY_LABEL,
  POWER_LABEL,
  ROLE_LABEL,
  dealtBeat,
  enactedBeat,
  outcomeBeat,
  voteBeat,
} from "@/content/secret-hitler-copy";
import type { RoomHandle } from "@/lib/hooks/use-room";
import { paletteById } from "@/lib/palettes";
import { dayBreaks, gavel, nightFalls, revealHit } from "@/lib/sound-and-haptics";
import { cn } from "@/lib/utils";
import {
  partyOf,
  type Policy,
  type RoomStateOf,
  type ShAction,
  type ShPhase,
  type ShPublicPlayer,
  type ShPublicRound,
} from "@shared/protocol";

const PAGE = paletteById("ballot");

type ShRoom = RoomStateOf<"secret-hitler">;
type NameOf = (id: string) => string;

const enacted = (seed: string, policy: Policy, chaos: boolean, covered = false): CurtainBeat => ({
  ...enactedBeat(seed, policy, chaos, covered),
  palette: paletteById(PARTY_PALETTE[policy]),
  cue: policy === "liberal" ? dayBreaks : nightFalls,
});

function newsBeat(round: ShPublicRound, seed: string, nameOf: NameOf): CurtainBeat | null {
  const { news, outcome } = round;
  if (outcome) {
    const hitler = round.roster.find((p) => p.role === "hitler");
    return {
      ...outcomeBeat(outcome, hitler?.name ?? "Hitler"),
      faces: round.roster.filter((p) => p.role && partyOf(p.role) === outcome.winner).map((p) => ({ name: p.name })),
      palette: outcome.winner ? paletteById(PARTY_PALETTE[outcome.winner]) : undefined,
      cue: revealHit,
    };
  }
  switch (news.kind) {
    case "dealt":
      return { ...dealtBeat(seed), cue: gavel };
    case "vote": {
      const v = round.lastVote;
      if (!v) return null;
      return {
        ...voteBeat(seed, news.passed, nameOf(v.president), nameOf(v.chancellor)),
        ballots: v.ballots.map((b) => ({ id: b.voterId, name: nameOf(b.voterId), says: b.ja ? "Ja!" : "Nein", loud: b.ja })),
        cue: gavel,
      };
    }
    case "enacted":
      return enacted(seed, news.policy, news.chaos, news.covered);
    case "covered":
      return {
        title: "Picked blind",
        line: `${nameOf(news.targetId)}'s phone was asleep, so two of their three policies went to the Chancellor at random.`,
        cue: gavel,
      };
    case "passed-over":
      return {
        title: `${nameOf(news.targetId)} nodded off`,
        line: "Their turn is gone. The presidency moves on.",
        cue: gavel,
      };
    case "vetoed":
      return news.chaos
        ? enacted(seed, news.chaos, true)
        : { title: "Vetoed", line: "Both policies binned. That counts as a failed vote.", cue: gavel };
    case "veto-refused":
      return { title: "Veto refused", line: "The President said no. The Chancellor has to enact one.", cue: gavel };
    case "executed":
      return {
        title: `${nameOf(news.targetId)} is dead`,
        line: "They weren't Hitler. That's all anyone gets to know.",
        faces: [{ name: nameOf(news.targetId), stamp: "Executed" }],
        cue: revealHit,
      };
    case "special-election":
      return {
        title: "Special election",
        line: `${nameOf(news.targetId)} is President next, by appointment.`,
        faces: [{ name: nameOf(news.targetId) }],
        cue: gavel,
      };
    case "investigated":
      return {
        title: "Investigated",
        line: `The President has seen ${nameOf(news.targetId)}'s party card. Ask them about it.`,
        faces: [{ name: nameOf(news.targetId) }],
        cue: gavel,
      };
    case "peeked":
      return { title: "Peeked", line: "The President has seen the next three policies. Ask them about it.", cue: gavel };
  }
}

const COVERED: Record<Exclude<ShPhase, "over">, string> = {
  nominate: "Skipping them passes the presidency on.",
  vote: "Missing votes count as Nein.",
  president: "Covering picks two of their policies blind.",
  chancellor: "Covering enacts one of their policies blind.",
  veto: "Covering refuses the veto.",
  power: "Skipping them wastes the power.",
};

/** The Secret Hitler play surface: the government up for argument, the board, the table, and every vote on record. */
export function SecretHitlerRoomScreen({
  state,
  room,
  reconnecting,
}: {
  state: ShRoom;
  room: RoomHandle<"secret-hitler">;
  reconnecting: boolean;
}) {
  const { round, your, phase } = state;
  const deal = round ? `${state.code}:${round.roundNo}` : null;
  const turn = round ? `${deal}:${phase}:${round.president}:${round.chancellor ?? ""}:${round.terms.length}` : null;
  const moment = round
    ? `${deal}:${JSON.stringify(round.news)}:${round.terms.length}:${round.liberal}:${round.fascist}:${round.tracker}:${round.outcome?.reason ?? ""}`
    : null;
  const stage = useRoomStage(room, reconnecting);
  const curtain = useCurtain(moment);
  const card = useFreshDeal("secret-hitler", deal);
  const [choice, setChoice] = useState<{ turn: string; id: string } | null>(null);

  const isHost = state.hostId === state.you;
  const over = phase === "over";
  const live = round !== null && !over;
  const alive = your?.alive ?? false;
  const seatOf = (id: string) => state.players.find((s) => s.id === id);
  const nameOf: NameOf = (id) => round?.roster.find((p) => p.id === id)?.name ?? seatOf(id)?.name ?? "Someone";
  const chosen = choice?.turn === turn ? choice.id : null;
  const choose = (id: string) => turn && setChoice({ turn, id });
  const beat = round && moment ? newsBeat(round, moment, nameOf) : null;
  const send = (action: ShAction, done?: string) =>
    void stage.tell(room.act(action), done).then((ok) => (ok ? setChoice(null) : undefined));

  const president = round?.president ?? "";
  const chancellor = round?.chancellor ?? null;
  const youArePresident = alive && president === state.you;
  const power = round?.power ?? null;
  const picking = youArePresident && (phase === "nominate" || (phase === "power" && power !== null && power !== "peek"));
  const voting = phase === "vote";
  const yourMove =
    alive &&
    live &&
    ((voting && your?.vote === null) ||
      Boolean(your?.hand) ||
      (youArePresident && (phase === "nominate" || phase === "veto" || phase === "power")));
  useTurnNudge(yourMove && !curtain.raised && !card.fresh ? turn : null);

  const canTarget = (p: ShPublicPlayer) => {
    if (!picking || stage.cutOff || !p.alive || p.id === state.you) return false;
    if (phase === "nominate") return !p.termLimited;
    if (power === "investigate") return !p.investigated;
    return true;
  };

  const living = round?.roster.filter((p) => p.alive).length ?? 0;
  const votesIn = `${round?.roster.filter((p) => p.voted).length ?? 0} of ${living} in`;

  const slips: SeatSlip[] = (round?.roster ?? []).map((p) => {
    const seat = seatOf(p.id);
    const holds = p.id === president ? "President" : p.id === chancellor && phase !== "nominate" ? (voting ? "Nominee" : "Chancellor") : null;
    const notes = over
      ? [p.role ? ROLE_LABEL[p.role] : null, seat ? plural(seat.score, "win", "wins") : null]
      : [
          holds,
          voting && p.voted ? "voted" : null,
          p.termLimited && phase === "nominate" ? "just served, can't be Chancellor" : null,
          p.investigated ? "investigated" : null,
          p.notHitler ? "not Hitler" : null,
        ];
    const won = over && p.role && round?.outcome?.winner === partyOf(p.role);
    return {
      id: p.id,
      name: p.name,
      you: p.id === state.you,
      away: seat ? !seat.connected : false,
      out: !p.alive,
      stamp: p.alive ? undefined : "Executed",
      note: notes.filter(Boolean).join(" · ") || undefined,
      badge: won ? "+1" : null,
      selected: chosen === p.id,
      open: canTarget(p),
    };
  });

  const holdup = !live
    ? []
    : voting
      ? (round?.roster ?? []).filter((p) => p.alive && !p.voted).map((p) => p.id)
      : [phase === "chancellor" && chancellor ? chancellor : president];
  const asleep = holdup.filter((id) => seatOf(id)?.connected === false).map(nameOf);
  const rescue = isHost && round && phase !== "over" && phase !== "lobby"
    ? {
        label: phase === "nominate" || phase === "power" ? "Skip them" : voting ? "Count without" : "Cover them",
        detail: COVERED[phase],
        onClick: () => send({ type: "cover" }),
      }
    : null;

  const headline = (): Beat => {
    if (!round) return { title: "", line: "" };
    if (over) return beat ?? { title: "Game over", line: "" };
    const p = nameOf(president);
    const c = chancellor ? nameOf(chancellor) : "";
    switch (phase) {
      case "nominate":
        return youArePresident
          ? { title: "You're President", line: "Tap who you want as Chancellor. Then the table votes on the pair of you." }
          : { title: `${p} is President`, line: "They're picking a Chancellor. Lobby them." };
      case "vote":
        return { title: "Trust them?", line: "Ja puts them in charge. Votes flip together once everyone's in." };
      case "president":
        return your?.hand
          ? { title: "Bin one policy", line: "The other two go to your Chancellor. No talking till it's enacted." }
          : { title: "Not a word", line: `${p} is reading three policies and binning one.` };
      case "chancellor":
        return your?.hand
          ? { title: "Enact one policy", line: "It becomes law. The other is binned and nobody sees it but you." }
          : { title: "Not a word", line: `${c} has two policies and is choosing one.` };
      case "veto":
        return youArePresident
          ? { title: `${c} wants a veto`, line: "Agree and both are binned, but it counts as a failed vote. Refuse and they must enact one." }
          : { title: "Veto?", line: `${c} wants to bin both policies. ${p} decides.` };
      case "power": {
        if (!youArePresident) return { title: power ? POWER_LABEL[power] : "", line: `${p} is using a presidential power.` };
        switch (power) {
          case "investigate":
            return { title: "Investigate", line: "Tap someone to see their party card. Tell the table whatever you like." };
          case "special-election":
            return { title: "Special election", line: "Tap whoever you want as President next. After them, it goes back to your left." };
          case "peek":
            return { title: "Policy peek", line: "The next three policies, in order. Only you see them." };
          case "execute":
            return { title: "Shoot someone", line: "Tap a player. They're out for good. If it's Hitler, the Liberals win." };
          default:
            return { title: "", line: "" };
        }
      }
      default:
        return { title: "", line: "" };
    }
  };

  const news = round?.news;
  const checked = news?.kind === "investigated" ? your?.investigations.find((i) => i.playerId === news.targetId) : undefined;
  const index = chosen === null ? null : Number(chosen);

  function privatePanel() {
    if (!your || !alive || stage.cutOff) return null;
    if (your.hand) {
      return (
        <div className="space-y-2 text-center">
          <PolicyHand
            key={turn}
            policies={your.hand}
            chosen={index}
            onChoose={(i) => choose(String(i))}
            note={phase === "president" ? "Tap the one to throw away." : "Tap the one that becomes law."}
          />
          {your.canVeto ? (
            <Button variant="tertiary" size="sm" onClick={() => send({ type: "veto" }, "Veto requested")}>
              Ask to veto both
            </Button>
          ) : null}
        </div>
      );
    }
    if (your.peek) return <PolicyHand key={turn} policies={your.peek} note="Left is drawn first." />;
    if (checked) {
      return (
        <StitchedPanel title="For you alone">
          <p className="text-lg font-bold">
            {nameOf(checked.playerId)} is in the {POLICY_LABEL[checked.party]} party.
          </p>
          <p className="mt-1 text-sm opacity-85">Tell the truth, or don&apos;t. It stays written on your card.</p>
        </StitchedPanel>
      );
    }
    return null;
  }

  const target = chosen ? nameOf(chosen) : null;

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
          again="Play again"
          onStart={stage.start}
        />
      );
    }
    if (!your) return <BandNote detail="You're in next game">Pull up a chair</BandNote>;
    if (!alive) return <BandNote detail="No hints, no eyebrows">You&apos;re dead. Ghosts don&apos;t talk</BandNote>;

    const waiting = (id: string, doing: string) => <BandNote>{`${nameOf(id)} is ${doing}`}</BandNote>;

    switch (phase) {
      case "nominate":
        return youArePresident ? (
          <BandButton disabled={!chosen} onClick={() => chosen && send({ type: "nominate", targetId: chosen })}>
            {target ? `Nominate ${target}` : "Pick a Chancellor"}
          </BandButton>
        ) : (
          waiting(president, "choosing")
        );
      case "vote":
        return your.vote === null ? (
          <>
            <BandButton onClick={() => send({ type: "vote", ja: true })} detail="Trust them">
              Ja!
            </BandButton>
            <BandButton onClick={() => send({ type: "vote", ja: false })} detail="Not a chance">
              Nein
            </BandButton>
          </>
        ) : (
          <BandNote detail={votesIn}>You voted {your.vote ? "Ja" : "Nein"}</BandNote>
        );
      case "president":
      case "chancellor": {
        if (!your.hand) return waiting(phase === "president" ? president : (chancellor ?? ""), "deciding");
        const verb = phase === "president" ? "Bin" : "Enact";
        return (
          <BandButton
            disabled={index === null}
            detail={index === null ? "Turn them over and pick" : undefined}
            onClick={() =>
              index !== null &&
              send(
                { type: phase === "president" ? "discard" : "enact", index },
                phase === "president" ? "Passed to the Chancellor" : undefined,
              )
            }
          >
            {index === null ? `${verb} one` : `${verb} it`}
          </BandButton>
        );
      }
      case "veto":
        return youArePresident ? (
          <>
            <BandButton onClick={() => send({ type: "veto:answer", agree: true })} detail="Bin both">
              Agree
            </BandButton>
            <BandButton onClick={() => send({ type: "veto:answer", agree: false })} detail="They must pick">
              Refuse
            </BandButton>
          </>
        ) : (
          waiting(president, "deciding")
        );
      case "power":
        if (!youArePresident) return waiting(president, "deciding");
        if (power === "peek") return <BandButton onClick={() => send({ type: "peek:done" }, "Back on the deck")}>Done peeking</BandButton>;
        return (
          <BandButton
            disabled={!chosen}
            onClick={() => chosen && power && send({ type: power, targetId: chosen } as ShAction)}
            detail={power === "execute" && target ? "No undoing this one" : undefined}
          >
            {!target ? "Pick a player" : power === "execute" ? `Shoot ${target}` : power === "investigate" ? `Check ${target}` : `Appoint ${target}`}
          </BandButton>
        );
      default:
        return null;
    }
  }

  const head = headline();
  const panel = privatePanel();

  return (
    <>
      <RoomStage
        title="Secret Hitler"
        palette={PAGE}
        players={state.players}
        startsAt={state.startsAt}
        toast={stage.toast}
        beat={beat && moment && curtain.raised ? { ...beat, id: moment } : null}
        onLift={curtain.lift}
        rules={<SecretHitlerRules />}
        menu={
          <RoomMenu
            code={state.code}
            players={state.players}
            you={state.you}
            isHost={isHost}
            live={live}
            callOff="Ends this game with no winner, and shows every card."
            kickCost="It ends the game, because their secret role leaves with them."
            leaveCost="It ends the game for everyone, because your secret role leaves with you."
            onAbort={() => void stage.tell(room.abort(), "Game called off")}
            onKick={(p) => void stage.tell(room.kick(p.id), `${p.name} has left the building`)}
            onLeave={() => void room.leave()}
          />
        }
        strip={
          <>
            {round && your && live ? (
              <HoldToPeek shape="bar" label="Hold to see your role">
                <RoleCard your={your} nameOf={nameOf} />
              </HoldToPeek>
            ) : null}
            {!stage.cutOff && live ? <SleeperStrip names={asleep} rescue={rescue} /> : null}
          </>
        }
        band={band()}
      >
        {!round ? (
          <RoomLobby
            code={state.code}
            players={state.players}
            minPlayers={state.minPlayers}
            maxPlayers={state.maxPlayers}
            palette={PAGE}
            invite={Boolean(room.join)}
            onToast={stage.setToast}
          >
            {state.players.length >= state.minPlayers ? <p className="mb-caps text-sm">{shMixLine(state.players.length)}</p> : null}
          </RoomLobby>
        ) : (
          <div className="mx-auto flex w-full max-w-md flex-col gap-5 lg:grid lg:max-w-5xl lg:grid-cols-2 lg:gap-x-8">
            <div className="lg:col-span-2">
              <StageHeader when={over ? "Game over" : `Government ${round.terms.length + (phase === "nominate" || voting ? 1 : 0)}`} title={head.title}>
                {head.line}
              </StageHeader>
            </div>
            <div className={cn("space-y-5", picking && "order-last lg:order-none")}>
              {panel}
              {over || picking || panel ? null : (
                <Ticket
                  president={nameOf(president)}
                  chancellor={phase !== "nominate" && chancellor ? nameOf(chancellor) : null}
                  elected={!voting && phase !== "nominate"}
                  palette={PAGE}
                />
              )}
              <PolicyBoard
                board={round.board}
                liberal={round.liberal}
                fascist={round.fascist}
                tracker={round.tracker}
                deckCount={round.deckCount}
                discardCount={round.discardCount}
              />
            </div>
            <div className="space-y-5">
              <SeatBoard slips={slips} palette={PAGE} onSelect={choose} />
              <PaperTrail terms={round.terms} nameOf={nameOf} />
            </div>
          </div>
        )}
      </RoomStage>
      {live && your && card.fresh && !curtain.raised ? (
        <DealScreen name={nameOf(state.you)} palette={PAGE} onDone={card.done}>
          <RoleCard your={your} nameOf={nameOf} className="w-full" />
        </DealScreen>
      ) : null}
    </>
  );
}
