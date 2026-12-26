import type { Crossing } from "./crossing";
import { parseCrossing } from "./validate";

export const CSV_HEADER = "name,travel_lanes,lane_width_ft,parking_lanes,bike_lanes,median,median_width_ft,curb_extensions,walk_s,clearance_ft_per_s";

const COLS = CSV_HEADER.split(",");

/** Split one CSV line, honouring double quotes ("Main St, at 5th" stays one field). */
export function splitCsvLine(line: string, sep = ","): string[] {
  const out: string[] = [];
  let cur = "";
  let q = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (q) {
      if (c === '"' && line[i + 1] === '"') { cur += '"'; i++; }
      else if (c === '"') q = false;
      else cur += c;
    } else if (c === '"') q = true;
    else if (c === sep) { out.push(cur.trim()); cur = ""; }
    else cur += c;
  }
  out.push(cur.trim());
  return out;
}

/** Median words a planner might use: "raised", "island" mean a refuge; "flush", "striped" a painted median. */
const medianWord = (x: string) => {
  const m = x.toLowerCase();
  if (/refuge|raised|island|curbed/.test(m)) return "refuge";
  if (/paint|flush|strip/.test(m)) return "painted";
  return "none";
};

/**
 * Parse a planner CSV. With a header row the columns may come in any order (names as CSV_HEADER);
 * without one they must follow CSV_HEADER. Commas or semicolons, quoted fields allowed.
 * Returns crossings and the line numbers that were skipped.
 */
export function parseCrossingsCsv(text: string): { rows: Crossing[]; skipped: number[] } {
  const lines = text.replace(/^\uFEFF/, "").split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const rows: Crossing[] = [];
  const skipped: number[] = [];
  const sep = lines[0] && lines[0].split(";").length > lines[0].split(",").length ? ";" : ",";
  let idx: number[] = COLS.map((_, k) => k);
  lines.forEach((line, i) => {
    const f = splitCsvLine(line, sep);
    if (i === 0 && /name/i.test(line)) {
      const head = f.map((h) => h.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, ""));
      const found = COLS.map((c) => head.indexOf(c));
      if (found.every((k) => k >= 0)) idx = found;
      return;
    }
    if (f.length < 10) return skipped.push(i + 1);
    const g = (c: number) => f[idx[c]] ?? "";
    // "11 ft", "7 s", "3.5 ft/s" read as their number; with semicolons, a decimal comma ("3,5") is a decimal point
    const num = (x: string) => {
      if (x === "") return undefined;
      let t = x.replace(/\s*(?:ft\/s|ft|feet|'|s|sec|secs|seconds)\.?$/i, "");
      if (sep === ";") t = t.replace(/^(\d+),(\d+)$/, "$1.$2");
      return Number(t);
    };
    const vals = [1, 2, 3, 4, 6, 8, 9].map((k) => num(g(k)));
    if (vals.some((v) => v !== undefined && !Number.isFinite(v))) return skipped.push(i + 1);
    rows.push(
      parseCrossing({
        name: g(0),
        travelLanes: num(g(1)),
        laneWidthFt: num(g(2)),
        parkingLanes: num(g(3)),
        bikeLanes: num(g(4)),
        median: medianWord(g(5)),
        medianWidthFt: num(g(6)),
        curbExtensions: /^(y|yes|true|1)$/i.test(g(7)),
        walkS: num(g(8)),
        clearanceFtPerS: num(g(9)),
      }),
    );
  });
  return { rows: rows.slice(0, 500), skipped };
}

export interface RankedRow { name: string; lengthFt: number; totalS: number; needS?: number | null; women: number; men: number; best: { name: string; women: number; addedS: number } | null; meetsGuidance?: boolean; cheap?: { name: string; band: number; bandLabel: string; women: number; addedS: number } | null }

const cell = (v: string | number) => {
  const s = String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

/** The ranked list as CSV, for a planner's spreadsheet or a capital-plan memo. Shares are whole percents. */
export function rankedToCsv(rows: RankedRow[]): string {
  const head = "rank,crossing,length_ft,ped_time_s,time_85pct_need_s,women_65_in_road_pct,men_65_in_road_pct,best_fix,women_after_best_fix_pct,best_fix_added_s,meets_mutcd_4i06_timing,least_cost_fix_for_85pct,least_cost_fix_band";
  const lines = rows.map((r, i) =>
    [i + 1, r.name, Math.round(r.lengthFt), r.totalS, r.needS ?? "", Math.round(r.women * 100), Math.round(r.men * 100), r.best?.name ?? "", r.best ? Math.round(r.best.women * 100) : "", r.best ? r.best.addedS : "", r.meetsGuidance === undefined ? "" : r.meetsGuidance ? "yes" : "no", r.cheap === undefined ? "" : r.cheap === null ? "none needed" : r.cheap.name || "no single change", r.cheap?.bandLabel ?? ""].map(cell).join(","),
  );
  return [head, ...lines].join("\n") + "\n";
}
