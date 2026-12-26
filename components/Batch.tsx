"use client";
import { apiFetch } from "@/lib/api-client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { CSV_HEADER, rankedToCsv } from "@/lib/csv";

const SAMPLE = `${CSV_HEADER}
Elm St & 3rd Ave,4,11,2,0,painted,4,no,7,3.5
Route 9 & Mill Rd,6,12,0,2,painted,10,no,7,3.5
Main St & Church St,2,11,2,0,none,0,no,7,3.5
Harbor Blvd & 5th St,4,12,0,0,refuge,8,no,7,3.5
Park Ave & Lake Dr,3,11,2,2,none,0,yes,7,3.0`;

interface Row { name: string; query?: string; lengthFt: number; totalS: number; needS?: number | null; women: number; men: number; best: { name: string; women: number; addedS: number } | null; meetsGuidance?: boolean; cheap?: { name: string; band: number; bandLabel: string; women: number; addedS: number } | null }
const pct = (x: number) => `${Math.round(x * 100)}%`;

export function Batch() {
  const [text, setText] = useState(SAMPLE);
  const [rows, setRows] = useState<Row[] | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const run = async (t: string) => {
    const r = await apiFetch("/api/batch", { method: "POST", body: t }).then((x) => x.json());
    if (r.ok) { setRows(r.rows); setErr(r.skipped.length ? `Skipped line(s) ${r.skipped.join(", ")}: they need all ten columns, with numbers where numbers go.` : null); } else { setRows(null); setErr(r.error); }
  };
  // rank the example list straight away, so the first screen shows the result
  useEffect(() => { run(SAMPLE); }, []);
  const worst = rows?.filter((r) => r.women > 0.15).length ?? 0;
  return (
    <div className="space-y-6">
      <section className="sheet" aria-labelledby="csv-h">
        <div className="sheet-title"><h2 id="csv-h">Your crossings</h2><p>{text === SAMPLE ? "A fictional example list is loaded and ranked below" : "Your list"}</p></div>
        <div className="space-y-4 p-4">
          <label className="label" htmlFor="csv">One crossing per line, as CSV</label>
          <textarea id="csv" className="field mono h-44 text-sm" value={text} onChange={(e) => setText(e.target.value)} spellCheck={false} />
          <div className="flex flex-wrap gap-3">
            <button className="btn btn-primary" onClick={() => run(text)}>Rank these crossings</button>
            <label className="btn btn-ghost cursor-pointer focus-within:outline-3 focus-within:outline-mark">Open a CSV file<input type="file" accept=".csv,text/csv" className="sr-only" onChange={async (e) => { const f = e.target.files?.[0]; if (f) { const t = await f.text(); setText(t); run(t); } }} /></label>
          </div>
          <details className="text-[15px]">
            <summary className="cursor-pointer font-semibold hover:underline">Columns</summary>
            <p className="mono mt-2 break-all text-sm text-muted">{CSV_HEADER}</p>
            <p className="mt-2 text-muted">median is none, painted or refuge (raised or island also mean a refuge); curb_extensions is yes or no; clearance_ft_per_s is usually 3.5. With these names in a header row the columns can come in any order, as a spreadsheet exports them; commas or semicolons, names in quotes and numbers with units (&ldquo;11 ft&rdquo;, &ldquo;7 s&rdquo;) are fine.</p>
          </details>
          {err && <p role="status" className="font-semibold text-warn">{err}</p>}
        </div>
      </section>
      {rows && (
        <section className="sheet" aria-labelledby="rank-h">
          <div className="sheet-title">
            <h2 id="rank-h">Ranked, most older women left in the road first</h2>
            <p>{worst} of {rows.length} crossings leave more than 15% in the road{(() => { const m = rows.filter((r) => r.meetsGuidance).length; return m && worst ? `; ${m === rows.length ? "all" : m} meet the MUTCD timing checks` : ""; })()}</p>
          </div>
          {(() => {
            const need = rows.filter((r) => r.cheap);
            if (!need.length) return null;
            const by = (b: number) => need.filter((r) => r.cheap!.band === b).length;
            const none = need.filter((r) => !r.cheap!.name).length;
            return (
              <p className="border-b border-hair px-4 py-3 text-[15px]">
                <strong>To serve 85% of women over 65 at every crossing:</strong> {[[by(1), "under $10,000"], [by(2), "$10,000 to $100,000"], [by(3), "over $100,000"], [none, "more than one change"]].filter(([n]) => n).map(([n, l]) => `${n} crossing${n === 1 ? "" : "s"} ${n === 1 ? "needs" : "need"}${l === "more than one change" ? "" : " a change costing"} ${l}`).join("; ")}. The least costly change for each is in the last column. Caltrans relative cost bands; planning estimates, not bids.
              </p>
            );
          })()}
          {/* on a phone each crossing is one block, so the share left in the road is seen without scrolling sideways */}
          <ol className="sm:hidden">
            {rows.map((r, i) => (
              <li key={r.name} className="border-t border-hair px-4 py-3">
                <p className="font-semibold"><span className="num text-muted">{i + 1}. </span>{r.query ? <Link className="link" href={`/check?${r.query}`}>{r.name}</Link> : r.name}</p>
                <p className="mt-1"><span className={`num text-xl font-bold ${r.women > 0.25 ? "text-coral" : ""}`}>{pct(r.women)}</span> of women over 65 in the road <span className="text-muted">(men <span className="num">{pct(r.men)}</span>)</span></p>
                <p className="text-sm text-muted"><span className="num">{Math.round(r.lengthFt)} ft, {r.totalS} s given{r.needS !== null && r.needS !== undefined ? ` (${r.needS} s for 85%)` : ""}</span>{r.meetsGuidance === undefined ? "" : <>; MUTCD timing <span className={r.meetsGuidance === false ? "font-semibold text-coral" : ""}>{r.meetsGuidance ? "meets" : "short"}</span></>}</p>
                <p className="mt-1 text-sm">Least costly fix for 85%: {r.cheap === undefined ? "" : r.cheap === null ? "none needed" : r.cheap.name ? <>{r.cheap.name} <span className="text-muted">({r.cheap.bandLabel}{r.cheap.addedS > 0 ? `, +${r.cheap.addedS} s` : ""})</span></> : "no single change"}</p>
                <p className="mt-1 text-sm">Best fix: {r.best ? <>{r.best.name} <span className="num">→ {pct(r.best.women)}</span>{r.best.addedS > 0 ? <span className="num text-muted"> (+{r.best.addedS} s)</span> : ""}</> : "none needed"}</p>
              </li>
            ))}
          </ol>
          <div className="hidden overflow-x-auto sm:block">
            <table className="w-full min-w-[1040px] text-[15px]">
              <caption className="sr-only">Crossings ranked by share of women over 65 who can&apos;t finish in time</caption>
              <thead className="text-left text-sm text-muted">
                <tr>
                  <th scope="col" className="px-4 py-2 font-semibold">Crossing</th>
                  <th scope="col" className="px-4 py-2 font-semibold">Length</th>
                  <th scope="col" className="px-4 py-2 font-semibold">Time given (85% need)</th>
                  <th scope="col" className="px-4 py-2 font-semibold">Women 65+ in the road</th>
                  <th scope="col" className="px-4 py-2 font-semibold">Men 65+</th>
                  <th scope="col" className="px-4 py-2 font-semibold">MUTCD timing</th>
                  <th scope="col" className="px-4 py-2 font-semibold">Best single fix</th>
                  <th scope="col" className="px-4 py-2 font-semibold">Least costly fix for 85%</th>
                </tr>
              </thead>
              <tbody className="num">
                {rows.map((r) => (
                  <tr key={r.name} className="border-t border-hair align-top">
                    <th scope="row" className="px-4 py-3 text-left font-sans font-semibold">
                      {r.query ? <Link className="link" href={`/check?${r.query}`}>{r.name}</Link> : r.name}
                    </th>
                    <td className="px-4 py-3">{Math.round(r.lengthFt)} ft</td>
                    <td className="px-4 py-3">{r.totalS} s{r.needS !== null && r.needS !== undefined && <span className="text-muted"> ({r.needS} s)</span>}</td>
                    <td className={`px-4 py-3 font-bold ${r.women > 0.25 ? "text-coral" : ""}`}>{pct(r.women)}</td>
                    <td className="px-4 py-3">{pct(r.men)}</td>
                    <td className={`px-4 py-3 font-sans ${r.meetsGuidance === false ? "font-semibold text-coral" : ""}`}>{r.meetsGuidance === undefined ? "" : r.meetsGuidance ? "meets" : "short"}</td>
                    <td className="px-4 py-3 font-sans">{r.best ? <>{r.best.name} <span className="num">→ {pct(r.best.women)}</span>{r.best.addedS > 0 ? <span className="num text-muted"> (+{r.best.addedS} s)</span> : ""}</> : "none needed"}</td>
                    <td className="px-4 py-3 font-sans">{r.cheap === undefined ? "" : r.cheap === null ? "none needed" : r.cheap.name ? <>{r.cheap.name} <span className="text-muted">({r.cheap.bandLabel}{r.cheap.addedS > 0 ? `, +${r.cheap.addedS} s` : ""})</span></> : "no single change"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-hair px-4 py-3">
            <p className="text-sm text-muted">Select a crossing name to open it in the checker, where you can print its timing sheet. MUTCD timing is the three pedestrian timing checks of Section 4I.06; a crossing can meet them and still leave many older walkers in the road.</p>
            <button type="button" className="btn btn-ghost" onClick={() => {
              const url = URL.createObjectURL(new Blob([rankedToCsv(rows)], { type: "text/csv" }));
              const a = document.createElement("a"); a.href = url; a.download = "crosstime-ranked-crossings.csv"; a.click();
              setTimeout(() => URL.revokeObjectURL(url), 1000);
            }}>Download the ranked list (CSV)</button>
          </div>
        </section>
      )}
    </div>
  );
}
