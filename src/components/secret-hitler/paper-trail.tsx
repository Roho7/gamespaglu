import { ChevronDown } from "lucide-react";
import { PARTY_PALETTE } from "@/components/secret-hitler/role-card";
import { listOf } from "@/content/beats";
import { POLICY_LABEL, confession } from "@/content/secret-hitler-copy";
import { theme } from "@/lib/palettes";
import type { Policy, ShTerm } from "@shared/protocol";

function Verdict({ term }: { term: ShTerm }) {
  const policy = term.policy ?? term.chaos;
  const label = term.vetoed ? "Vetoed" : term.passed ? "In session" : "Rejected";
  if (!policy) return <span className="mb-display-sm shrink-0 px-2 text-lg opacity-75">{label}</span>;
  return (
    <span
      {...theme(PARTY_PALETTE[policy])}
      className="mb-display-sm shrink-0 bg-[var(--cw-base)] px-2 pt-1 pb-0.5 text-lg leading-none text-[var(--cw-shadow)]"
    >
      {term.chaos ? "Chaos: " : ""}
      {POLICY_LABEL[policy]}
    </span>
  );
}

function Tiles({ label, policies }: { label: string; policies: Policy[] }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      {label}
      <span role="img" aria-label={policies.map((p) => POLICY_LABEL[p]).join(", ")} className="flex gap-0.5">
        {policies.map((p, i) => (
          <span key={i} {...theme(PARTY_PALETTE[p])} className="h-4 w-3 bg-[var(--cw-base)]" />
        ))}
      </span>
    </span>
  );
}

/**
 * Every government so far, newest first: who ran, who backed them, and what came out. Once the game
 * is over each one also confesses what it was really holding.
 */
export function PaperTrail({ terms, nameOf }: { terms: ShTerm[]; nameOf: (id: string) => string }) {
  if (terms.length === 0) return null;
  const said = (term: ShTerm, ja: boolean) => listOf(term.ballots.filter((b) => b.ja === ja).map((b) => nameOf(b.voterId)), "nobody");
  return (
    <section className="space-y-1.5">
      <h3 className="mb-display-sm text-xl">The paper trail</h3>
      <ol className="border-t-[length:var(--rule-thin)] border-current">
        {terms.map((_, back) => {
          const at = terms.length - 1 - back;
          const term = terms[at];
          const truth = confession(term, nameOf(term.president), nameOf(term.chancellor));
          return (
            <li key={at} className="border-b border-dashed border-current/50">
              <details open={back === 0} className="group">
                <summary className="flex cursor-pointer list-none items-center gap-2 py-2 [&::-webkit-details-marker]:hidden">
                  <ChevronDown className="size-4 shrink-0 transition-transform group-open:rotate-180" strokeWidth={3} aria-hidden />
                  <span className="min-w-0 flex-1 truncate font-bold">
                    {nameOf(term.president)} &amp; {nameOf(term.chancellor)}
                  </span>
                  <Verdict term={term} />
                </summary>
                <div className="space-y-0.5 pb-2.5 pl-6 text-sm font-semibold">
                  <p>Ja: {said(term, true)}</p>
                  <p>Nein: {said(term, false)}</p>
                </div>
              </details>
              {truth && term.drawn && term.handed ? (
                <div className="space-y-1 pb-2.5 pl-6 text-sm">
                  <p className="font-bold text-[var(--cw-highlight)]">{truth}</p>
                  <p className="flex flex-wrap gap-x-4 font-semibold">
                    <Tiles label="Drew" policies={term.drawn} />
                    <Tiles label="Passed on" policies={term.handed} />
                  </p>
                </div>
              ) : null}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
