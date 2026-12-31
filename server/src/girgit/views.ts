import type {
  GirgitPublicRound,
  GirgitYourRound,
  PlayerId,
} from "../../../shared/protocol";
import { tally, type RoundState } from "./engine";

const contested = (state: RoundState): Record<PlayerId, number> =>
  Object.fromEntries((state.candidates ?? []).map((p) => [p, state.tieVotes]));

/** Everything the room may see. The secret and the Girgit appear only at the reveal. */
export function publicRound(state: RoundState, roundNo: number): GirgitPublicRound {
  const revealed = state.phase === "reveal";
  const cluedBy = state.players.filter((p) => state.clues[p]);
  return {
    roundNo,
    roster: state.players.map((id) => ({ id, name: state.names?.[id] ?? "Someone" })),
    theme: state.theme,
    cells: state.cells,
    cluesIn: Object.keys(state.clues).length,
    cluesTotal: state.players.length,
    cluedBy,
    clues: state.phase === "clues" ? [] : cluedBy.map((p) => ({ playerId: p, word: state.clues[p] })),
    votedBy: state.voteOpen ? state.players.filter((p) => !state.pending.includes(p)) : state.players,
    voteCounts: state.voteOpen ? contested(state) : tally(state),
    deadlineAt: state.deadlineAt,
    skipped: state.skipped,
    voteOpen: state.voteOpen,
    votesIn: state.players.length - state.pending.length,
    revote: state.revoted && state.voteOpen
      ? {
          kind: state.candidates ? "split" : "dead-heat",
          candidates: state.candidates ?? [],
        }
      : null,
    votes: state.voteOpen
      ? null
      : Object.entries(state.votes).map(([voterId, targetId]) => ({ voterId, targetId })),
    accused: state.accused,
    outcome: state.outcome,
    girgitId: revealed ? state.girgit : null,
    secretIndex: revealed ? state.secretIndex : null,
    escapeGuess: revealed ? state.escapeGuess : null,
  };
}

export function yourRound(state: RoundState, playerId: PlayerId): GirgitYourRound {
  const isGirgit = playerId === state.girgit;
  return {
    isGirgit,
    secretIndex: isGirgit ? null : state.secretIndex,
    hasClued: Boolean(state.clues[playerId]),
    hasVoted: state.voteOpen ? !state.pending.includes(playerId) : true,
    canStay: state.voteOpen && state.candidates !== null && state.pending.includes(playerId) && Boolean(state.votes[playerId]),
  };
}
