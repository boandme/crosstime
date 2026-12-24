"use client";
import { apiFetch } from "@/lib/api-client";
import { useEffect, useRef, useState } from "react";
import { CrossingDiagram, TimeDistance } from "./CrossingDiagram";
import { EXAMPLES, GROUPS, timeToServe, type Crossing } from "@/lib/crossing";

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
const COLORS = ["#c2410c", "#7c3aed", "#0b6e4f"];

function WalkTest({ onSpeed }: { onSpeed: (v: number | null) => void }) {
  const [start, setStart] = useState<number | null>(null);
  const [res, setRes] = useState<number | null>(null);
  const [dist, setDist] = useState(4);
  return (
    <div className="space-y-2 text-sm">
      <p className="text-muted">Mark {dist} m on the floor. Tap Start as you begin walking at your normal pace and Stop as you pass the mark.</p>
      <div className="flex flex-wrap items-center gap-2">
        <label className="flex items-center gap-1"><span className="text-muted">Distance</span>
          <select className="field !w-auto" value={dist} onChange={(e) => setDist(Number(e.target.value))} aria-label="Distance walked in metres">
            <option value={4}>4 m</option><option value={6}>6 m</option><option value={10}>10 m</option>
          </select>
        </label>
        {start === null ? (
          <button className="btn btn-primary" onClick={() => { setStart(performance.now()); setRes(null); }}>Start</button>
        ) : (
          <button className="btn btn-primary" onClick={() => { const s = (performance.now() - start) / 1000; const v = dist / s; setStart(null); setRes(v); onSpeed(v > 0.1 && v < 3 ? v : null); }}>Stop</button>
        )}
        {res !== null && <span className="tabular font-semibold">{res.toFixed(2)} m/s</span>}
        {res !== null && <button className="text-xs text-muted underline" onClick={() => { setRes(null); onSpeed(null); }}>clear</button>}
      </div>
    </div>
  );
}

export function Checker() {
  const [c, setC] = useState<Crossing>(EXAMPLES[0]);
  const [ex, setEx] = useState(EXAMPLES[0].key);
  const [you, setYou] = useState<number | null>(null);
  const [res, setRes] = useState<Res | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    clearTimeout(timer.current);
    const ctrl = new AbortController();
    timer.current = setTimeout(() => {
      apiFetch("/api/check", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ crossing: c, yourSpeed: you }), signal: ctrl.signal })
        .then((r) => r.json()).then((d) => d.ok && setRes(d)).catch(() => {});
    }, 100);
    return () => ctrl.abort();
  }, [c, you]);

  const set = <K extends keyof Crossing>(k: K, v: Crossing[K]) => { setC({ ...c, [k]: v }); setEx("custom"); };
  const numField = (k: keyof Crossing, label: string, min: number, max: number, step = 1) => (
    <div>
      <label className="label" htmlFor={`f-${k}`}>{label}</label>
      <input id={`f-${k}`} type="number" className="field tabular" min={min} max={max} step={step} value={c[k] as number} onChange={(e) => set(k, Number(e.target.value) as never)} />
    </div>
  );
  const women = res?.base.groups.find((g) => g.key === "older-women");
  return (
    <div className="grid gap-6 lg:grid-cols-4">
      <aside className="space-y-4 lg:col-span-1">
        <div className="card space-y-3 p-4">
          <div>
            <label className="label" htmlFor="ex">Start from</label>
            <select id="ex" className="field" value={ex} onChange={(e) => { const x = EXAMPLES.find((k) => k.key === e.target.value); if (x) { setC(x); setEx(x.key); } }}>
              {EXAMPLES.map((e) => <option key={e.key} value={e.key}>{e.name}</option>)}
              {ex === "custom" && <option value="custom">Custom crossing</option>}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {numField("travelLanes", "Travel lanes", 1, 10)}
            {numField("laneWidthFt", "Lane width ft", 8, 16)}
            {numField("parkingLanes", "Parking lanes", 0, 2)}
            {numField("bikeLanes", "Bike lanes", 0, 2)}
          </div>
          <div>
            <label className="label" htmlFor="median">Median</label>
            <select id="median" className="field" value={c.median} onChange={(e) => set("median", e.target.value as Crossing["median"])}>
              <option value="none">None</option><option value="painted">Painted</option><option value="refuge">Raised refuge island</option>
            </select>
          </div>
          {c.median !== "none" && numField("medianWidthFt", "Median width ft", 2, 30)}
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={c.curbExtensions} onChange={(e) => set("curbExtensions", e.target.checked)} />Curb extensions at the corners</label>
          <div className="grid grid-cols-2 gap-2">
            {numField("walkS", "WALK seconds", 4, 30)}
            <div>
              <label className="label" htmlFor="cs">Clearance speed</label>
              <select id="cs" className="field" value={c.clearanceFtPerS} onChange={(e) => set("clearanceFtPerS", Number(e.target.value))}>
                <option value={3.5}>3.5 ft/s</option><option value={3.0}>3.0 ft/s</option>
              </select>
            </div>
          </div>
        </div>
        <details className="card p-4">
          <summary className="cursor-pointer font-semibold">Measure your own walking speed</summary>
          <div className="mt-3"><WalkTest onSpeed={setYou} /></div>
        </details>
      </aside>
      <div className="space-y-5 lg:col-span-3">
        {res && women && (
          <>
            <div className={`rounded-xl border px-5 py-4 ${women.failStart > 0.25 ? "border-coral/40 bg-coral-soft" : "border-brand/30 bg-brand-soft"}`}>
              <p className="text-sm font-semibold uppercase tracking-wide text-muted">{c.name ?? "This crossing"}</p>
              <p className="mt-1 text-2xl font-semibold">
                About <span className="tabular text-coral">{pct(women.failStart)}</span> of women over 65 can&apos;t reach the far curb{res.base.toMedianFt ? " (or the refuge island)" : ""} before cross traffic gets a green, even if they step off as WALK begins.
              </p>
              <p className="mt-1 text-sm text-muted tabular">
                {Math.round(res.base.lengthFt)} ft crossing · WALK {c.walkS} s + flashing DON&apos;T WALK {res.base.clearanceS} s = {res.base.totalS} s · needs {(res.base.groups[0].neededSpeed).toFixed(2)} m/s to finish
              </p>
              {(() => {
                const need = timeToServe(res.crossing, GROUPS[0], 0.85);
                if (need === null) return null;
                const extra = Math.ceil(need - res.base.totalS);
                return (
                  <p className="mt-2 text-sm font-medium text-ink">
                    {extra > 0
                      ? <>To let 85% of women over 65 finish, this crossing needs about <span className="tabular">{Math.ceil(need)} s</span> of WALK plus clearance: <span className="tabular">{extra} s</span> more than now, or a shorter crossing (see the fixes below).</>
                      : <>The signal already gives enough time for at least 85% of women over 65 ({Math.ceil(need)} s needed).</>}
                  </p>
                );
              })()}
            </div>
            <section className="card p-4 sm:p-5" aria-labelledby="geo-h">
              <h2 id="geo-h" className="font-semibold">The crossing</h2>
              <CrossingDiagram c={res.crossing} />
            </section>
            <div className="grid gap-5 lg:grid-cols-2">
              <section className="card overflow-hidden" aria-labelledby="grp-h">
                <h2 id="grp-h" className="border-b border-line px-5 py-3 font-semibold">Who gets stranded</h2>
                <table className="w-full text-sm tabular">
                  <caption className="sr-only">Share of each group who can't finish crossing in time</caption>
                  <thead className="bg-paper text-left text-xs uppercase tracking-wide text-muted">
                    <tr><th scope="col" className="px-5 py-2">Group</th><th scope="col" className="px-3 py-2">Step off at WALK</th><th scope="col" className="px-3 py-2">Step off late</th></tr>
                  </thead>
                  <tbody>
                    {res.base.groups.map((g) => (
                      <tr key={g.key} className="border-t border-line">
                        <th scope="row" className="px-5 py-2 text-left font-medium">{g.name}</th>
                        <td className={`px-3 py-2 font-semibold ${g.failStart > 0.25 ? "text-coral" : ""}`}>{g.key === "you" ? (g.failStart > 0.5 ? "won't finish" : "finishes") : pct(g.failStart)}</td>
                        <td className="px-3 py-2">{g.key === "you" ? (g.failLate > 0.5 ? "won't finish" : "finishes") : pct(g.failLate)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <p className="px-5 py-3 text-xs text-muted">&ldquo;Late&rdquo; means stepping off just as WALK ends, which the flashing DON&apos;T WALK alone must cover. Speeds for adults 65+ from Asher et al. (2012).</p>
              </section>
              <section className="card p-4 sm:p-5" aria-labelledby="td-h">
                <h2 id="td-h" className="font-semibold">Typical walkers against the signal</h2>
                <TimeDistance lengthFt={res.base.lengthFt} walkS={c.walkS} totalS={res.base.totalS} walkers={res.groupsInfo.map((g, i) => ({ name: `${g.name} (${g.mean.toFixed(2)} m/s)`, speed: g.mean, color: COLORS[i % 3] }))} />
              </section>
            </div>
            <section className="card overflow-hidden" aria-labelledby="fix-h">
              <h2 id="fix-h" className="border-b border-line px-5 py-3 font-semibold">Fixes, ranked by older women helped</h2>
              <ul className="divide-y divide-line">
                {res.fixes.map((f) => {
                  const w = f.groups.find((g) => g.key === "older-women")!;
                  return (
                    <li key={f.key} className="grid gap-2 px-5 py-3 sm:grid-cols-6 sm:items-center">
                      <div className="sm:col-span-3"><p className="font-medium">{f.name}</p><p className="text-xs text-muted">{f.detail}</p></div>
                      <p className="tabular text-sm sm:col-span-1"><span className="text-muted">stranded </span><strong>{pct(women.failStart)} → {pct(w.failStart)}</strong></p>
                      <p className="tabular text-sm sm:col-span-1"><span className="text-muted">crossing </span>{Math.round(f.lengthFt)} ft</p>
                      <p className={`tabular text-sm sm:col-span-1 ${f.addedS > 0 ? "text-warn" : "text-brand"}`}>{f.addedS > 0 ? `+${f.addedS} s per cycle` : f.addedS < 0 ? `${f.addedS} s per cycle` : "no signal time"}</p>
                    </li>
                  );
                })}
              </ul>
            </section>
          </>
        )}
      </div>
    </div>
  );
}
