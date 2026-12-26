import Link from "next/link";
import { EXAMPLES, FT, rankFixes } from "@/lib/crossing";
import { advise } from "@/lib/advice";
import { BAND_LABEL, costOf } from "@/lib/costs";
import { SpeedGap } from "@/components/SpeedGap";
import { crossingToQuery } from "@/lib/share";

const pct = (x: number) => `${Math.round(x * 100)}%`;
const secs = (s: number) => (s === 0 ? "no extra signal time" : s > 0 ? `+${Math.round(s)} s per cycle` : `saves ${Math.round(-s)} s per cycle`);

/** Live result for the first example crossing, from the same model as the checker. */
function HeroSheet() {
  const c = EXAMPLES[0];
  const { base, fixes } = rankFixes(c);
  const rows = [
    { name: "As built", share: base.groups[0].failStart, cost: null as number | null, money: "" },
    ...fixes.slice(0, 3).map((f) => ({ name: f.name, share: f.groups[0].failStart, cost: f.addedS, money: BAND_LABEL[costOf(f.key, f.detail).band] })),
  ];
  const span = base.totalS + 8;
  const a = advise(c);
  return (
    <figure className="sheet">
      <div className="sheet-title"><h2>Example: {(c.name ?? "a crossing").toLowerCase()}</h2><p className="mono">{Math.round(base.lengthFt)} ft curb to curb</p></div>
      <div className="px-4 pb-4 pt-3">
        <p className="text-sm font-semibold text-muted">Signal cycle for people on foot</p>
        <div className="mono mt-1 flex h-10 text-sm font-semibold" aria-label={`WALK ${c.walkS} seconds, flashing DON'T WALK ${base.clearanceS} seconds, then cross traffic gets a green`} role="img">
          <div className="flex items-center border border-ink bg-sheet px-2" style={{ width: `${(c.walkS / span) * 100}%` }}>WALK {c.walkS}s</div>
          <div className="flex items-center bg-mark px-2 text-ink" style={{ width: `${(base.clearanceS / span) * 100}%` }}>flashing DON&apos;T WALK {base.clearanceS}s</div>
          <div className="flex flex-1 items-center bg-coral px-2 text-white">cars go</div>
        </div>
        <p className="mt-4 text-xl font-bold leading-snug"><span className="num text-coral">{pct(base.groups[0].failStart)}</span> of women over 65 are still in the road when cross traffic gets a green.</p>
        <table className="mt-3 w-full text-[15px]">
          <caption className="sr-only">Share of women over 65 left in the road, as built and with each fix</caption>
          <tbody>
            {rows.map((r, i) => (
              <tr key={r.name} className="border-t border-hair">
                <th scope="row" className={`py-2 pr-2 text-left ${i === 0 ? "font-bold" : "font-semibold"}`}>{r.name}{r.cost !== null && <span className="block text-sm font-normal text-muted">{`${secs(r.cost)}, ${r.money} to build`}</span>}</th>
                <td className="w-2/5 py-2" aria-hidden="true"><div className={`h-3 ${i === 0 ? "bg-coral" : "bg-brand"}`} style={{ width: `${Math.max(2, r.share * 100)}%` }} /></td>
                <td className={`num w-14 py-2 text-right font-bold ${i === 0 ? "text-coral" : "text-brand"}`}>{pct(r.share)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <figcaption className="border-t border-line px-4 py-3 text-[15px]">
        <strong>What to do first:</strong> {a.ask}{" "}
        <Link className="link" href={`/check?${crossingToQuery(c)}`}>Open this crossing in the checker</Link>
      </figcaption>
    </figure>
  );
}

export default function Home() {
  const c = EXAMPLES[0];
  const { base } = rankFixes(c);
  const need = (base.lengthFt * FT) / base.totalS;
  return (
    <>
      <section className="border-b border-line bg-sheet">
        <div className="mx-auto grid max-w-7xl items-start gap-8 px-4 py-8 lg:grid-cols-12 lg:gap-12 lg:py-16">
          <div className="lg:col-span-7">
            <h1 className="max-w-3xl text-[2.125rem] font-extrabold sm:text-[3.25rem]">
              Crosswalk signals are timed for one walking speed. Most people over 65 walk slower.
            </h1>
            <p className="mt-4 max-w-2xl text-lg sm:mt-6">
              For city traffic engineers, and for the older-adult advocates who ask them for safer crossings. Enter a crossing&apos;s lanes,
              median and signal timing to see how many older pedestrians are still in the road when cross traffic gets a green, and which
              fixes help most for the fewest seconds of signal time.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-4">
              <Link href="/check" className="btn btn-primary">Check a crossing</Link>
              <Link href="/batch" className="link">Rank a list of crossings</Link>
            </div>

          </div>
          <div className="lg:col-span-5"><HeroSheet /></div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12">
        <div className="grid gap-8 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <h2 className="text-2xl font-extrabold">The gap, in one picture</h2>
            <p className="mt-4">
              Flashing DON&apos;T WALK is usually timed at 3.5 ft/s, after a WALK of 4 to 7 seconds. In a random sample of 3,145 adults over 65 in England,
              women walked at 0.8 m/s on average and men at 0.9 m/s. 93% of the women and 84% of the men were slower than the 1.2 m/s that UK crossings assume.
            </p>
            <p className="mt-4">
              The example crossing gives {base.totalS} seconds for {Math.round(base.lengthFt)} feet, so a walker needs {need.toFixed(2)} m/s to finish.
            </p>
            <p className="mt-4 text-[15px] text-muted">Asher et al., Age and Ageing 2012. Maryland SHA Bicycle and Pedestrian Design Guidelines, Ch. 11.</p>
          </div>
          <div className="sheet p-4 lg:col-span-8"><SpeedGap neededMps={need} label="the example" /></div>
        </div>
      </section>

      <section className="border-t border-line bg-sheet">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 lg:grid-cols-12">
          <h2 className="text-2xl font-extrabold lg:col-span-4">How the estimate works</h2>
          <dl className="divide-y divide-hair border-y border-hair lg:col-span-8">
            {[
              ["Street to seconds", "Lanes, parking, bike lanes, medians and curb extensions give the crossing length. WALK plus clearance at 3.5 or 3.0 ft/s gives the time."],
              ["Seconds to people", "Walking-speed distributions for adults over 65, built from published means and shares, turn that time into the share who can't finish."],
              ["People to fixes", "Each street-design and timing change is scored again and ranked by people helped and the signal time it adds or saves."],
            ].map(([t, d]) => (
              <div key={t} className="grid gap-1 py-4 sm:grid-cols-3 sm:gap-6"><dt className="font-bold">{t}</dt><dd className="text-muted sm:col-span-2">{d}</dd></div>
            ))}
          </dl>
          <p className="lg:col-span-8 lg:col-start-5"><Link className="link" href="/method">Read the full method and its limits</Link></p>
        </div>
      </section>
    </>
  );
}
