import { describe, expect, it } from "vitest";
import { EXAMPLES } from "@/lib/crossing";
import { BAND_LABEL, COSTS, costOf, costPlan, costSentence } from "@/lib/costs";

const ex = (k: string) => EXAMPLES.find((e) => e.key === k)!;

describe("fix costs", () => {
  it("uses the Caltrans relative cost bands", () => {
    expect(BAND_LABEL[1]).toBe("under $10,000");
    expect(COSTS.refuge.band).toBe(2);
    expect(COSTS.curb.band).toBe(2);
    expect(COSTS.diet.band).toBe(3);
    expect(COSTS.walk.band).toBe(1);
    expect(COSTS.slow.band).toBe(1);
  });
  it("prices the street-design package at its dearest part", () => {
    expect(costOf("geo", "curb extensions + pedestrian refuge island + road diet (4 → 3 lanes)").band).toBe(3);
    expect(costOf("geo", "curb extensions + pedestrian refuge island").band).toBe(2);
  });
  it("gives every ranked fix a cost", () => {
    for (const e of EXAMPLES) for (const f of costPlan(e).fixes) expect([1, 2, 3]).toContain(f.cost.band);
  });
  it("finds the refuge island as the least costly way to serve 85% on the arterial", () => {
    const p = costPlan(ex("arterial"));
    expect(p.cheapestFree?.key).toBe("refuge");
    expect(p.cheapestFree!.stranded).toBeLessThanOrEqual(0.15);
    expect(p.cheapestFree!.addedS).toBeLessThanOrEqual(0);
    expect(costSentence(p)).toMatch(/pedestrian refuge island \(\$10,000 to \$100,000\)/);
  });
  it("never picks a change that leaves more than 15% in the road", () => {
    for (const e of EXAMPLES) {
      const p = costPlan(e);
      if (p.cheapestAny) expect(p.cheapestAny.stranded).toBeLessThanOrEqual(0.15);
      if (p.cheapestFree) expect(p.cheapestFree.addedS).toBeLessThanOrEqual(0);
    }
  });
  it("best by band is the lowest share any change in that band reaches", () => {
    const p = costPlan(ex("arterial"));
    for (const { band, fix } of p.bestByBand) {
      const inBand = p.fixes.filter((f) => f.cost.band === band);
      if (fix) expect(fix.stranded).toBe(Math.min(...inBand.map((f) => f.stranded)));
      else expect(inBand.length).toBe(0);
    }
  });
  it("says no change is needed when 85% already finish", () => {
    const c = { ...ex("main"), walkS: 30 };
    expect(costSentence(costPlan(c))).toMatch(/No change is needed/);
  });
});

import { advise, cityNote } from "@/lib/advice";
describe("cost in the note to the city", () => {
  it("names the least costly change and its source", () => {
    const c = ex("arterial");
    const n = cityNote(c, advise(c), "https://example.org/x");
    expect(n).toMatch(/least costly change/);
    expect(n).toMatch(/Caltrans/);
  });
});
