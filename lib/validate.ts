import type { Crossing } from "./crossing";
import { EXAMPLES } from "./crossing";

const n = (v: unknown, lo: number, hi: number, d: number) => (typeof v === "number" && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d);

export function parseCrossing(v: unknown): Crossing {
  const r = (v ?? {}) as Record<string, unknown>;
  const d = EXAMPLES[0];
  return {
    name: typeof r.name === "string" ? r.name.slice(0, 80) : undefined,
    travelLanes: Math.round(n(r.travelLanes, 1, 10, d.travelLanes)),
    laneWidthFt: n(r.laneWidthFt, 8, 16, d.laneWidthFt),
    parkingLanes: Math.round(n(r.parkingLanes, 0, 2, d.parkingLanes)),
    parkingWidthFt: n(r.parkingWidthFt, 6, 12, d.parkingWidthFt),
    bikeLanes: Math.round(n(r.bikeLanes, 0, 2, 0)),
    bikeWidthFt: n(r.bikeWidthFt, 4, 8, 5),
    median: r.median === "refuge" || r.median === "painted" ? r.median : "none",
    medianWidthFt: n(r.medianWidthFt, 0, 30, 0),
    curbExtensions: r.curbExtensions === true,
    walkS: n(r.walkS, 4, 30, 7),
    clearanceFtPerS: n(r.clearanceFtPerS, 2.5, 4, 3.5),
  };
}
