import { GROUPS, rankFixes, timeToServe, type Crossing } from "./crossing";

export interface Advice {
  /** true when at least 85% of women over 65 already finish */
  ok: boolean;
  stranded: number;
  /** best single change that adds no signal time, if any helps */
  first: { key: string; name: string; detail: string; stranded: number; savesS: number } | null;
  /** extra WALK seconds that would let 85% of women over 65 finish with the street as built */
  extraWalkS: number | null;
  /** the request to put to the city, in one sentence */
  ask: string;
}

const pct = (x: number) => `${Math.round(x * 100)}%`;
const PHRASE: Record<string, string> = { curb: "curb extensions", refuge: "a pedestrian refuge island", diet: "a road diet (4 to 3 lanes)" };

/** Turns a crossing's result into what to do first, for an engineer or an advocate writing to one. */
export function advise(c: Crossing): Advice {
  const { base, fixes } = rankFixes(c);
  const stranded = base.groups[0].failStart;
  const need = timeToServe(c, GROUPS[0], 0.85);
  const extraWalkS = need === null ? null : Math.max(0, Math.ceil(need - base.totalS - 1e-9));
  const ok = stranded <= 0.15;
  const free = fixes
    .filter((f) => f.key !== "geo" && f.addedS <= 0 && f.helped > 0.005)
    .sort((a, b) => a.groups[0].failStart - b.groups[0].failStart || a.addedS - b.addedS)[0];
  const first = free ? { key: free.key, name: free.name, detail: free.detail, stranded: free.groups[0].failStart, savesS: -free.addedS } : null;
  let ask: string;
  if (ok) ask = `Keep the current timing: about ${pct(1 - stranded)} of women over 65 ${base.toMedianFt ? "reach the refuge island" : "finish crossing"} in time.`;
  else if (first && first.stranded <= 0.15)
    ask = `Ask for ${PHRASE[first.key] ?? first.name.toLowerCase()} here. That would cut the share of women over 65 left in the road from ${pct(stranded)} to ${pct(first.stranded)} without taking time from drivers.`;
  else if (first && extraWalkS)
    ask = `Ask for ${PHRASE[first.key] ?? first.name.toLowerCase()} and, until it is built, ${extraWalkS} s more WALK. Together they serve most older walkers.`;
  else if (extraWalkS) ask = `Ask for ${extraWalkS} s more WALK time, so that 85% of women over 65 can finish crossing.`;
  else ask = `Ask the city to review the pedestrian timing at this crossing.`;
  return { ok, stranded, first, extraWalkS, ask };
}
