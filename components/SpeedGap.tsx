"use client";
import { FT, GROUPS, phi } from "@/lib/crossing";
import { useWidth } from "./useWidth";

/**
 * Walking-speed distribution of women and men 65+ against the speed a crossing demands.
 * The orange area is the share who can't finish.
 */
export function SpeedGap({ neededMps, label }: { neededMps: number; label: string }) {
  const [box, W] = useWidth<HTMLElement>(760);
  const narrow = W < 560;
  const fs = narrow ? 13 : 15;
  const H = narrow ? 260 : 300, M = { l: 12, r: 12, t: 60, b: 52 };
  const x0 = 0.1, x1 = 1.6;
  const sx = (v: number) => M.l + ((v - x0) / (x1 - x0)) * (W - M.l - M.r);
  const pdf = (v: number, m: number, s: number) => Math.exp(-0.5 * ((v - m) / s) ** 2) / (s * Math.sqrt(2 * Math.PI));
  const [w, m] = GROUPS;
  const peak = pdf(w.mean, w.mean, w.sd);
  const sy = (d: number) => H - M.b - (d / peak) * (H - M.t - M.b);
  const pts = (g: typeof w, a: number, b: number) => {
    const out: string[] = [];
    for (let v = a; v <= b + 1e-9; v += 0.01) out.push(`${sx(v).toFixed(1)},${sy(pdf(v, g.mean, g.sd)).toFixed(1)}`);
    return out;
  };
  const base = sy(0);
  const below = `M${sx(x0)},${base} L${pts(w, x0, neededMps).join(" L")} L${sx(neededMps)},${base} Z`;
  const above = `M${sx(neededMps)},${base} L${pts(w, neededMps, x1).join(" L")} L${sx(x1)},${base} Z`;
  const share = phi((neededMps - w.mean) / w.sd);
  const design = 3.5 * FT;
  const ticks = [0.2, 0.4, 0.6, 0.8, 1.0, 1.2, 1.4];
  return (
    <figure ref={box}>
      <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} className="block h-auto w-full" role="img"
        aria-label={`Walking speeds of women over 65. ${Math.round(share * 100)}% walk slower than the ${neededMps.toFixed(2)} metres per second this crossing needs. Signals are timed for ${design.toFixed(2)} metres per second.`}>
        <path d={above} fill="#e3f0e8" />
        <path d={below} fill="#b93c0b" />
        <polyline points={pts(w, x0, x1).join(" ")} fill="none" stroke="#1d2126" strokeWidth="2" />
        <polyline points={pts(m, x0, x1).join(" ")} fill="none" stroke="#4a525c" strokeWidth="2" strokeDasharray="6 5" />
        <line x1={M.l} x2={W - M.r} y1={base} y2={base} stroke="#1d2126" />
        {ticks.filter((t, i) => !narrow || i % 2 === 1).map((t) => (
          <g key={t}>
            <line x1={sx(t)} x2={sx(t)} y1={base} y2={base + 6} stroke="#1d2126" />
            <text x={sx(t)} y={base + 24} textAnchor="middle" fontSize={fs} fill="#4a525c" fontFamily="var(--font-mono)">{t.toFixed(1)}</text>
          </g>
        ))}
        <text x={W - M.r} y={H - 6} textAnchor="end" fontSize={fs} fill="#4a525c">walking speed, metres per second</text>
        <line x1={sx(neededMps)} x2={sx(neededMps)} y1={M.t - 34} y2={base} stroke="#b93c0b" strokeWidth="3" />
        <text x={sx(neededMps) - 8} y={M.t - 38} textAnchor="end" fontSize={fs + 1} fontWeight="700" fill="#b93c0b">{narrow ? "needs" : `${label} needs`} {neededMps.toFixed(2)} m/s</text>
        <line x1={sx(design)} x2={sx(design)} y1={M.t - 10} y2={base} stroke="#1d2126" strokeWidth="2" strokeDasharray="3 3" />
        <text x={sx(design) + (narrow ? -6 : 8)} y={M.t - 14} textAnchor={narrow ? "end" : "start"} fontSize={fs + 1} fontWeight="700" fill="#1d2126">{narrow ? `signals assume ${design.toFixed(2)}` : `signals assume ${design.toFixed(2)} m/s (3.5 ft/s)`}</text>
        <text x={sx(0.52)} y={sy(pdf(0.52, w.mean, w.sd)) + 34} textAnchor="middle" fontSize="20" fontWeight="800" fill="#fff" fontFamily="var(--font-mono)">{Math.round(share * 100)}%</text>
      </svg>
      <figcaption className="mt-2 flex flex-wrap gap-x-6 gap-y-1 text-[15px] text-muted">
        <span className="flex items-center gap-2"><span className="inline-block h-0.5 w-6 bg-ink" />Women 65+, mean {w.mean} m/s</span>
        <span className="flex items-center gap-2"><span className="inline-block w-6 border-t-2 border-dashed border-muted" />Men 65+, mean {m.mean} m/s</span>
        <span className="flex items-center gap-2"><span className="inline-block h-3 w-4 bg-coral" />women too slow to finish</span>
      </figcaption>
    </figure>
  );
}
