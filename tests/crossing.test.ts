import { describe, expect, it } from "vitest";
import { clearanceS, crossingLengthFt, evaluate, EXAMPLES, GROUPS, phi, rankFixes, sdFromShareBelow, zOf } from "@/lib/crossing";

describe("statistics", () => {
  it("normal CDF and its inverse agree", () => {
    for (const p of [0.05, 0.3, 0.5, 0.84, 0.93, 0.99]) expect(phi(zOf(p))).toBeCloseTo(p, 4);
    expect(zOf(0.84)).toBeCloseTo(0.994, 2);
  });
  it("group SDs reproduce Asher et al.'s shares below 1.2 m/s", () => {
    const w = GROUPS.find((g) => g.key === "older-women")!;
    const m = GROUPS.find((g) => g.key === "older-men")!;
    expect(phi((1.2 - w.mean) / w.sd)).toBeCloseTo(0.93, 3);
    expect(phi((1.2 - m.mean) / m.sd)).toBeCloseTo(0.84, 3);
    expect(sdFromShareBelow(0.9, 1.2, 0.84)).toBeCloseTo(0.302, 2);
  });
});

describe("geometry and timing", () => {
  const a = EXAMPLES[0];
  it("adds up the crossing and removes parking with curb extensions", () => {
    expect(crossingLengthFt(a).total).toBe(4 * 11 + 2 * 8 + 4);
    expect(crossingLengthFt({ ...a, curbExtensions: true }).total).toBe(4 * 11 + 4);
  });
  it("rounds clearance up to whole seconds", () => {
    expect(clearanceS(64, 3.5)).toBe(19);
    expect(clearanceS(70, 3.5)).toBe(20);
  });
  it("a walker at exactly the needed speed is the 50% point", () => {
    const r = evaluate(a, [{ key: "x", name: "x", mean: 0, sd: 0.1, source: "" }]);
    const need = r.groups[0].neededSpeed;
    const r2 = evaluate(a, [{ key: "x", name: "x", mean: need, sd: 0.1, source: "" }]);
    expect(r2.groups[0].failStart).toBeCloseTo(0.5, 6);
  });
  it("starting late is never better than starting at WALK", () => {
    for (const e of EXAMPLES) for (const g of evaluate(e).groups) expect(g.failLate).toBeGreaterThanOrEqual(g.failStart);
  });
});

describe("fixes", () => {
  it("every fix reduces the share stranded, and geometric fixes add no signal time", () => {
    const { base, fixes } = rankFixes(EXAMPLES[1]);
    for (const f of fixes) expect(f.groups[0].failStart).toBeLessThanOrEqual(base.groups[0].failStart + 1e-12);
    const refuge = fixes.find((f) => f.key === "refuge")!;
    expect(refuge.addedS).toBeLessThanOrEqual(0);
    expect(fixes.find((f) => f.key === "walk")!.addedS).toBe(5);
  });
  it("older women are stranded more often than older men on the same crossing", () => {
    const g = evaluate(EXAMPLES[0]).groups;
    expect(g[0].failStart).toBeGreaterThan(g[1].failStart);
  });
});

import { parseCrossingsCsv, CSV_HEADER } from "@/lib/csv";
describe("planner CSV", () => {
  it("parses rows, clamps values and skips bad lines", () => {
    const t = `${CSV_HEADER}\nMain & 1st,4,11,2,0,painted,4,no,7,3.5\nbroken,row\nOak & 9th,99,11,0,0,none,0,yes,7,3.5`;
    const r = parseCrossingsCsv(t);
    expect(r.rows.length).toBe(2);
    expect(r.rows[1].travelLanes).toBe(10);
    expect(r.rows[1].curbExtensions).toBe(true);
    expect(r.skipped).toEqual([3]);
  });
});

describe("timeToServe", () => {
  it("serves exactly the asked share when the signal gives that time", async () => {
    const { EXAMPLES, GROUPS, evaluate, timeToServe } = await import("@/lib/crossing");
    const c = EXAMPLES[0];
    const need = timeToServe(c, GROUPS[0], 0.85)!;
    // give WALK enough extra so that WALK + clearance = need
    const base = evaluate(c);
    const r = evaluate({ ...c, walkS: c.walkS + (need - base.totalS) });
    expect(r.groups[0].failStart).toBeCloseTo(0.15, 2);
    expect(need).toBeGreaterThan(base.totalS);
  });
});
