import Link from "next/link";

export default function Home() {
  return (
    <>
      <section className="border-b border-line bg-white">
        <div className="mx-auto max-w-7xl px-4 py-14 lg:py-20">
          <p className="text-sm font-semibold uppercase tracking-wider text-brand">Accessibility · Smart Transportation</p>
          <h1 className="mt-3 max-w-4xl text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">
            Crosswalk signals are timed for one walking speed. <span className="text-brand">Most older adults walk slower.</span>
          </h1>
          <p className="mt-5 max-w-3xl text-lg text-muted">
            CrossTime takes a crossing&apos;s lanes, medians and signal timing and estimates the share of older pedestrians who can&apos;t reach the far curb
            before cross traffic gets a green. Then it ranks the fixes, from curb extensions and refuge islands to longer WALK intervals, by how many people
            each one helps and what it costs in signal time.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link href="/check" className="btn btn-primary !px-5 !py-3 text-base">Check a crossing</Link>
            <Link href="/batch" className="btn btn-ghost !px-5 !py-3 text-base">Rank a city&apos;s crossings</Link>
          </div>
        </div>
      </section>
      <section className="mx-auto max-w-7xl px-4 py-12">
        <div className="grid gap-5 md:grid-cols-3">
          <figure className="card p-5">
            <p className="text-4xl font-semibold text-brand tabular">3.5 ft/s</p>
            <figcaption className="mt-2 text-sm text-muted">the walking rate usually used to time the flashing DON&apos;T WALK, after a WALK interval of 4 to 7 seconds.<span className="mt-1 block text-xs">Maryland SHA Bicycle and Pedestrian Design Guidelines, Ch. 11</span></figcaption>
          </figure>
          <figure className="card p-5">
            <p className="text-4xl font-semibold text-coral tabular">0.8 m/s</p>
            <figcaption className="mt-2 text-sm text-muted">mean walking speed of women aged 65+ in a random sample of 3,145 older adults in England (men: 0.9 m/s), against 1.07 m/s for 3.5 ft/s.<span className="mt-1 block text-xs">Asher et al., Age and Ageing 2012</span></figcaption>
          </figure>
          <figure className="card p-5">
            <p className="text-4xl font-semibold text-coral tabular">93%</p>
            <figcaption className="mt-2 text-sm text-muted">of women and 84% of men aged 65+ walked slower than the 1.2 m/s UK crossings assume. The authors call that assumption inappropriate for older adults.<span className="mt-1 block text-xs">Asher et al., Age and Ageing 2012</span></figcaption>
          </figure>
        </div>
      </section>
      <section className="border-y border-line bg-white">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 md:grid-cols-3">
          {[
            ["From street to seconds", "Lanes, parking, bike lanes, medians and curb extensions give the crossing length; WALK plus clearance at 3.5 or 3.0 ft/s gives the time."],
            ["From seconds to people", "Walking-speed distributions for adults 65+, built from published means and percentages, turn the time into the share who are stranded."],
            ["From people to fixes", "Each street-design and timing change is re-scored and ranked by people helped and the signal time it adds."],
          ].map(([t, d]) => <div key={t}><h2 className="text-lg font-semibold">{t}</h2><p className="mt-2 text-muted">{d}</p></div>)}
        </div>
      </section>
    </>
  );
}
