/** Crossing geometry, pedestrian signal timing and walking-speed distributions. Distances in feet, speeds in m/s unless noted. */
export const FT = 0.3048;

export interface Crossing {
  name?: string;
  travelLanes: number;
  laneWidthFt: number;
  parkingLanes: number; // 0..2
  parkingWidthFt: number;
  bikeLanes: number; // 0..2
  bikeWidthFt: number;
  median: "none" | "painted" | "refuge";
  medianWidthFt: number;
  curbExtensions: boolean;
  walkS: number;
  clearanceFtPerS: number; // 3.5 typical, 3.0 slower
}

export interface Group {
  key: string;
  name: string;
  mean: number; // m/s
  sd: number; // m/s
  source: string;
}

/** Inverse standard normal CDF (Acklam's rational approximation). */
export function zOf(p: number): number {
  const a = [-39.69683028665376, 220.9460984245205, -275.9285104469687, 138.357751867269, -30.66479806614716, 2.506628277459239];
  const b = [-54.47609879822406, 161.5858368580409, -155.6989798598866, 66.80131188771972, -13.28068155288572];
  const c = [-0.007784894002430293, -0.3223964580411365, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783];
  const d = [0.007784695709041462, 0.3224671290700398, 2.445134137142996, 3.754408661907416];
  const pl = 0.02425;
  if (p < pl) {
    const q = Math.sqrt(-2 * Math.log(p));
    return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
  }
  if (p > 1 - pl) return -zOf(1 - p);
  const q = p - 0.5;
  const r = q * q;
  return ((((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q) / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
}

/** Standard normal CDF (Abramowitz-Stegun 7.1.26 via erf). */
export function phi(x: number): number {
  const t = 1 / (1 + 0.3275911 * Math.abs(x / Math.SQRT2));
  const y = 1 - (((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t) * Math.exp(-(x * x) / 2);
  return x >= 0 ? (1 + y) / 2 : (1 - y) / 2;
}

/**
 * SD of a normal walking-speed distribution from its mean and the share below a threshold:
 * P(v < t) = p  =>  sd = (t - mean) / z(p).
 */
export function sdFromShareBelow(mean: number, threshold: number, share: number): number {
  return (threshold - mean) / zOf(share);
}

/** Asher et al. 2012 (Age Ageing): adults 65+, England. Mean 0.9 (men) / 0.8 (women) m/s; 84% / 93% below 1.2 m/s. */
export const GROUPS: Group[] = [
  { key: "older-women", name: "Women 65+", mean: 0.8, sd: sdFromShareBelow(0.8, 1.2, 0.93), source: "Asher et al. 2012" },
  { key: "older-men", name: "Men 65+", mean: 0.9, sd: sdFromShareBelow(0.9, 1.2, 0.84), source: "Asher et al. 2012" },
];

/** A raised island narrower than this is no safe place to wait with a walker or a wheelchair (NACTO Urban Street Design Guide: at least 6 ft; FHWA Traffic Calming ePrimer: at least 6 ft to serve as a refuge). */
export const MIN_REFUGE_FT = 6;

export function crossingLengthFt(c: Crossing): { total: number; toMedian: number | null } {
  const parking = c.curbExtensions ? 0 : c.parkingLanes * c.parkingWidthFt;
  const lanes = c.travelLanes * c.laneWidthFt + c.bikeLanes * c.bikeWidthFt + parking;
  const median = c.median === "none" ? 0 : c.medianWidthFt;
  const total = lanes + median;
  return { total, toMedian: c.median === "refuge" && c.medianWidthFt >= MIN_REFUGE_FT ? lanes / 2 : null };
}

export function clearanceS(lengthFt: number, ftPerS: number): number {
  return Math.ceil(lengthFt / ftPerS - 1e-9);
}

export interface GroupResult {
  key: string;
  name: string;
  /** share who can't reach the far curb (or the refuge, if there is one) if they step off at the start of WALK */
  failStart: number;
  /** ... if they step off as WALK ends */
  failLate: number;
  /** median walker: seconds needed minus seconds available, starting at WALK */
  medianShortS: number;
  neededSpeed: number;
}

function share(g: { mean: number; sd: number }, vNeeded: number): number {
  if (g.sd <= 0) return g.mean < vNeeded ? 1 : 0;
  return phi((vNeeded - g.mean) / g.sd);
}

export function evaluate(c: Crossing, groups: Group[] = GROUPS) {
  const { total, toMedian } = crossingLengthFt(c);
  const C = clearanceS(total, c.clearanceFtPerS);
  const T = c.walkS + C;
  // with a refuge island, reaching the island counts as reaching safety
  const safeFt = toMedian ?? total;
  const vStart = (safeFt * FT) / T;
  const vLate = (safeFt * FT) / C;
  const res: GroupResult[] = groups.map((g) => ({
    key: g.key,
    name: g.name,
    failStart: share(g, vStart),
    failLate: share(g, vLate),
    medianShortS: (total * FT) / g.mean - T,
    neededSpeed: vStart,
  }));
  return { lengthFt: total, toMedianFt: toMedian, clearanceS: C, totalS: T, groups: res };
}

export interface Fix {
  key: string;
  name: string;
  detail: string;
  applies: (c: Crossing) => boolean;
  apply: (c: Crossing) => Crossing;
}

export const FIXES: Fix[] = [
  {
    key: "curb",
    name: "Curb extensions",
    detail: "Build out the corners across the parking lanes, so the crossing is shorter.",
    applies: (c) => c.parkingLanes > 0 && !c.curbExtensions,
    apply: (c) => ({ ...c, curbExtensions: true }),
  },
  {
    key: "refuge",
    name: "Pedestrian refuge island",
    detail: "A raised median island (6 ft) where slower walkers can wait safely halfway.",
    applies: (c) => !(c.median === "refuge" && c.medianWidthFt >= MIN_REFUGE_FT) && c.travelLanes >= 3,
    apply: (c) => ({ ...c, median: "refuge", medianWidthFt: Math.max(6, c.median === "painted" ? c.medianWidthFt : 6) }),
  },
  {
    key: "diet",
    name: "Road diet (4 → 3 lanes)",
    detail: "Two travel lanes plus a centre turn lane in place of four lanes.",
    applies: (c) => c.travelLanes === 4,
    apply: (c) => ({ ...c, travelLanes: 3 }),
  },
  {
    key: "slow",
    name: "Time clearance at 3.0 ft/s",
    detail: "Use the slower walking speed for the flashing DON'T WALK.",
    applies: (c) => c.clearanceFtPerS > 3.0,
    apply: (c) => ({ ...c, clearanceFtPerS: 3.0 }),
  },
  {
    key: "walk",
    name: "Longer WALK (+5 s)",
    detail: "Lengthen the steady WALK interval by five seconds.",
    applies: () => true,
    apply: (c) => ({ ...c, walkS: c.walkS + 5 }),
  },
];

export function rankFixes(c: Crossing, groups: Group[] = GROUPS) {
  const base = evaluate(c, groups);
  const out = FIXES.filter((f) => f.applies(c)).map((f) => {
    const r = evaluate(f.apply(c), groups);
    return {
      key: f.key,
      name: f.name,
      detail: f.detail,
      lengthFt: r.lengthFt,
      addedS: r.totalS - base.totalS,
      groups: r.groups,
      helped: base.groups[0].failStart - r.groups[0].failStart,
    };
  });
  // combined geometric package
  const geo = FIXES.filter((f) => ["curb", "refuge", "diet"].includes(f.key) && f.applies(c));
  if (geo.length > 1) {
    const cc = geo.reduce((x, f) => f.apply(x), c);
    const r = evaluate(cc, groups);
    out.push({ key: "geo", name: "All street-design changes", detail: geo.map((g) => g.name.toLowerCase()).join(" + "), lengthFt: r.lengthFt, addedS: r.totalS - base.totalS, groups: r.groups, helped: base.groups[0].failStart - r.groups[0].failStart });
  }
  out.sort((a, b) => b.helped - a.helped || a.addedS - b.addedS);
  return { base, fixes: out };
}

export const EXAMPLES: (Crossing & { key: string; blurb: string })[] = [
  { key: "arterial", name: "4-lane arterial with parking", blurb: "Four 11 ft travel lanes, parking both sides, painted median.", travelLanes: 4, laneWidthFt: 11, parkingLanes: 2, parkingWidthFt: 8, bikeLanes: 0, bikeWidthFt: 5, median: "painted", medianWidthFt: 4, curbExtensions: false, walkS: 7, clearanceFtPerS: 3.5 },
  { key: "suburban", name: "6-lane suburban road", blurb: "Six 12 ft lanes and a 10 ft painted median, no parking.", travelLanes: 6, laneWidthFt: 12, parkingLanes: 0, parkingWidthFt: 8, bikeLanes: 2, bikeWidthFt: 5, median: "painted", medianWidthFt: 10, curbExtensions: false, walkS: 7, clearanceFtPerS: 3.5 },
  { key: "main", name: "2-lane main street", blurb: "Two 11 ft lanes with parking both sides.", travelLanes: 2, laneWidthFt: 11, parkingLanes: 2, parkingWidthFt: 8, bikeLanes: 0, bikeWidthFt: 5, median: "none", medianWidthFt: 0, curbExtensions: false, walkS: 7, clearanceFtPerS: 3.5 },
];

/**
 * Seconds of WALK + clearance needed so that a given share of a group, stepping off at the start of WALK,
 * reaches the far curb (or the refuge island, if there is one). Uses the group's normal speed distribution:
 * the slowest walker served is the (1 − share) quantile.
 */
export function timeToServe(c: Crossing, g: Group, share = 0.85): number | null {
  const { total, toMedian } = crossingLengthFt(c);
  const v = g.mean + zOf(1 - share) * g.sd;
  if (!(v > 0)) return null;
  return ((toMedian ?? total) * FT) / v;
}

/**
 * Where the walker at a given speed quantile is when cross traffic gets a green, stepping off at the start of WALK.
 * Returns feet from the near curb, or null if that walker has already reached safety (far curb or refuge island).
 */
export function positionAtGreenFt(c: Crossing, g: Group, quantile = 0.15): number | null {
  const { total, toMedian } = crossingLengthFt(c);
  const T = c.walkS + clearanceS(total, c.clearanceFtPerS);
  const v = Math.max(0, g.mean + zOf(quantile) * g.sd);
  const ft = (v * T) / FT;
  return ft >= (toMedian ?? total) ? null : ft;
}
