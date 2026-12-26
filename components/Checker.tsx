"use client";
import { apiFetch } from "@/lib/api-client";
import { useEffect, useRef, useState } from "react";
import { CrossingDiagram, TimeDistance } from "./CrossingDiagram";
import { EXAMPLES, GROUPS, MIN_REFUGE_FT, positionAtGreenFt, timeToServe, zOf, type Crossing } from "@/lib/crossing";
import { advise, cityNote } from "@/lib/advice";
import { crossingFromQuery, crossingToQuery } from "@/lib/share";
import { guidanceCheck } from "@/lib/guidance";
import { BAND_LABEL, BAND_SIGN, costOf, costPlan, costSentence } from "@/lib/costs";
import { CostChart } from "./CostChart";

interface GroupResult { key: string; name: string; failStart: number; failLate: number; medianShortS: number; neededSpeed: number }
interface FixRes { key: string; name: string; detail: string; lengthFt: number; addedS: number; groups: GroupResult[] }
interface Res {
  ok: true;
  crossing: Crossing;
  base: { lengthFt: number; toMedianFt: number | null; clearanceS: number; totalS: number; groups: GroupResult[] };
  fixes: FixRes[];
  groupsInfo: { key: string; name: string; mean: number; sd: number }[];
}

const pct = (x: number) => `${Math.round(x * 100)}%`;
const COLORS = ["#b93c0b", "#1d2126", "#0f6b45"];
const outOfRange = (v: number, min: number, max: number) => !Number.isFinite(v) || v < min || v > max;
const secs = (s: number) => (s > 0 ? `+${s} s per cycle` : s < 0 ? `saves ${-s} s per cycle` : "no signal time");

/** Fastest believable walking speed (m/s). Brisk adult walking is about 1.8; above 2.5 the person ran or Stop came early. */
const MAX_WALK = 2.5;
const plausibleWalk = (v: number) => Number.isFinite(v) && v >= 0.1 && v < MAX_WALK;

/**
 * A number box that keeps what is typed: clearing it to retype doesn't turn it into 0 (and the result into the
 * minimum timing) or show "012" for 12. The crossing keeps its last number until a new one is typed.
 */
function NumInput({ id, value, min, max, step, describedBy, onNum }: { id: string; value: number; min: number; max: number; step: number; describedBy?: string; onNum: (v: number) => void }) {
  const [t, setT] = useState(String(value));
  useEffect(() => { setT((x) => (x.trim() !== "" && Number(x) === value ? x : String(value))); }, [value]);
  return (
    <input id={id} type="number" inputMode="decimal" className="field" min={min} max={max} step={step} value={t} aria-describedby={describedBy}
      onChange={(e) => { const v = e.target.value; setT(v); if (v.trim() !== "" && Number.isFinite(Number(v))) onNum(Number(v)); }}
      onBlur={() => setT(String(value))} />
  );
}

function WalkTest({ onSpeed }: { onSpeed: (v: number | null) => void }) {
  const [start, setStart] = useState<number | null>(null);
  const [res, setRes] = useState<number | null>(null);
  const [dist, setDist] = useState(4);
  return (
    <div className="space-y-3 text-[15px]">
      <p className="text-muted">Mark {dist} m on the floor. Press Start as you begin walking at your normal pace and Stop as you pass the mark. Your result is added as a row in the table.</p>
      <div className="flex flex-wrap items-center gap-2">
        <label className="flex items-center gap-2"><span>Distance</span>
          <select className="field mono !w-auto" value={dist} onChange={(e) => setDist(Number(e.target.value))}>
            <option value={4}>4 m</option><option value={6}>6 m</option><option value={10}>10 m</option>
          </select>
        </label>
        {start === null ? (
          <button className="btn btn-primary" onClick={() => { setStart(performance.now()); setRes(null); }}>Start</button>
        ) : (
          <button className="btn btn-primary" onClick={() => { const s = (performance.now() - start) / 1000; const v = dist / s; setStart(null); setRes(v); onSpeed(plausibleWalk(v) ? v : null); }}>Stop</button>
        )}
        {res !== null && plausibleWalk(res) && <span className="num font-bold" role="status">{res.toFixed(2)} m/s</span>}
        {res !== null && !plausibleWalk(res) && (
          <span role="status" className="font-bold">
            {res >= MAX_WALK ? `Faster than anyone walks (${res.toFixed(1)} m/s): Stop was probably tapped early. Press Start to try again.` : `Slower than 0.1 m/s: Stop was probably tapped late. Press Start to try again.`} Not added to the table.
          </span>
        )}
        {res !== null && plausibleWalk(res) && <button className="link text-sm" onClick={() => { setRes(null); onSpeed(null); }}>Clear my speed</button>}
      </div>
    </div>
  );
}

export function Checker() {
  const [c, setC] = useState<Crossing>(EXAMPLES[0]);
  const [ex, setEx] = useState(EXAMPLES[0].key);
  const [you, setYou] = useState<number | null>(null);
  const [res, setRes] = useState<Res | null>(null);
  const [copied, setCopied] = useState(false);
  const [noteCopied, setNoteCopied] = useState(false);
  const [today, setToday] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const loaded = useRef(false);

  // A shared link opens the crossing it describes.
  useEffect(() => {
    const fromLink = crossingFromQuery(window.location.search);
    if (fromLink) {
      const match = EXAMPLES.find((e) => crossingToQuery(e) === crossingToQuery(fromLink));
      setC(fromLink);
      setEx(match ? match.key : "custom");
    }
    setToday(new Date().toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" }));
    loaded.current = true;
  }, []);

  useEffect(() => {
    if (loaded.current) window.history.replaceState(null, "", `${window.location.pathname}?${crossingToQuery(c)}`);
    setCopied(false);
    setNoteCopied(false);
    clearTimeout(timer.current);
    const ctrl = new AbortController();
    timer.current = setTimeout(() => {
      apiFetch("/api/check", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ crossing: c, yourSpeed: you }), signal: ctrl.signal })
        .then((r) => r.json()).then((d) => d.ok && setRes(d)).catch(() => {});
    }, 100);
    return () => ctrl.abort();
  }, [c, you]);

  const set = <K extends keyof Crossing>(k: K, v: Crossing[K]) => { setC({ ...c, [k]: v }); if (k !== "name") setEx("custom"); };
  const numField = (k: keyof Crossing, label: string, min: number, max: number, step = 1) => (
    <div>
      <label className="label" htmlFor={`f-${k}`}>{label}</label>
      <NumInput id={`f-${k}`} min={min} max={max} step={step} value={c[k] as number} describedBy={outOfRange(c[k] as number, min, max) ? `w-${k}` : undefined} onNum={(v) => set(k, v as never)} />
      {outOfRange(c[k] as number, min, max) && (
        <p id={`w-${k}`} className="mt-1 text-[14px] font-semibold text-warn">
          Counted as {res?.crossing[k] as number ?? (Number(c[k]) < min ? min : max)} (it takes {min} to {max}).{/Ft$/.test(String(k)) && Number(c[k]) > 1.5 && Number(c[k]) < 6 ? ` Widths are in feet: ${Number(c[k])} m is about ${Math.round(Number(c[k]) * 3.281)} ft.` : ""}
        </p>
      )}
    </div>
  );
  const copyLink = async () => {
    try { await navigator.clipboard.writeText(window.location.href); setCopied(true); setNoteCopied(false); } catch { setCopied(false); }
  };
  const copyNote = async () => {
    if (!res || !advice) return;
    try { await navigator.clipboard.writeText(cityNote(res.crossing, advice, window.location.href)); setNoteCopied(true); setCopied(false); } catch { setNoteCopied(false); }
  };
  const women = res?.base.groups.find((g) => g.key === "older-women");
  const advice = res ? advise(res.crossing) : null;
  const need = res ? timeToServe(res.crossing, GROUPS[0], 0.85) : null;
  const stuckFt = res ? positionAtGreenFt(res.crossing, GROUPS[0], 0.15) : null;
  const safeFt = res ? res.base.toMedianFt ?? res.base.lengthFt : 0;
  const v15 = GROUPS[0].mean + zOf(0.15) * GROUPS[0].sd;
  const title = c.name?.trim() || "This crossing";

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <aside id="inputs" className="no-print order-2 min-w-0 space-y-4 lg:order-none lg:col-span-4 xl:col-span-3">
        <form className="sheet" onSubmit={(e) => e.preventDefault()} aria-labelledby="in-h">
          <div className="sheet-title"><h2 id="in-h">The crossing as built</h2></div>
          <div className="space-y-4 p-4">
            <div>
              <label className="label" htmlFor="ex">Start from</label>
              <select id="ex" className="field" value={ex} onChange={(e) => { const x = EXAMPLES.find((k) => k.key === e.target.value); if (x) { setC(x); setEx(x.key); } }}>
                {EXAMPLES.map((e) => <option key={e.key} value={e.key}>{e.name}</option>)}
                {ex === "custom" && <option value="custom">Your crossing</option>}
              </select>
            </div>
            <div>
              <label className="label" htmlFor="f-name">Name on the printout</label>
              <input id="f-name" className="field !font-sans" placeholder="Elm St and 3rd Ave" value={c.name ?? ""} maxLength={80} onChange={(e) => set("name", e.target.value)} />
            </div>
            <fieldset className="grid grid-cols-2 gap-3">
              <legend className="sr-only">Roadway</legend>
              {numField("travelLanes", "Travel lanes", 1, 10)}
              {numField("laneWidthFt", "Lane width, ft", 8, 16)}
              {numField("parkingLanes", "Parking lanes", 0, 2)}
              {numField("bikeLanes", "Bike lanes", 0, 2)}
            </fieldset>
            <div>
              <label className="label" htmlFor="median">Median</label>
              <select id="median" className="field" value={c.median} onChange={(e) => set("median", e.target.value as Crossing["median"])}>
                <option value="none">None</option><option value="painted">Painted</option><option value="refuge">Raised refuge island</option>
              </select>
            </div>
            {c.median !== "none" && numField("medianWidthFt", "Median width, ft", 2, 30)}
            {c.median === "refuge" && c.medianWidthFt < MIN_REFUGE_FT && <p className="text-[15px] font-semibold text-warn">A refuge narrower than {MIN_REFUGE_FT} ft is too tight to wait on with a walker or wheelchair, so CrossTime doesn&apos;t count it as a safe stop.</p>}
            <label className="flex min-h-11 items-center gap-3 font-semibold"><input type="checkbox" className="h-5 w-5 accent-brand" checked={c.curbExtensions} onChange={(e) => set("curbExtensions", e.target.checked)} />Curb extensions at the corners</label>
            <fieldset className="grid grid-cols-2 gap-3 border-t border-hair pt-4">
              <legend className="sr-only">Pedestrian signal</legend>
              {numField("walkS", "WALK, seconds", 4, 30)}
              <div>
                <label className="label" htmlFor="cs">Clearance speed</label>
                <select id="cs" className="field mono" value={c.clearanceFtPerS} onChange={(e) => set("clearanceFtPerS", Number(e.target.value))}>
                  <option value={3.5}>3.5 ft/s</option><option value={3.0}>3.0 ft/s</option>
                </select>
              </div>
            </fieldset>
          </div>
        </form>
        <details className="sheet">
          <summary className="cursor-pointer px-4 py-3 font-bold hover:underline">Measure your own walking speed</summary>
          <div className="border-t border-hair p-4"><WalkTest onSpeed={setYou} /></div>
        </details>
      </aside>

      <div className="order-1 min-w-0 space-y-6 lg:order-none lg:col-span-8 xl:col-span-9 print:col-span-12 print:space-y-0">
        {!res && <p className="sheet p-4 text-muted">Working out the crossing...</p>}
        <p className="sr-only" aria-live="polite">{res && women ? `${pct(women.failStart)} of women over 65 still in the road. ${advice ? advice.ask : ""}` : ""}</p>
        {res && women && advice && (
          <>
            <div className="print-only mb-4 border-b-2 border-ink pb-2">
              <p className="text-xl font-extrabold">CrossTime crossing timing sheet: {title}</p>
              {/* the values as counted (out-of-range entries are clamped), so the sheet matches its numbers */}
              <p className="mono text-sm">{today} · {res.crossing.travelLanes} lanes × {res.crossing.laneWidthFt} ft · parking {res.crossing.parkingLanes} · bike {res.crossing.bikeLanes} · median {res.crossing.median}{res.crossing.median !== "none" ? ` ${res.crossing.medianWidthFt} ft` : ""} · curb extensions {res.crossing.curbExtensions ? "yes" : "no"} · WALK {res.crossing.walkS} s · clearance at {res.crossing.clearanceFtPerS} ft/s</p>
              <p className="text-sm">{(() => { const g = guidanceCheck(res.crossing); return `Federal timing guidance (MUTCD 11th ed., Section 4I.06): ${g.meetsAll ? "meets all three pedestrian timing checks" : `short of ${g.items.filter((i) => i.status === "short").map((i) => i.rule.toLowerCase()).join(" and ")}`}.`; })()}</p>
            </div>

            <section className="sheet" aria-labelledby="res-h">
              <div className={`border-b-4 px-4 py-4 sm:px-6 ${advice.ok ? "border-brand" : "border-coral"}`}>
                <p className="flex flex-wrap justify-between gap-2 text-[15px] font-semibold text-muted"><span>{title}</span><a href="#inputs" className="link no-print lg:hidden">Change the crossing</a></p>
                <h2 id="res-h" className="mt-1 text-2xl font-extrabold leading-snug sm:text-[1.75rem]">
                  About <span className="num text-coral">{pct(women.failStart)}</span> of women over 65 are still in the road{res.base.toMedianFt ? " (short of the refuge island)" : ""} when cross traffic gets a green, even stepping off as WALK begins.
                </h2>
              </div>
              <dl className="grid grid-cols-2 divide-hair sm:grid-cols-4 sm:divide-x">
                {[
                  ["Crossing", `${Math.round(res.base.lengthFt)} ft`],
                  ["Time to cross", `${res.base.totalS} s`],
                  ["Speed needed", `${women.neededSpeed.toFixed(2)} m/s`],
                  ["Time 85% need", need === null ? "n/a" : `${Math.ceil(need)} s`],
                ].map(([k, v]) => (
                  <div key={k} className="border-t border-hair px-4 py-3 sm:px-6"><dt className="text-sm text-muted">{k}</dt><dd className="mono text-xl font-bold">{v}</dd></div>
                ))}
              </dl>
              <p className="border-t border-hair px-4 py-3 text-[15px] text-muted sm:px-6">
                WALK {res.crossing.walkS} s plus flashing DON&apos;T WALK {res.base.clearanceS} s (timed at {res.crossing.clearanceFtPerS} ft/s). The 85% figure is the time that lets all but the slowest 15% of women over 65 finish, walking at {v15.toFixed(2)} m/s or faster.
              </p>
            </section>

            <section className="sheet" aria-labelledby="next-h">
              <div className="sheet-title"><h2 id="next-h">What to do first</h2><p>Changes that add no signal time come first</p></div>
              <div className="grid gap-6 p-4 sm:p-6 md:grid-cols-2">
                <div>
                  <p className="text-lg font-bold">{advice.ask}</p>
                  {advice.first && <p className="mt-2 text-[15px] text-muted">{advice.first.detail}{advice.first.key === "refuge" ? " This assumes waiting at the island is safe and that walkers who reach it finish on the next WALK." : ""}</p>}
                </div>
                <div className="space-y-3 text-[15px]">
                  {advice.first && (
                    <p><span className="font-bold">{advice.first.name}:</span> women over 65 left in the road <span className="num font-bold">{pct(advice.stranded)} → {pct(advice.first.stranded)}</span>{advice.first.savesS > 0 ? <>, and the cycle gets <span className="num">{advice.first.savesS} s</span> shorter.</> : "."}</p>
                  )}
                  {!advice.ok && advice.extraWalkS !== null && advice.extraWalkS > 0 && (
                    <p><span className="font-bold">Timing only:</span> WALK of <span className="num font-bold">{res.crossing.walkS + advice.extraWalkS} s</span> instead of <span className="num">{res.crossing.walkS} s</span> serves 85% of women over 65, at <span className="num">{advice.extraWalkS} s</span> more per cycle.</p>
                  )}
                  <div className="no-print flex flex-wrap gap-3 pt-2">
                    <button type="button" className="btn btn-primary" onClick={() => window.print()}>Print timing sheet</button>
                    <button type="button" className="btn btn-ghost" onClick={copyLink}>{copied ? "Link copied" : "Copy link to this crossing"}</button>
                    <button type="button" className="btn btn-ghost" onClick={copyNote}>{noteCopied ? "Note copied" : "Copy a note to the city"}</button>
                  </div>
                </div>
              </div>
            </section>

            <section className="sheet" aria-labelledby="geo-h">
              <div className="sheet-title"><h2 id="geo-h">Plan view at the moment cross traffic gets a green</h2><p className="mono">{Math.round(res.base.lengthFt)} ft curb to curb</p></div>
              <div className="p-4">
                <CrossingDiagram c={res.crossing} stuckFt={stuckFt} />
                <p className="mt-2 text-[15px]">
                  {stuckFt === null
                    ? <>The slowest 15% of women over 65 have reached {res.base.toMedianFt ? "the refuge island" : "the far curb"} by the time the light changes.</>
                    : <>The slowest 15% of women over 65, walking at {v15.toFixed(2)} m/s or less, are <span className="num font-bold">{Math.round(safeFt - stuckFt)} ft</span> or more short of {res.base.toMedianFt ? "the refuge island" : "the far curb"} when the light changes.</>}
                </p>
              </div>
            </section>

            <section className="sheet print:hidden" aria-labelledby="td-h">
              <div className="sheet-title"><h2 id="td-h">Typical walkers against the signal</h2><p>Distance crossed, second by second</p></div>
              <div className="p-4">
                <TimeDistance lengthFt={safeFt} farLabel={res.base.toMedianFt ? "refuge island" : "far curb"} walkS={res.crossing.walkS} totalS={res.base.totalS}
                  walkers={[
                    ...res.groupsInfo.map((g, i) => ({ name: `${g.name}, ${g.key === "you" ? "" : "average "}${g.mean.toFixed(2)} m/s`, speed: g.mean, color: COLORS[i % 3] })),
                    { name: `Slowest 15% of women 65+, ${v15.toFixed(2)} m/s`, speed: v15, color: "#b93c0b", dashed: true },
                  ]} />
              </div>
            </section>

            <section className="sheet print:hidden" aria-labelledby="grp-h">
              <div className="sheet-title"><h2 id="grp-h">Who is still in the road</h2><p>Speeds for adults 65+ from Asher et al. (2012)</p></div>
              <div className="overflow-x-auto">
                <table className="w-full text-[15px]">
                  <thead className="text-left text-sm text-muted">
                    <tr><th scope="col" className="px-4 py-2 font-semibold">Group</th><th scope="col" className="px-4 py-2 font-semibold">Stepping off as WALK starts</th><th scope="col" className="px-4 py-2 font-semibold">Stepping off as WALK ends</th></tr>
                  </thead>
                  <tbody className="num">
                    {res.base.groups.map((g) => (
                      <tr key={g.key} className="border-t border-hair">
                        <th scope="row" className="px-4 py-2 text-left font-sans font-semibold">{g.name}</th>
                        <td className={`px-4 py-2 font-bold ${g.failStart > 0.25 ? "text-coral" : ""}`}>{g.key === "you" ? (g.failStart > 0.5 ? "won't finish" : "finishes") : pct(g.failStart)}</td>
                        <td className="px-4 py-2">{g.key === "you" ? (g.failLate > 0.5 ? "won't finish" : "finishes") : pct(g.failLate)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="border-t border-hair px-4 py-3 text-sm text-muted">Stepping off as WALK ends leaves only the flashing DON&apos;T WALK to cross in. Many people arrive mid-cycle, so the real share sits between the two columns.</p>
            </section>

            {(() => {
              const g = guidanceCheck(res.crossing);
              const label = { meets: "meets", short: "short", allowed: "allowed" } as const;
              return (
                <section className="sheet print:hidden" aria-labelledby="mutcd-h">
                  <div className="sheet-title"><h2 id="mutcd-h">Against the federal timing guidance</h2><p>MUTCD 11th edition, Section 4I.06</p></div>
                  <p className="px-4 pt-3 text-[17px] font-semibold">
                    {g.meetsAll
                      ? `This timing meets all three checks, and still leaves ${pct(women.failStart)} of women over 65 in the road.`
                      : `This timing falls short of the guidance. The shortest timing that meets it (WALK ${g.minWalk} s, ${g.minTotalS} s in all) would still leave ${pct(g.womenLeftAtMinimum)} of women over 65 in the road.`}
                  </p>
                  <div className="overflow-x-auto">
                    <table className="w-full text-[15px]">
                      <caption className="sr-only">The crossing&apos;s timing against the three pedestrian timing checks in MUTCD Section 4I.06</caption>
                      <thead className="text-left text-sm text-muted">
                        <tr><th scope="col" className="px-4 py-2 font-semibold">Check</th><th scope="col" className="px-4 py-2 font-semibold">Given</th><th scope="col" className="px-4 py-2 font-semibold">Needed</th><th scope="col" className="px-4 py-2 font-semibold">Result</th></tr>
                      </thead>
                      <tbody className="num">
                        {g.items.map((i) => (
                          <tr key={i.key} className="border-t border-hair">
                            <th scope="row" className="px-4 py-2 text-left font-sans font-semibold">{i.rule}</th>
                            <td className="px-4 py-2">{i.given} s</td>
                            <td className="px-4 py-2">{i.needed} s</td>
                            <td className={`px-4 py-2 font-bold ${i.status === "short" ? "text-coral" : i.status === "allowed" ? "text-warn" : "text-brand"}`}>{label[i.status]}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <p className="border-t border-hair px-4 py-3 text-sm text-muted">These are the manual&apos;s Guidance, not Standards, measured here curb to curb (or to the refuge island). Paragraph 10 adds that a walking speed below 3.5 ft/s should be considered where slower walkers routinely use the crossing. A quick check, not a compliance review.</p>
                </section>
              );
            })()}

            {(() => {
              const plan = costPlan(res.crossing);
              return (
                <section className="sheet print:hidden" aria-labelledby="cost-h">
                  <div className="sheet-title"><h2 id="cost-h">What each fix costs, and whom it gets across</h2><p>Caltrans relative cost bands, 2019</p></div>
                  <p className="px-4 pt-3 text-[17px] font-semibold">{costSentence(plan)}</p>
                  <div className="px-2 pt-2 sm:px-4"><CostChart plan={plan} /></div>
                  <p className="border-t border-hair px-4 py-3 text-sm text-muted">
                    Cost bands from the Caltrans Pedestrian Safety Countermeasures Toolbox (2019), Table 3: $ under $10,000, $$ $10,000 to $100,000, $$$ over $100,000 per location.
                    Curb extensions cost a median of $10,150 each in 28 US bids (range $1,070 to $41,170, 2012 dollars; Bushell et al. 2013). Retiming costs little to build but adds seconds to every cycle. Use these for planning, not as bid prices.
                  </p>
                </section>
              );
            })()}

            <section className="sheet print-full" aria-labelledby="fix-h">
              <div className="sheet-title"><h2 id="fix-h">Fixes, ranked by older women helped</h2><p>Each change scored again on its own</p></div>
              <div className="overflow-x-auto">
                <table className="w-full text-[15px]">
                  <thead className="text-left text-sm text-muted max-sm:sr-only">
                    <tr><th scope="col" className="px-4 py-2 font-semibold">Change</th><th scope="col" className="px-4 py-2 font-semibold">Women 65+ in the road</th><th scope="col" className="px-4 py-2 font-semibold">Crossing</th><th scope="col" className="px-4 py-2 font-semibold">Signal time</th><th scope="col" className="px-4 py-2 font-semibold">Cost to build</th></tr>
                  </thead>
                  <tbody>
                    {res.fixes.map((f) => {
                      const w = f.groups.find((g) => g.key === "older-women")!;
                      return (
                        <tr key={f.key} className="border-t border-hair align-top max-sm:grid max-sm:grid-cols-[auto_auto_1fr] max-sm:pb-3">
                          <th scope="row" className="px-4 py-3 text-left max-sm:col-span-3 max-sm:pb-1"><span className="font-bold">{f.name}</span><span className="block text-sm font-normal text-muted print:hidden">{f.detail}</span></th>
                          <td className="num whitespace-nowrap px-4 py-3 max-sm:py-0"><span className="text-muted">{pct(women.failStart)} →</span> <strong className={w.failStart > 0.25 ? "text-coral" : "text-brand"}>{pct(w.failStart)}</strong></td>
                          <td className="num whitespace-nowrap px-4 py-3 max-sm:py-0">{Math.round(f.lengthFt)} ft</td>
                          <td className={`num px-4 py-3 max-sm:py-0 ${f.addedS > 0 ? "text-warn" : "text-brand"}`}>{secs(f.addedS)}</td>
                          <td className="px-4 py-3 text-[15px] max-sm:col-span-3 max-sm:pt-1 max-sm:pb-0">{(() => { const k = costOf(f.key, f.detail); return <><span className="mono font-bold">{BAND_SIGN[k.band]}</span> <span className="whitespace-nowrap">{BAND_LABEL[k.band]}</span>{k.dollars && <span className="block text-sm text-muted print:hidden">{k.dollars}</span>}{k.quick && <span className="block text-sm text-muted print:hidden">Quick-build: {k.quick}</span>}</>; })()}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
            <p className="print-only mt-2 text-sm font-semibold">{costSentence(costPlan(res.crossing))}</p>
            <p className="print-only mt-2 text-xs">Cost bands: Caltrans Pedestrian Safety Countermeasures Toolbox (2019), Table 3. Curb extension prices: Bushell et al. (2013), 2012 dollars. Estimated with CrossTime from published walking speeds (Asher et al., Age and Ageing 2012) and common timing conventions (Maryland SHA, Ch. 11). A planning aid, not a traffic engineering study.</p>
          </>
        )}
      </div>
    </div>
  );
}
