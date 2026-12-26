import type { Metadata } from "next";

export const metadata: Metadata = { title: "Method · CrossTime" };
function Eq({ children }: { children: React.ReactNode }) {
  return <p className="num my-4 overflow-x-auto whitespace-pre-wrap border border-line bg-sheet px-4 py-3 text-[15px]">{children}</p>;
}
export default function Method() {
  return (
    <article className="mx-auto max-w-3xl px-4 py-10 leading-relaxed">
      <h1 className="text-3xl font-extrabold sm:text-4xl">How CrossTime estimates who gets stranded</h1>
      <h2 className="mt-8 text-xl font-bold border-t border-line pt-6">Crossing length</h2>
      <Eq>L = lanes × lane width + bike lanes × 5 ft + parking lanes × 8 ft (0 with curb extensions) + median width</Eq>
      <p>With a raised refuge island, reaching the island (half the roadway) counts as reaching safety.</p>
      <h2 className="mt-8 text-xl font-bold border-t border-line pt-6">Signal time</h2>
      <Eq>clearance C = ⌈ L / v_c ⌉,  v_c = 3.5 ft/s (or 3.0)   ·   time until cross traffic: T = WALK + C</Eq>
      <p>
        The WALK interval (typically 4 to 7 s) and clearance at 3.5 ft/s follow the conventions described in the Maryland SHA Bicycle and Pedestrian
        Design Guidelines (Ch. 11). Yellow and all-red intervals and local rules vary; every value is editable.
      </p>
      <h2 className="mt-8 text-xl font-bold border-t border-line pt-6">Walking speeds</h2>
      <p className="mt-2">
        Asher et al. (2012) report mean walking speeds of 0.9 m/s (men) and 0.8 m/s (women) for adults 65+, with 84% and 93% below 1.2 m/s. Assuming a
        normal distribution, the standard deviation follows from those two numbers:
      </p>
      <Eq>P(v &lt; 1.2) = p  ⇒  σ = (1.2 − μ) / Φ⁻¹(p)   →  women σ ≈ 0.27 m/s, men σ ≈ 0.30 m/s</Eq>
      <p>
        This is an approximation: the published share counts people who couldn&apos;t do the test as impaired, and real speeds are skewed. You can add
        your own measured speed from a timed 4, 6 or 10 m walk.
      </p>
      <h2 className="mt-8 text-xl font-bold border-t border-line pt-6">Share stranded</h2>
      <Eq>stepping off at WALK: P(v &lt; L / T)   ·   stepping off as WALK ends: P(v &lt; L / C)</Eq>
      <p className="mt-2">
        The time a crossing would need so that 85% of a group finishes from the start of WALK uses the 15th-percentile walking speed:
        T₈₅ = L / (mean + z₀.₁₅ · SD), where L runs to the far curb, or to the refuge island if there is one.
      </p>
      <h2 className="mt-8 text-xl font-bold border-t border-line pt-6">Fixes</h2>
      <p className="mt-2">
        Curb extensions remove the parking lanes from the crossing; a refuge island (6 ft or the existing median) gives a safe halfway point, and an island narrower than 6 ft is not counted as one (NACTO Urban Street Design Guide; FHWA Traffic Calming ePrimer); a road diet
        turns four lanes into three; timing fixes use 3.0 ft/s clearance or add 5 s of WALK. Each fix is re-scored. Its cost is the change in pedestrian
        phase length per cycle, which affects vehicle delay. Shorter crossings shorten the clearance, so geometric fixes can save time.
      </p>
      <h2 className="mt-8 text-xl font-bold border-t border-line pt-6">What to do first, and where people are</h2>
      <p className="mt-2">
        The recommended first change is the single fix that leaves the fewest women over 65 in the road without adding signal time. If none
        brings the share to 15% or less, the advice adds the extra WALK that would: T₈₅ minus the current WALK plus clearance, rounded up.
        The plan view marks how far the 15th-percentile walker (women 65+, about 0.52 m/s) has gone when cross traffic gets a green.
      </p>
      <h2 className="mt-8 text-xl font-bold border-t border-line pt-6">Federal timing guidance</h2>
      <Eq>clearance ≥ ⌈ L / 3.5 ⌉   ·   WALK ≥ 7 s (4 s allowed)   ·   WALK + clearance ≥ ⌈ (L + 6) / 3 ⌉</Eq>
      <p>
        The three pedestrian timing checks of the federal MUTCD, 11th edition (2023), Section 4I.06: paragraph 7 (clearance at 3.5 ft/s for
        someone who steps off as WALK ends), paragraphs 11 and 12 (WALK of at least 7 s, or as short as 4 s where pedestrian volumes and
        characteristics allow), and paragraph 14 (WALK plus clearance lets someone who leaves a point 6 ft behind the curb as WALK begins reach the
        far side at 3 ft/s, with any extra time added to the WALK). All three are Guidance, not Standards. L is curb to curb as CrossTime measures
        it, or to the refuge island. When a crossing falls short, the shortest timing that meets all three is scored too, so you can see how many
        older walkers that timing would still leave in the road. Paragraph 10 adds that a walking speed below 3.5 ft/s should be considered where
        slower walkers routinely use the crossing.
      </p>
      <h2 className="mt-8 text-xl font-bold border-t border-line pt-6">What each fix costs</h2>
      <p className="mt-2">
        Each change carries the relative cost band Caltrans gives the matching countermeasure in its Pedestrian Safety Countermeasures Toolbox
        (June 2019, Table 3): $ under $10,000, $$ $10,000 to $100,000, $$$ over $100,000. Longer WALK and a 3.0 ft/s clearance are
        &ldquo;Extend Pedestrian Crossing Time&rdquo; ($); curb extensions and refuge islands are $$, with paint and plastic quick-build
        versions at $; a road diet is $$$. The street-design package takes the band of its dearest part. For curb extensions a dollar figure
        is also given: a median of $10,150 each across 28 observations from 19 US sources, ranging from $1,070 to $41,170 in 2012 dollars
        (Bushell, Poole, Rodriguez and Zegeer, 2013), times two for the two ends of the crossing. The least costly change that serves 85% of
        women over 65 is the one in the lowest band that leaves 15% or fewer in the road and adds no signal time. Costs vary widely from site to
        site; both sources say to use them for estimates, not bid prices.
      </p>
      <h2 className="mt-8 text-xl font-bold border-t border-line pt-6">Checks</h2>
      <ul className="mt-2 list-disc space-y-1.5 pl-6">
        <li>The normal CDF and its inverse agree, and the derived SDs reproduce Asher et al.&apos;s 93% and 84% exactly.</li>
        <li>Lengths add up, curb extensions remove parking, and clearance rounds up to whole seconds.</li>
        <li>Starting late is never better than starting at WALK; every fix lowers the share stranded; geometric fixes add no signal time.</li>
        <li>The guidance check gives the 64 ft example 19 s, 7 s and 24 s needed against 19 s, 7 s and 26 s given; a 140 ft crossing needs a 9 s WALK.</li>
      </ul>
      <h2 className="mt-8 text-xl font-bold border-t border-line pt-6">Limits</h2>
      <ul className="mt-2 list-disc space-y-1.5 pl-6">
        <li>Walking speeds come from one English survey. Wheelchair users, people with canes or walkers, and children need their own data.</li>
        <li>No start-up delay, no platooning or crowding, and no turning-vehicle conflicts (leading pedestrian intervals address those).</li>
      </ul>
      <h2 className="mt-8 text-xl font-bold border-t border-line pt-6">References</h2>
      <ol className="mt-2 list-decimal space-y-1.5 pl-6 text-sm">
        <li>Asher L, Aresu M, Falaschetti E, Mindell J. Most older pedestrians are unable to cross the road in time: a cross-sectional study. <i>Age Ageing</i> 2012. PMID 22695790.</li>
        <li>Maryland State Highway Administration. Bicycle and Pedestrian Design Guidelines, Chapter 11: Pedestrian Signs and Signals. <a className="link" href="https://roads.maryland.gov/OOTS/Chapter%2011%20-%20Ped%20Signs%20and%20Signals.pdf">roads.maryland.gov</a></li>
        <li>Federal Highway Administration. Manual on Uniform Traffic Control Devices, 11th Edition (2023), Section 4I.06, Pedestrian Intervals and Signal Phases. <a className="link" href="https://mutcd.fhwa.dot.gov/">mutcd.fhwa.dot.gov</a></li>
        <li>Caltrans. Pedestrian Safety Countermeasures Toolbox, June 2019, Table 3: Relative Countermeasure Cost. <a className="link" href="https://dot.ca.gov/-/media/dot-media/programs/safety-programs/documents/ped-bike/caltrans-ped-safety-countermeasures-toolbox-a11y.pdf">dot.ca.gov</a></li>
        <li>Bushell M, Poole B, Rodriguez D, Zegeer C. Costs for Pedestrian and Bicyclist Infrastructure Improvements. UNC Highway Safety Research Center, 2013. Summary table: <a className="link" href="https://www.pedbikeinfo.org/downloads/Countermeasure_Costs_Summary_Oct2013.pdf">pedbikeinfo.org</a></li>
      </ol>
    </article>
  );
}
