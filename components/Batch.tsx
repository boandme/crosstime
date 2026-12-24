"use client";
import { apiFetch } from "@/lib/api-client";
import { useState } from "react";
import { CSV_HEADER } from "@/lib/csv";

const SAMPLE = `${CSV_HEADER}
Elm St & 3rd Ave,4,11,2,0,painted,4,no,7,3.5
Route 9 & Mill Rd,6,12,0,2,painted,10,no,7,3.5
Main St & Church St,2,11,2,0,none,0,no,7,3.5
Harbor Blvd & 5th St,4,12,0,0,refuge,8,no,7,3.5
Park Ave & Lake Dr,3,11,2,2,none,0,yes,7,3.0`;

interface Row { name: string; lengthFt: number; totalS: number; needS?: number | null; women: number; men: number; best: { name: string; women: number; addedS: number } | null }
const pct = (x: number) => `${Math.round(x * 100)}%`;

export function Batch() {
  const [text, setText] = useState(SAMPLE);
  const [rows, setRows] = useState<Row[] | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const run = async (t: string) => {
    const r = await apiFetch("/api/batch", { method: "POST", body: t }).then((x) => x.json());
    if (r.ok) { setRows(r.rows); setErr(r.skipped.length ? `Skipped line(s) ${r.skipped.join(", ")}.` : null); } else { setRows(null); setErr(r.error); }
  };
  return (
    <div className="space-y-5">
      <div className="card space-y-3 p-5">
        <label className="label" htmlFor="csv">Crossings CSV (fictional example loaded)</label>
        <textarea id="csv" className="field h-40 font-mono text-xs" value={text} onChange={(e) => setText(e.target.value)} />
        <div className="flex flex-wrap gap-2">
          <button className="btn btn-primary" onClick={() => run(text)}>Rank crossings</button>
          <label className="btn btn-ghost cursor-pointer">Choose a CSV file<input type="file" accept=".csv,text/csv" className="sr-only" onChange={async (e) => { const f = e.target.files?.[0]; if (f) { const t = await f.text(); setText(t); run(t); } }} /></label>
        </div>
        <p className="break-all text-xs text-muted">Columns: {CSV_HEADER}</p>
        {err && <p role="status" className="text-sm text-warn">{err}</p>}
      </div>
      {rows && (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[720px] text-sm tabular">
            <caption className="sr-only">Crossings ranked by share of women over 65 who can't finish in time</caption>
            <thead className="bg-paper text-left text-xs uppercase tracking-wide text-muted">
              <tr><th scope="col" className="px-4 py-2">Crossing</th><th scope="col" className="px-3 py-2">Length</th><th scope="col" className="px-3 py-2">Ped. time (85% needs)</th><th scope="col" className="px-3 py-2">Women 65+ stranded</th><th scope="col" className="px-3 py-2">Men 65+</th><th scope="col" className="px-3 py-2">Best single fix</th></tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.name} className="border-t border-line">
                  <th scope="row" className="px-4 py-2 text-left font-medium">{r.name}</th>
                  <td className="px-3 py-2">{Math.round(r.lengthFt)} ft</td>
                  <td className="px-3 py-2">{r.totalS} s{r.needS !== null && r.needS !== undefined && <span className="text-muted"> ({r.needS} s)</span>}</td>
                  <td className={`px-3 py-2 font-semibold ${r.women > 0.25 ? "text-coral" : ""}`}>{pct(r.women)}</td>
                  <td className="px-3 py-2">{pct(r.men)}</td>
                  <td className="px-3 py-2">{r.best ? `${r.best.name} → ${pct(r.best.women)}${r.best.addedS > 0 ? ` (+${r.best.addedS} s)` : ""}` : "–"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
