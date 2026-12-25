import type { Crossing } from "./crossing";
import { parseCrossing } from "./validate";

/** Short query keys, so a crossing fits in a link an advocate can paste into an email. */
const KEYS: [keyof Crossing, string][] = [
  ["travelLanes", "lanes"],
  ["laneWidthFt", "lw"],
  ["parkingLanes", "park"],
  ["bikeLanes", "bike"],
  ["median", "med"],
  ["medianWidthFt", "mw"],
  ["curbExtensions", "ext"],
  ["walkS", "walk"],
  ["clearanceFtPerS", "clr"],
  ["name", "name"],
];

export function crossingToQuery(c: Crossing): string {
  const q = new URLSearchParams();
  for (const [k, s] of KEYS) {
    const v = c[k];
    if (v === undefined || v === "") continue;
    q.set(s, typeof v === "boolean" ? (v ? "1" : "0") : String(v));
  }
  return q.toString();
}

/** Reads a crossing from a query string. Returns null when the link holds no crossing. Values are clamped like API input. */
export function crossingFromQuery(search: string): Crossing | null {
  const q = new URLSearchParams(search);
  if (!q.has("lanes")) return null;
  const raw: Record<string, unknown> = {};
  for (const [k, s] of KEYS) {
    const v = q.get(s);
    if (v === null) continue;
    if (k === "name" || k === "median") raw[k] = v;
    else if (k === "curbExtensions") raw[k] = v === "1";
    else raw[k] = Number(v);
  }
  return parseCrossing(raw);
}
