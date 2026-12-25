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

export interface RankedRow { name: string; lengthFt: number; totalS: number; needS?: number | null; women: number; men: number; best: { name: string; women: number; addedS: number } | null; meetsGuidance?: boolean }

const cell = (v: string | number) => {
  const s = String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

/** The ranked list as CSV, for a planner's spreadsheet or a capital-plan memo. Shares are whole percents. */
export function rankedToCsv(rows: RankedRow[]): string {
  const head = "rank,crossing,length_ft,ped_time_s,time_85pct_need_s,women_65_in_road_pct,men_65_in_road_pct,best_fix,women_after_best_fix_pct,best_fix_added_s,meets_mutcd_4i06_timing";
  const lines = rows.map((r, i) =>
    [i + 1, r.name, Math.round(r.lengthFt), r.totalS, r.needS ?? "", Math.round(r.women * 100), Math.round(r.men * 100), r.best?.name ?? "", r.best ? Math.round(r.best.women * 100) : "", r.best ? r.best.addedS : "", r.meetsGuidance === undefined ? "" : r.meetsGuidance ? "yes" : "no"].map(cell).join(","),
  );
  return [head, ...lines].join("\n") + "\n";
}
