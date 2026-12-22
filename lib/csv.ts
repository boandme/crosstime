import type { Crossing } from "./crossing";
import { parseCrossing } from "./validate";

export const CSV_HEADER = "name,travel_lanes,lane_width_ft,parking_lanes,bike_lanes,median,median_width_ft,curb_extensions,walk_s,clearance_ft_per_s";

/** Parse a planner CSV (header as CSV_HEADER). Returns crossings and the line numbers that were skipped. */
export function parseCrossingsCsv(text: string): { rows: Crossing[]; skipped: number[] } {
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const rows: Crossing[] = [];
  const skipped: number[] = [];
  lines.forEach((line, i) => {
    if (i === 0 && /name/i.test(line)) return;
    const f = line.split(",").map((x) => x.trim());
    if (f.length < 10) return skipped.push(i + 1);
    const num = (x: string) => (x === "" ? undefined : Number(x));
    const vals = [1, 2, 3, 4, 6, 8, 9].map((k) => num(f[k]));
    if (vals.some((v) => v !== undefined && !Number.isFinite(v))) return skipped.push(i + 1);
    rows.push(
      parseCrossing({
        name: f[0],
        travelLanes: num(f[1]),
        laneWidthFt: num(f[2]),
        parkingLanes: num(f[3]),
        bikeLanes: num(f[4]),
        median: f[5].toLowerCase(),
        medianWidthFt: num(f[6]),
        curbExtensions: /^(y|yes|true|1)$/i.test(f[7]),
        walkS: num(f[8]),
        clearanceFtPerS: num(f[9]),
      }),
    );
  });
  return { rows: rows.slice(0, 500), skipped };
}
