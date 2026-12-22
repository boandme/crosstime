"use client";
import type { Crossing } from "@/lib/crossing";

/** Plan view of the crossing: curb to curb, lanes, parking, bike lanes and median. */
export function CrossingDiagram({ c }: { c: Crossing }) {
  const parts: { w: number; kind: "parking" | "bike" | "lane" | "median" | "refuge" | "curb" }[] = [];
  const half = Math.ceil(c.travelLanes / 2);
  const side = (n: number) => {
    if (c.parkingLanes >= (parts.length === 0 ? 1 : 2) && !c.curbExtensions) parts.push({ w: c.parkingWidthFt, kind: "parking" });
    if (c.bikeLanes >= (parts.filter((p) => p.kind === "bike").length + 1)) parts.push({ w: c.bikeWidthFt, kind: "bike" });
    for (let i = 0; i < n; i++) parts.push({ w: c.laneWidthFt, kind: "lane" });
  };
  side(half);
  if (c.median !== "none") parts.push({ w: c.medianWidthFt, kind: c.median === "refuge" ? "refuge" : "median" });
  const rest: typeof parts = [];
  for (let i = 0; i < c.travelLanes - half; i++) rest.push({ w: c.laneWidthFt, kind: "lane" });
  if (c.bikeLanes >= 2) rest.push({ w: c.bikeWidthFt, kind: "bike" });
  if (c.parkingLanes >= 2 && !c.curbExtensions) rest.push({ w: c.parkingWidthFt, kind: "parking" });
  parts.push(...rest);
  const total = parts.reduce((s, p) => s + p.w, 0);
  const W = 1000, H = 150, pad = 40;
  const sx = (ft: number) => pad + (ft / Math.max(total, 1)) * (W - 2 * pad);
  let x = 0;
  const fill = { lane: "#3f4652", parking: "#6b7280", bike: "#15803d", median: "#a3a3a3", refuge: "#d6d3d1", curb: "#e5e7eb" };
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={`Crossing ${Math.round(total)} feet curb to curb`}>
      <rect x="0" y="20" width={pad} height="90" fill="#e7e5e4" />
      <rect x={W - pad} y="20" width={pad} height="90" fill="#e7e5e4" />
      {parts.map((p, i) => {
        const x0 = sx(x);
        x += p.w;
        const x1 = sx(x);
        return (
          <g key={i}>
            <rect x={x0} y="20" width={x1 - x0} height="90" fill={fill[p.kind]} />
            {p.kind === "lane" && i < parts.length - 1 && parts[i + 1].kind === "lane" && <line x1={x1} x2={x1} y1="20" y2="110" stroke="#fbbf24" strokeDasharray="10 8" strokeWidth="2" />}
            <text x={(x0 + x1) / 2} y="132" textAnchor="middle" fontSize="12" fill="#4d5a6b">{p.kind === "lane" ? `${p.w}′` : p.kind}</text>
          </g>
        );
      })}
      {Array.from({ length: Math.floor((W - 2 * pad) / 24) }, (_, i) => (
        <rect key={i} x={pad + i * 24 + 4} y="45" width="14" height="40" fill="#fff" opacity="0.85" />
      ))}
      <text x={W / 2} y="14" textAnchor="middle" fontSize="13" fontWeight="600" fill="#14181f">{Math.round(total)} ft curb to curb</text>
    </svg>
  );
}

/** Time-distance diagram: each group's median walker vs the WALK and clearance intervals. */
export function TimeDistance({ lengthFt, walkS, totalS, walkers }: { lengthFt: number; walkS: number; totalS: number; walkers: { name: string; speed: number; color: string }[] }) {
  const W = 1000, H = 300, M = { l: 60, r: 20, t: 20, b: 44 };
  const tMax = Math.max(totalS + 10, ...walkers.map((w) => (lengthFt * 0.3048) / w.speed + 4));
  const sx = (t: number) => M.l + (t / tMax) * (W - M.l - M.r);
  const sy = (ft: number) => H - M.b - (ft / lengthFt) * (H - M.t - M.b);
  const ticks = Array.from({ length: Math.floor(tMax / 10) + 1 }, (_, i) => i * 10);
  return (
    <figure>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label="Distance crossed over time for typical walkers, compared with the signal">
        <rect x={sx(0)} y={M.t} width={sx(walkS) - sx(0)} height={H - M.t - M.b} fill="#0b6e4f" opacity="0.1" />
        <rect x={sx(walkS)} y={M.t} width={sx(totalS) - sx(walkS)} height={H - M.t - M.b} fill="#f59e0b" opacity="0.14" />
        <rect x={sx(totalS)} y={M.t} width={sx(tMax) - sx(totalS)} height={H - M.t - M.b} fill="#dc2626" opacity="0.08" />
        <text x={sx(walkS / 2)} y={M.t + 14} textAnchor="middle" fontSize="12" fontWeight="600" fill="#075139">WALK</text>
        <text x={sx((walkS + totalS) / 2)} y={M.t + 14} textAnchor="middle" fontSize="12" fontWeight="600" fill="#92400e">flashing DON&apos;T WALK</text>
        <text x={sx((totalS + tMax) / 2)} y={M.t + 14} textAnchor="middle" fontSize="12" fontWeight="600" fill="#b91c1c">cross traffic gets green</text>
        <line x1={M.l} x2={W - M.r} y1={sy(lengthFt)} y2={sy(lengthFt)} stroke="#14181f" strokeDasharray="5 4" />
        <text x={M.l + 6} y={sy(lengthFt) - 6} fontSize="12" fill="#14181f">far curb ({Math.round(lengthFt)} ft)</text>
        {ticks.map((t) => <text key={t} x={sx(t)} y={H - M.b + 18} textAnchor="middle" fontSize="12" fill="#4d5a6b">{t}s</text>)}
        {walkers.map((w) => {
          const tEnd = (lengthFt * 0.3048) / w.speed;
          return (
            <g key={w.name}>
              <line x1={sx(0)} y1={sy(0)} x2={sx(tEnd)} y2={sy(lengthFt)} stroke={w.color} strokeWidth="3" />
              <circle cx={sx(tEnd)} cy={sy(lengthFt)} r="5" fill={w.color} />
            </g>
          );
        })}
        <text x={14} y={(H - M.b + M.t) / 2} transform={`rotate(-90 14 ${(H - M.b + M.t) / 2})`} textAnchor="middle" fontSize="12" fill="#4d5a6b">distance crossed</text>
        <text x={(W + M.l) / 2} y={H - 6} textAnchor="middle" fontSize="12" fill="#4d5a6b">seconds after WALK starts</text>
      </svg>
      <figcaption className="mt-1 flex flex-wrap gap-x-5 text-xs text-muted">
        {walkers.map((w) => <span key={w.name} className="flex items-center gap-1.5"><span className="inline-block h-1 w-5 rounded" style={{ background: w.color }} />{w.name}</span>)}
      </figcaption>
    </figure>
  );
}
