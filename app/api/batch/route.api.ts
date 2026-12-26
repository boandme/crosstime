import { GROUPS, rankFixes, timeToServe } from "@/lib/crossing";
import { parseCrossingsCsv } from "@/lib/csv";
import { crossingToQuery } from "@/lib/share";
import { guidanceCheck } from "@/lib/guidance";
import { BAND_LABEL, costPlan } from "@/lib/costs";

export async function POST(req: Request) {
  const text = await req.text();
  if (text.length > 200_000) return Response.json({ ok: false, error: "CSV too large (200 kB max)." }, { status: 400 });
  const { rows, skipped } = parseCrossingsCsv(text);
  if (!rows.length) return Response.json({ ok: false, error: "No valid rows found. Check the header and columns." }, { status: 400 });
  const out = rows.map((c) => {
    const r = rankFixes(c);
    // a fix that doesn't lower the share by at least one point (in whole percents) isn't worth naming
    const top = r.fixes[0];
    const best = top && Math.round(top.groups[0].failStart * 100) < Math.round(r.base.groups[0].failStart * 100) ? top : undefined;
    return {
      name: c.name ?? "Unnamed crossing",
      /** query string that opens this crossing in the checker */
      query: crossingToQuery(c),
      lengthFt: r.base.lengthFt,
      totalS: r.base.totalS,
      /** seconds of WALK + clearance for 85% of women 65+ to finish */
      needS: (() => { const t = timeToServe(c, GROUPS[0], 0.85); return t === null ? null : Math.ceil(t); })(),
      women: r.base.groups[0].failStart,
      men: r.base.groups[1].failStart,
      /** WALK and clearance meet the three timing checks of MUTCD Section 4I.06 */
      meetsGuidance: guidanceCheck(c).meetsAll,
      best: best ? { name: best.name, women: best.groups[0].failStart, addedS: best.addedS } : null,
      /** the least costly single change that leaves 15% or fewer of women over 65 in the road (one that adds no signal time first) */
      cheap: (() => {
        const p = costPlan(c);
        if (p.stranded <= 0.15) return null;
        const f = p.cheapestFree ?? p.cheapestAny;
        return f ? { name: f.name, band: f.cost.band, bandLabel: BAND_LABEL[f.cost.band], women: f.stranded, addedS: f.addedS } : { name: "", band: 0, bandLabel: "", women: 1, addedS: 0 };
      })(),
    };
  });
  out.sort((a, b) => b.women - a.women);
  return Response.json({ ok: true, rows: out, skipped });
}
