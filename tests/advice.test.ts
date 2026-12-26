import { describe, expect, it } from "vitest";
import { advise, cityNote } from "@/lib/advice";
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

import { rankedToCsv } from "@/lib/csv";
describe("ranked CSV export", () => {
  it("writes a header and one quoted-safe line per crossing", () => {
    const csv = rankedToCsv([
      { name: "Elm St, 3rd Ave", lengthFt: 64.2, totalS: 26, needS: 38, women: 0.427, men: 0.31, best: { name: "Pedestrian refuge island", women: 0.049, addedS: 0 } },
      { name: "Main St", lengthFt: 38, totalS: 18, needS: null, women: 0.1, men: 0.05, best: null },
    ]);
    const lines = csv.trim().split("\n");
    expect(lines).toHaveLength(3);
    expect(lines[1]).toBe('1,"Elm St, 3rd Ave",64,26,38,43,31,Pedestrian refuge island,5,0,,,');
    expect(lines[2]).toBe("2,Main St,38,18,,10,5,,,,,,");
  });
});

describe("note to the city", () => {
  it("names the crossing, the finding, the ask and the link", () => {
    const c = EXAMPLES[0];
    const a = advise(c);
    const note = cityNote(c, a, "https://example.org/check?x=1");
    expect(note.split("\n")[0]).toContain(c.name!);
    expect(note).toContain(`WALK ${c.walkS} s`);
    expect(note).toContain(`${Math.round(a.stranded * 100)}% of women over 65`);
    expect(note).toContain(a.ask);
    expect(note).toContain(`WALK of ${c.walkS + a.extraWalkS!} s`);
    expect(note.trim().endsWith("https://example.org/check?x=1")).toBe(true);
    expect(note).toContain("meets the three pedestrian timing checks in the MUTCD");
  });
  it("leaves out the extra-WALK line when the timing already serves 85%", () => {
    const c = { ...EXAMPLES[2], walkS: 25 };
    const note = cityNote(c, advise(c), "u");
    expect(note).not.toContain("WALK of");
    expect(note).toMatch(/Keep the current timing/);
    expect(note).not.toContain("MUTCD");
  });
});
