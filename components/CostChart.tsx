"use client";
import { BAND_LABEL, BAND_SIGN, type Band, type CostPlan } from "@/lib/costs";
import { useWidth } from "./useWidth";

const pct = (x: number) => `${Math.round(x * 100)}%`;

/**
 * Money against people: each change sits in its cost band (columns) at the share of women over 65 it still leaves
 * in the road (down is better). A dashed line marks the 15% target, a solid one the crossing as built.
 */
export function CostChart({ plan }: { plan: CostPlan }) {
  const [box, W] = useWidth<HTMLDivElement>(760);
  const narrow = W < 560;
  const fs = narrow ? 13 : 14;
  const left = narrow ? 40 : 52, right = 12, top = 28, bottom = narrow ? 62 : 54;
  const rows = Math.max(...([1, 2, 3] as Band[]).map((b) => plan.fixes.filter((f) => f.cost.band === b).length), 1);
  const H = top + bottom + Math.max(220, rows * 40);
  const yMax = Math.max(0.2, Math.ceil((plan.stranded + 0.05) * 10) / 10);
  const sy = (v: number) => top + (v / yMax) * (H - top - bottom);
  const colW = (W - left - right) / 3;
  const cx = (b: Band) => left + colW * (b - 0.5);
  const ticks = Array.from({ length: Math.round(yMax / 0.1) + 1 }, (_, i) => i * 0.1);

  if (narrow)
    return (
      <div ref={box} className="space-y-4 pb-2">
        <p className="text-sm text-muted">Women over 65 left in the road after each change. As built: <strong className="num text-coral">{pct(plan.stranded)}</strong>. Target: 15% or fewer.</p>
        {([1, 2, 3] as Band[]).map((b) => {
          const list = plan.fixes.filter((f) => f.cost.band === b).sort((a, z) => a.stranded - z.stranded);
          if (!list.length) return null;
          return (
            <div key={b}>
              <p className="border-b border-ink pb-1 font-bold"><span className="mono">{BAND_SIGN[b]}</span> {BAND_LABEL[b]}</p>
              <ul>
                {list.map((f) => (
                  <li key={f.key} className="grid grid-cols-[1fr_3rem] items-center gap-x-2 border-b border-hair py-2 text-[15px]">
                    <span>{f.name}</span>
                    <span className={`num text-right font-bold ${f.stranded <= 0.15 ? "text-brand" : "text-coral"}`}>{pct(f.stranded)}</span>
                    <span className="relative col-span-2 mt-1 block h-2 bg-hair" aria-hidden="true">
                      <span className={`absolute inset-y-0 left-0 ${f.stranded <= 0.15 ? "bg-brand" : "bg-coral"}`} style={{ width: `${Math.max(1, (f.stranded / Math.max(plan.stranded, 0.01)) * 100)}%` }} />
                      <span className="absolute inset-y-[-3px] w-0.5 bg-ink" style={{ left: `${(0.15 / Math.max(plan.stranded, 0.15)) * 100}%` }} />
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
        <p className="text-sm text-muted">Bars run from none to the share as built; the black tick is the 15% target.</p>
      </div>
    );
  return (
    <div ref={box}>
      <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} className="block h-auto w-full" role="img"
        aria-label={`Changes by cost. As built ${pct(plan.stranded)} of women over 65 are left in the road. ${plan.fixes.map((f) => `${f.name}, ${BAND_LABEL[f.cost.band]}: ${pct(f.stranded)}`).join(". ")}.`}>
        {([1, 2, 3] as Band[]).map((b) => (
          <g key={b}>
            {b > 1 && <line x1={left + colW * (b - 1)} x2={left + colW * (b - 1)} y1={top - 8} y2={H - bottom} stroke="#e1e4e0" />}
            <text x={cx(b)} y={H - bottom + 22} textAnchor="middle" fontSize={fs + 2} fontWeight={700} fill="#1d2126" className="mono">{BAND_SIGN[b]}</text>
            <text x={cx(b)} y={H - bottom + 40} textAnchor="middle" fontSize={fs - 1} fill="#4a525c">{narrow ? BAND_LABEL[b].replace(",000", "k").replace(",000", "k").replace(" to ", "–").replace("under ", "< ").replace("over ", "> ") : BAND_LABEL[b]}</text>
          </g>
        ))}
        {ticks.map((t) => (
          <g key={t}>
            <line x1={left} x2={W - right} y1={sy(t)} y2={sy(t)} stroke="#eceeeb" />
            <text x={left - 6} y={sy(t) + 4} textAnchor="end" fontSize={fs - 1} fill="#4a525c" className="mono">{pct(t)}</text>
          </g>
        ))}
        <line x1={left} x2={W - right} y1={sy(plan.stranded)} y2={sy(plan.stranded)} stroke="#b93c0b" strokeWidth={2} />
        <text x={W - right} y={sy(plan.stranded) - 6} textAnchor="end" fontSize={fs} fontWeight={700} fill="#b93c0b">as built, {pct(plan.stranded)}</text>
        {plan.stranded > 0.15 && (
          <>
            <line x1={left} x2={W - right} y1={sy(0.15)} y2={sy(0.15)} stroke="#0f6b45" strokeWidth={2} strokeDasharray="6 5" />
            <text x={W - right} y={sy(0.15) - 6} textAnchor="end" fontSize={fs} fontWeight={700} fill="#0a4f33">85% served</text>
          </>
        )}
        {([1, 2, 3] as Band[]).map((b) => {
          const fs_ = plan.fixes.filter((f) => f.cost.band === b).sort((a, z) => a.stranded - z.stranded);
          // stagger labels so two fixes at nearly the same share don't overprint
          let lastY = -Infinity;
          return fs_.map((f) => {
            const y = sy(f.stranded);
            const ly = Math.max(y + 5, lastY + fs + 4);
            lastY = ly;
            const good = f.stranded <= 0.15;
            const x = left + colW * (b - 1) + 14;
            return (
              <g key={f.key}>
                <line x1={x} x2={x} y1={sy(plan.stranded)} y2={y} stroke={good ? "#0f6b45" : "#7a4a00"} strokeWidth={2} />
                <circle cx={x} cy={y} r={6} fill={good ? "#0f6b45" : "#fff"} stroke={good ? "#0f6b45" : "#7a4a00"} strokeWidth={2} />
                <text x={x + 12} y={ly} fontSize={fs} fill="#1d2126">
                  <tspan fontWeight={700} className="mono">{pct(f.stranded)}</tspan> {narrow ? short(f.name) : f.name}
                </text>
              </g>
            );
          });
        })}
        <text x={left} y={14} fontSize={fs - 1} fill="#4a525c">women over 65 left in the road, after each change</text>
      </svg>
    </div>
  );
}

function short(name: string) {
  return name
    .replace("All street-design changes", "All street design")
    .replace("Pedestrian refuge island", "Refuge island")
    .replace("Time clearance at 3.0 ft/s", "3.0 ft/s clearance")
    .replace("Road diet (4 → 3 lanes)", "Road diet")
    .replace("Longer WALK (+5 s)", "WALK +5 s");
}
