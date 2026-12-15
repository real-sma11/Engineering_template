// facts-hash.mjs — the one definition of "the facts that matter" for the summary step.
// collect.mjs uses it to say whether the AI summary is current; summarize.mjs uses it to
// decide whether a new summary is needed. Node built-ins only.
import { createHash } from 'node:crypto';

export function factsOf(data) {
  const d = data || {};
  return {
    active: (d.active?.plans || []).map((p) => [
      p.plan,
      p.stage,
      p.tasks?.done ?? null,
      p.tasks?.total ?? null,
      p.pr?.number ?? null,
      p.pr?.checks?.overall ?? null,
    ]),
    human: (d.needsYou?.items || []).map((h) => [h.what, h.kind, h.since ?? null]),
    running: (d.runs?.inProgress || []).map((r) => [r.id, r.name, r.branch]),
    merged: (d.merged?.list || []).map((m) => m.hash),
    waves: (d.waves?.list || []).map((w) => [w.id, w.counts?.done ?? 0, w.counts?.inflight ?? 0]),
    defects: (d.defects?.list || []).map((x) => [x.what, x.state]),
  };
}

export function factsHash(data) {
  return createHash('sha256').update(JSON.stringify(factsOf(data))).digest('hex').slice(0, 16);
}
