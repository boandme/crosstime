import { describe, expect, it } from "vitest";
import { advise } from "@/lib/advice";
import { crossingToQuery, crossingFromQuery } from "@/lib/share";
import { EXAMPLES, GROUPS, evaluate, positionAtGreenFt, timeToServe } from "@/lib/crossing";

describe("advice", () => {
  it("recommends a change that adds no signal time on the arterial example", () => {
    const a = advise(EXAMPLES[0]);
    expect(a.ok).toBe(false);
    expect(a.first).not.toBeNull();
    expect(a.first!.savesS).toBeGreaterThanOrEqual(0);
    expect(a.first!.stranded).toBeLessThan(a.stranded);
    expect(a.ask).toMatch(/^Ask for /);
  });
  it("extra WALK equals the time needed for 85% minus what the signal gives", () => {
    const c = EXAMPLES[0];
    const a = advise(c);
    expect(a.extraWalkS).toBe(Math.ceil(timeToServe(c, GROUPS[0])! - evaluate(c).totalS));
    // adding that WALK brings the share stranded to 15% or less
    expect(evaluate({ ...c, walkS: c.walkS + a.extraWalkS! }).groups[0].failStart).toBeLessThanOrEqual(0.15 + 1e-6);
  });
  it("says to keep the timing when 85% already finish", () => {
    const a = advise({ ...EXAMPLES[2], walkS: 25 });
    expect(a.ok).toBe(true);
    expect(a.ask).toMatch(/^Keep/);
  });
});

describe("share links", () => {
  it("round-trips a crossing through the query string", () => {
    for (const c of EXAMPLES) {
      const { key: _k, blurb: _b, ...x } = c;
      expect(crossingFromQuery(crossingToQuery(x))).toEqual({ ...x, parkingWidthFt: 8, bikeWidthFt: 5 });
    }
  });
  it("ignores links without a crossing and clamps bad values", () => {
    expect(crossingFromQuery("?utm=1")).toBeNull();
    const c = crossingFromQuery("lanes=40&walk=abc&med=tunnel")!;
    expect(c.travelLanes).toBe(10);
    expect(c.walkS).toBe(7);
    expect(c.median).toBe("none");
  });
});

describe("position when cross traffic gets a green", () => {
  it("places the slowest 15% of women short of the far curb on the arterial", () => {
    const c = EXAMPLES[0];
    const ft = positionAtGreenFt(c, GROUPS[0])!;
    expect(ft).toBeGreaterThan(0);
    expect(ft).toBeLessThan(evaluate(c).lengthFt);
  });
  it("returns null when that walker has already finished", () => {
    expect(positionAtGreenFt({ ...EXAMPLES[2], walkS: 30 }, GROUPS[0])).toBeNull();
  });
});
