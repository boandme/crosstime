import { describe, expect, it } from "vitest";
import { EXAMPLES, evaluate } from "@/lib/crossing";
import { guidanceCheck } from "@/lib/guidance";

const arterial = EXAMPLES.find((e) => e.key === "arterial")!;

describe("MUTCD 4I.06 timing checks", () => {
  it("the 64 ft arterial meets all three, and still leaves 43% of women over 65 in the road", () => {
    const g = guidanceCheck(arterial);
    expect(g.items.map((i) => i.status)).toEqual(["meets", "meets", "meets"]);
    // (64 + 6) / 3 = 23.3, so 24 s needed against 26 s given
    expect(g.items[2]).toMatchObject({ given: 26, needed: 24 });
    expect(g.meetsAll).toBe(true);
    expect(Math.round(g.womenLeftAtMinimum * 100)).toBe(Math.round(evaluate(arterial).groups[0].failStart * 100));
  });
  it("a short WALK on a wide road fails the 3 ft/s total check and the extra time goes on the WALK", () => {
    const c = { ...arterial, travelLanes: 6, walkS: 4 };
    const g = guidanceCheck(c);
    // 6x11 + 2x8 + 4 = 86 ft: clearance 25 s, total needed (86 + 6) / 3 = 30.7 -> 31 s, given 29 s
    expect(g.items.find((i) => i.key === "walk")!.status).toBe("allowed");
    expect(g.items.find((i) => i.key === "total")).toMatchObject({ status: "short", given: 29, needed: 31 });
    expect(g.meetsAll).toBe(false);
    expect(g.minWalk).toBe(7);
  });
  it("needs a WALK longer than 7 s when the 3 ft/s check binds", () => {
    // 3.5 vs 3 ft/s: for L ft, clearance L/3.5, total (L+6)/3; WALK needed grows with length
    const c = { ...arterial, travelLanes: 10, laneWidthFt: 12, walkS: 7 }; // 140 ft: clearance 40 s, total (146) / 3 -> 49 s
    const g = guidanceCheck(c);
    expect(g.minWalk).toBe(9);
    expect(g.minTotalS).toBeGreaterThanOrEqual(g.items[2].needed);
  });
  it("a WALK under 4 s is short", () => {
    expect(guidanceCheck({ ...arterial, walkS: 3 }).items[1].status).toBe("short");
  });
});

import { rankedToCsv } from "@/lib/csv";
describe("ranked CSV with the guidance column", () => {
  it("writes yes or no", () => {
    const csv = rankedToCsv([{ name: "A", lengthFt: 64, totalS: 26, needS: 38, women: 0.43, men: 0.31, best: null, meetsGuidance: true }, { name: "B", lengthFt: 86, totalS: 29, needS: 50, women: 0.6, men: 0.5, best: null, meetsGuidance: false }]);
    expect(csv.split("\n")[0].endsWith("meets_mutcd_4i06_timing")).toBe(true);
    expect(csv.split("\n")[1].endsWith(",yes")).toBe(true);
    expect(csv.split("\n")[2].endsWith(",no")).toBe(true);
  });
});

import { crossingLengthFt, rankFixes, MIN_REFUGE_FT } from "@/lib/crossing";
describe("refuge width", () => {
  const narrow = { ...arterial, median: "refuge" as const, medianWidthFt: 4 };
  it("an island narrower than 6 ft is not counted as a safe stop", () => {
    expect(MIN_REFUGE_FT).toBe(6);
    expect(crossingLengthFt(narrow).toMedian).toBeNull();
    expect(crossingLengthFt({ ...narrow, medianWidthFt: 6 }).toMedian).not.toBeNull();
  });
  it("a narrow island still gets the refuge fix offered, at 6 ft", () => {
    const fix = rankFixes(narrow).fixes.find((f) => f.key === "refuge");
    expect(fix).toBeDefined();
    expect(fix!.lengthFt).toBeGreaterThanOrEqual(crossingLengthFt(narrow).total);
  });
});
