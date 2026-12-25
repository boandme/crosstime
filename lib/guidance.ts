import { clearanceS, crossingLengthFt, evaluate, GROUPS, type Crossing } from "./crossing";

/**
 * The three timing checks in the federal MUTCD (11th edition, 2023), Section 4I.06, Pedestrian Intervals and Signal Phases.
 * All three are Guidance ("should"), not Standards. Distances are curb to curb as CrossTime measures them, or to the refuge
 * island when there is one (CrossTime treats the island as a two-stage crossing).
 *  - Paragraph 7: pedestrian clearance time lets someone who steps off as WALK ends cross at 3.5 ft/s.
 *  - Paragraphs 11 and 12: WALK at least 7 s; as short as 4 s if pedestrian volumes and characteristics allow.
 *  - Paragraph 14: WALK plus clearance lets someone who starts 6 ft behind the curb as WALK begins cross at 3 ft/s;
 *    any extra time goes on the WALK.
 */
export interface GuidanceItem {
  key: "clearance" | "walk" | "total";
  rule: string;
  /** "meets", "short", or "allowed" (a 4 to 6 s WALK, permitted where volumes and characteristics allow) */
  status: "meets" | "short" | "allowed";
  given: number;
  needed: number;
}

export function guidanceCheck(c: Crossing) {
  const { total, toMedian } = crossingLengthFt(c);
  const dist = toMedian ?? total;
  const C = clearanceS(total, c.clearanceFtPerS);
  const clearanceNeeded = clearanceS(dist, 3.5);
  const totalNeeded = Math.ceil((dist + 6) / 3 - 1e-9);
  const T = c.walkS + C;
  const items: GuidanceItem[] = [
    { key: "clearance", rule: "Clearance at 3.5 ft/s", status: C >= clearanceNeeded ? "meets" : "short", given: C, needed: clearanceNeeded },
    { key: "walk", rule: "WALK of 7 s (4 s if few need longer)", status: c.walkS >= 7 ? "meets" : c.walkS >= 4 ? "allowed" : "short", given: c.walkS, needed: 7 },
    { key: "total", rule: "WALK + clearance at 3 ft/s from 6 ft behind the curb", status: T >= totalNeeded ? "meets" : "short", given: T, needed: totalNeeded },
  ];
  const meetsAll = items.every((i) => i.status !== "short");
  // the shortest timing that meets all three, keeping the clearance speed: extra time goes on the WALK (paragraph 14)
  const minWalk = Math.max(7, totalNeeded - Math.max(C, clearanceNeeded));
  const minimal: Crossing = { ...c, walkS: minWalk, clearanceFtPerS: Math.min(c.clearanceFtPerS, 3.5) };
  const atMinimum = evaluate(minimal, GROUPS).groups[0].failStart;
  return { items, meetsAll, minWalk, minTotalS: minWalk + clearanceS(total, minimal.clearanceFtPerS), womenLeftAtMinimum: atMinimum };
}
