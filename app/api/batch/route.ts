import { NextResponse } from "next/server";
import { rankFixes } from "@/lib/crossing";
import { parseCrossingsCsv } from "@/lib/csv";

export async function POST(req: Request) {
  const text = await req.text();
  if (text.length > 200_000) return NextResponse.json({ ok: false, error: "CSV too large (200 kB max)." }, { status: 400 });
  const { rows, skipped } = parseCrossingsCsv(text);
  if (!rows.length) return NextResponse.json({ ok: false, error: "No valid rows found. Check the header and columns." }, { status: 400 });
  const out = rows.map((c) => {
    const r = rankFixes(c);
    const best = r.fixes[0];
    return {
      name: c.name ?? "Unnamed crossing",
      lengthFt: r.base.lengthFt,
      totalS: r.base.totalS,
      women: r.base.groups[0].failStart,
      men: r.base.groups[1].failStart,
      best: best ? { name: best.name, women: best.groups[0].failStart, addedS: best.addedS } : null,
    };
  });
  out.sort((a, b) => b.women - a.women);
  return NextResponse.json({ ok: true, rows: out, skipped });
}
