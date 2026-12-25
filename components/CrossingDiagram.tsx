"use client";
import type { Crossing } from "@/lib/crossing";
import { useWidth } from "./useWidth";

type Kind = "parking" | "bike" | "lane" | "median" | "refuge";

/** Plan view of the crossing, curb to curb, drawn to scale. Marks where the slowest walkers are when the light changes. */
export function CrossingDiagram({ c, stuckFt = null }: { c: Crossing; stuckFt?: number | null }) {
  const parts: { w: number; kind: Kind }[] = [];
  const half = Math.ceil(c.travelLanes / 2);
  if (c.parkingLanes >= 1 && !c.curbExtensions) parts.push({ w: c.parkingWidthFt, kind: "parking" });
  if (c.bikeLanes >= 1) parts.push({ w: c.bikeWidthFt, kind: "bike" });
  for (let i = 0; i < half; i++) parts.push({ w: c.laneWidthFt, kind: "lane" });
  if (c.median !== "none") parts.push({ w: c.medianWidthFt, kind: c.median === "refuge" ? "refuge" : "median" });
  for (let i = 0; i < c.travelLanes - half; i++) parts.push({ w: c.laneWidthFt, kind: "lane" });
  if (c.bikeLanes >= 2) parts.push({ w: c.bikeWidthFt, kind: "bike" });
  if (c.parkingLanes >= 2 && !c.curbExtensions) parts.push({ w: c.parkingWidthFt, kind: "parking" });
  const total = parts.reduce((s, p) => s + p.w, 0);
  const [box, W] = useWidth<HTMLDivElement>(1000);
  const narrow = W < 560;
  const H = narrow ? 170 : 200, pad = narrow ? 22 : 44, top = 40, road = narrow ? 80 : 100;
  const fs = narrow ? 13 : 15;
  const sx = (ft: number) => pad + (ft / Math.max(total, 1)) * (W - 2 * pad);
  const fill: Record<Kind, string> = { lane: "#2e3339", parking: "#5b636c", bike: "#1f6e4a", median: "#8d949a", refuge: "#d9dcd7" };
  const label: Record<Kind, string> = { lane: "", parking: narrow ? "park" : "parking", bike: "bike", median: narrow ? "med" : "median", refuge: "island" };
  let x = 0;
  const sx0 = stuckFt === null ? 0 : sx(stuckFt);
  return (
    <div ref={box}><svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} className="block h-auto w-full" role="img"
      aria-label={`Plan view: ${Math.round(total)} feet curb to curb, ${parts.map((p) => p.kind).join(", ")}.${stuckFt !== null ? ` The slowest walkers are about ${Math.round(stuckFt)} feet across when the light changes.` : ""}`}>
      <rect x="0" y={top} width={pad} height={road} fill="#c9cdc8" />
      <rect x={W - pad} y={top} width={pad} height={road} fill="#c9cdc8" />
      {!narrow && <text x={pad / 2} y={top + road + 22} textAnchor="middle" fontSize={fs} fill="#4a525c">curb</text>}
      {!narrow && <text x={W - pad / 2} y={top + road + 22} textAnchor="middle" fontSize={fs} fill="#4a525c">curb</text>}
      {parts.map((p, i) => {
        const x0 = sx(x);
        x += p.w;
        const x1 = sx(x);
        const next = parts[i + 1];
        return (
          <g key={i}>
            <rect x={x0} y={top} width={x1 - x0} height={road} fill={fill[p.kind]} />
            {p.kind === "lane" && next?.kind === "lane" && <line x1={x1} x2={x1} y1={top} y2={top + road} stroke="#f2b705" strokeDasharray="12 10" strokeWidth="3" />}
            <text x={(x0 + x1) / 2} y={top + road + 22} textAnchor="middle" fontSize={fs} fill="#1d2126" fontFamily="var(--font-mono)">{p.kind === "lane" ? `${p.w}′` : label[p.kind]}</text>
          </g>
        );
      })}
      {Array.from({ length: Math.floor((W - 2 * pad) / 26) }, (_, i) => (
        <rect key={i} x={pad + i * 26 + 6} y={top + road * 0.3} width="12" height={road * 0.4} fill="#fff" opacity="0.5" />
      ))}
      {stuckFt !== null && (
        <g>
          <rect x={sx(0)} y={top + road / 2 - 6} width={Math.max(0, sx0 - sx(0))} height="12" fill="#b93c0b" opacity="0.9" />
          <circle cx={sx0} cy={top + road / 2} r={narrow ? 9 : 12} fill="#b93c0b" stroke="#fff" strokeWidth="3" />
          <line x1={sx0} x2={sx0} y1={top - 6} y2={top + road / 2 - 12} stroke="#b93c0b" strokeWidth="3" />
          <text x={sx0} y={top - 12} textAnchor={sx0 > W * 0.7 ? "end" : sx0 < W * 0.3 ? "start" : "middle"} fontSize={fs + 1} fontWeight="700" fill="#b93c0b">slowest 15% are here</text>
        </g>
      )}
      <text x={W / 2} y={H - 8} textAnchor="middle" fontSize={fs} fill="#4a525c">walking direction, left to right</text>
    </svg></div>
  );
}

/** Time-distance diagram: each walker against the WALK and clearance intervals. */
export function TimeDistance({ lengthFt, walkS, totalS, walkers, farLabel = "far curb" }: {
  lengthFt: number; walkS: number; totalS: number; farLabel?: string;
  walkers: { name: string; speed: number; color: string; dashed?: boolean }[];
}) {
  const [box, W] = useWidth<HTMLDivElement>(900);
  const narrow = W < 560;
  const H = Math.round(Math.min(380, Math.max(280, W * 0.5))), M = { l: narrow ? 34 : 56, r: 16, t: 36, b: 52 };
  const fs = narrow ? 13 : 15;
  const tMax = Math.max(totalS + 10, ...walkers.map((w) => (lengthFt * 0.3048) / w.speed + 4));
  const sx = (t: number) => M.l + (t / tMax) * (W - M.l - M.r);
  const sy = (ft: number) => H - M.b - (ft / lengthFt) * (H - M.t - M.b);
  const step = tMax > 80 || narrow ? 20 : 10;
  const ticks = Array.from({ length: Math.floor(tMax / step) + 1 }, (_, i) => i * step);
  const band = (a: number, b: number) => ({ x: sx(a), width: Math.max(0, sx(b) - sx(a)), y: M.t, height: H - M.t - M.b });
  return (
    <figure ref={box}>
      <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} className="block h-auto w-full" role="img" aria-label="Distance crossed over time for typical walkers, against the WALK, flashing DON'T WALK and the cross-traffic green">
        <rect {...band(0, walkS)} fill="#e3f0e8" />
        <rect {...band(walkS, totalS)} fill="#fdf3d1" />
        <rect {...band(totalS, tMax)} fill="#fbeae2" />
        <text x={sx(walkS / 2)} y={M.t - 10} textAnchor="middle" fontSize={fs} fontWeight="700" fill="#0a4f33">WALK</text>
        <text x={sx((walkS + totalS) / 2)} y={M.t - 10} textAnchor="middle" fontSize={fs} fontWeight="700" fill="#7a4a00">{narrow ? "flashing" : "flashing DON\u2019T WALK"}</text>
        <text x={sx((totalS + tMax) / 2)} y={M.t - 10} textAnchor="middle" fontSize={fs} fontWeight="700" fill="#b93c0b">{narrow ? "cars go" : "cross traffic green"}</text>
        <line x1={M.l} x2={W - M.r} y1={sy(lengthFt)} y2={sy(lengthFt)} stroke="#1d2126" strokeWidth="2" />
        <text x={M.l + 8} y={sy(lengthFt) + 20} fontSize={fs} fill="#1d2126">{farLabel}, {Math.round(lengthFt)} ft</text>
        <line x1={M.l} x2={W - M.r} y1={sy(0)} y2={sy(0)} stroke="#1d2126" />
        {ticks.map((t) => <text key={t} x={sx(t)} y={H - M.b + 22} textAnchor="middle" fontSize={fs} fill="#4a525c" fontFamily="var(--font-mono)">{t}s</text>)}
        {walkers.map((w) => {
          const tEnd = (lengthFt * 0.3048) / w.speed;
          const tStop = Math.min(tEnd, tMax);
          const ftStop = (w.speed * tStop) / 0.3048;
          return (
            <g key={w.name}>
              <line x1={sx(0)} y1={sy(0)} x2={sx(tStop)} y2={sy(ftStop)} stroke={w.color} strokeWidth="3" strokeDasharray={w.dashed ? "8 6" : undefined} />
              <circle cx={sx(tStop)} cy={sy(ftStop)} r="6" fill={w.dashed ? "#fff" : w.color} stroke={w.color} strokeWidth="3" />
            </g>
          );
        })}
        <text x={18} y={(H - M.b + M.t) / 2} transform={`rotate(-90 18 ${(H - M.b + M.t) / 2})`} textAnchor="middle" fontSize={fs} fill="#4a525c">distance crossed</text>
        <text x={W - M.r} y={H - 8} textAnchor="end" fontSize={fs} fill="#4a525c">seconds after WALK starts</text>
      </svg>
      <figcaption className="mt-2 flex flex-wrap gap-x-6 gap-y-1 text-[15px] text-muted">
        {walkers.map((w) => (
          <span key={w.name} className="flex items-center gap-2">
            <svg aria-hidden="true" width="28" height="8"><line x1="0" x2="28" y1="4" y2="4" stroke={w.color} strokeWidth="3" strokeDasharray={w.dashed ? "6 4" : undefined} /></svg>
            {w.name}
          </span>
        ))}
      </figcaption>
    </figure>
  );
}
