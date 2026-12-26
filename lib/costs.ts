import { rankFixes, type Crossing } from "./crossing";

/**
 * What each change costs to build, from two public sources:
 * - Caltrans, Pedestrian Safety Countermeasures Toolbox (June 2019), Table 3, Relative Countermeasure Cost:
 *   $ under $10,000, $$ $10,000 to $100,000, $$$ over $100,000.
 * - Bushell, Poole, Rodriguez, Zegeer, Costs for Pedestrian and Bicyclist Infrastructure Improvements (UNC HSRC for FHWA, 2013):
 *   curb extension / choker / bulb-out, median $10,150 each, range $1,070 to $41,170, 28 observations, 2012 dollars.
 */
export type Band = 1 | 2 | 3;

export const BAND_LABEL: Record<Band, string> = {
  1: "under $10,000",
  2: "$10,000 to $100,000",
  3: "over $100,000",
};
export const BAND_SIGN: Record<Band, string> = { 1: "$", 2: "$$", 3: "$$$" };

export interface FixCost {
  band: Band;
  /** the Caltrans countermeasure the band comes from */
  item: string;
  /** a cheaper quick-build version Caltrans lists, if any */
  quick?: string;
  /** a dollar estimate for this crossing, where a per-unit price was published */
  dollars?: string;
}

export const CURB_EXT_MEDIAN = 10150;
export const CURB_EXT_MIN = 1070;
export const CURB_EXT_MAX = 41170;

const usd = (n: number) => `$${Math.round(n).toLocaleString("en-US")}`;

export const COSTS: Record<string, FixCost> = {
  curb: {
    band: 2,
    item: "Curb Extensions",
    quick: "paint and plastic curb extension, under $10,000",
    dollars: `about ${usd(2 * CURB_EXT_MEDIAN)} for the two ends (US median ${usd(CURB_EXT_MEDIAN)} each, range ${usd(CURB_EXT_MIN)} to ${usd(CURB_EXT_MAX)}, 2012 dollars)`,
  },
  refuge: { band: 2, item: "Pedestrian Refuge Island", quick: "paint and plastic refuge area, under $10,000" },
  diet: { band: 3, item: "Road Diet" },
  slow: { band: 1, item: "Extend Pedestrian Crossing Time" },
  walk: { band: 1, item: "Extend Pedestrian Crossing Time" },
};

export function costOf(key: string, detail = ""): FixCost {
  if (COSTS[key]) return COSTS[key];
  // the combined street-design package costs as much as its dearest part
  const parts = Object.keys(COSTS).filter((k) => ["curb", "refuge", "diet"].includes(k) && detail.includes(k === "curb" ? "curb" : k === "refuge" ? "refuge" : "road diet"));
  const band = Math.max(1, ...parts.map((k) => COSTS[k].band)) as Band;
  return { band, item: parts.map((k) => COSTS[k].item).join(" + ") };
}

export interface CostedFix {
  key: string;
  name: string;
  stranded: number;
  addedS: number;
  cost: FixCost;
}

export interface CostPlan {
  stranded: number;
  fixes: CostedFix[];
  /** the least costly change that leaves 15% or fewer of women over 65 in the road and adds no signal time */
  cheapestFree: CostedFix | null;
  /** the least costly change that leaves 15% or fewer, whatever it does to signal time */
  cheapestAny: CostedFix | null;
  /** for each cost band, the fewest women over 65 left in the road by any one change in that band */
  bestByBand: { band: Band; fix: CostedFix | null }[];
}

const byCost = (a: CostedFix, b: CostedFix) => a.cost.band - b.cost.band || a.addedS - b.addedS || a.stranded - b.stranded;

/** Every ranked fix with its cost, and the cheapest way to serve 85% of women over 65. */
export function costPlan(c: Crossing, target = 0.15): CostPlan {
  const { base, fixes } = rankFixes(c);
  const costed: CostedFix[] = fixes.map((f) => ({ key: f.key, name: f.name, stranded: f.groups[0].failStart, addedS: f.addedS, cost: costOf(f.key, f.detail) }));
  const serving = costed.filter((f) => f.stranded <= target).sort(byCost);
  const cheapestFree = serving.find((f) => f.addedS <= 0) ?? null;
  const cheapestAny = serving[0] ?? null;
  const bestByBand = ([1, 2, 3] as Band[]).map((band) => ({
    band,
    fix: costed.filter((f) => f.cost.band === band).sort((a, b) => a.stranded - b.stranded || a.addedS - b.addedS)[0] ?? null,
  }));
  return { stranded: base.groups[0].failStart, fixes: costed, cheapestFree, cheapestAny, bestByBand };
}

const NOUN: Record<string, string> = {
  curb: "curb extensions",
  refuge: "a pedestrian refuge island",
  diet: "a road diet (4 to 3 lanes)",
  slow: "a 3.0 ft/s clearance",
  walk: "5 s more WALK",
  geo: "all the street-design changes together",
};
const noun = (f: CostedFix) => NOUN[f.key] ?? f.name.toLowerCase();

/** One sentence on what serving 85% of women over 65 would cost, for the result page, printout and note to the city. */
export function costSentence(p: CostPlan, target = 0.15): string {
  const pct = (x: number) => `${Math.round(x * 100)}%`;
  if (p.stranded <= target) return `No change is needed to serve 85% of women over 65 here.`;
  const f = p.cheapestFree;
  if (f) {
    const quick = f.cost.quick ? ` A ${f.cost.quick.split(",")[0]} can test it first for under $10,000.` : "";
    return `The least costly change that serves 85% of women over 65 without adding signal time is ${noun(f)} (${BAND_LABEL[f.cost.band]}), which leaves ${pct(f.stranded)} in the road.${quick}`;
  }
  const a = p.cheapestAny;
  if (a) return `Only ${noun(a)} serves 85% of women over 65 on its own (${BAND_LABEL[a.cost.band]}), at ${a.addedS} s more per cycle.`;
  return `No single change serves 85% of women over 65 here; combine a street-design change with more WALK time.`;
}
