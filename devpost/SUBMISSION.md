# Project name
CrossTime

# Tagline
Crosswalk signals are timed for one walking speed, and most older adults walk slower. CrossTime shows how many people each crossing leaves stranded, and which fix helps most.

# Tracks
Accessibility; Smart Transportation

# About the project

## Inspiration
Watch a busy crosswalk and you will often see an older person still in the road as the countdown hits zero. Pedestrian signals are usually timed so the flashing DON'T WALK covers the crossing at 3.5 feet per second (about 1.07 m/s), after a WALK interval of 4 to 7 seconds (Maryland SHA Bicycle and Pedestrian Design Guidelines, Chapter 11). Asher et al. (Age and Ageing, 2012) measured the walking speed of a random sample of 3,145 adults aged 65+ in England: the mean was **0.9 m/s for men and 0.8 m/s for women**, and **84% of men and 93% of women** walked slower than the 1.2 m/s that UK crossings assume. The authors concluded that the assumption is inappropriate for older adults, and that it limits independence, physical activity and social contact.

Cities have well-known fixes: curb extensions, refuge islands, road diets, longer WALK intervals, slower clearance speeds. What's missing is a quick way to see *how many people a given crossing leaves stranded* and *which fix helps the most for the least signal time*.

## What it does
- **Check a crossing.** Describe the street (travel lanes and widths, parking, bike lanes, painted median or raised refuge, curb extensions) and the signal (WALK seconds, clearance at 3.5 or 3.0 ft/s). CrossTime draws the crossing to scale and reports:
  - the share of women and men over 65 who can't reach the far curb (or the refuge island) before cross traffic gets a green, both if they step off at the start of WALK and if they step off late;
  - a time–distance diagram of typical walkers against the WALK, flashing DON'T WALK and cross-traffic phases.
- **The time it would take.** Each check also says how much WALK plus clearance the crossing would need for 85% of women over 65 to finish (the slowest walker served is the 15th percentile of the speed distribution). For the 64 ft arterial that is about 38 s, 12 s more than the signal gives. On that street the design fixes, which shorten the crossing, bring the share stranded to 2%, while 5 more seconds of WALK only brings it to 26%.
- **Fixes, ranked.** Each change is re-scored and ranked by older women helped, with its cost in seconds per signal cycle: curb extensions, refuge island, 4→3 road diet, 3.0 ft/s clearance, +5 s WALK, and all street-design changes together. On a typical 4-lane arterial with parking (64 ft, 26 s of pedestrian time), about 43% of women over 65 are stranded. Street-design changes bring that to 2% and actually *save* 7 seconds per cycle, while 5 more seconds of WALK only brings it to 26%.
- **Measure your own speed.** A timed 4, 6 or 10 m walk adds "You" to the results.
- **Rank a city's crossings.** Planners paste or upload a CSV of crossings and get them ranked by share of older women stranded, with the best single fix for each.

## How we built it
- **Model** (TypeScript, `lib/crossing.ts`):
  - crossing length from lanes, parking, bike lanes and median;
  - clearance = ⌈L / v_c⌉ and time to cross traffic T = WALK + clearance;
  - share stranded = P(v < L/T) for a walking-speed distribution.
- **Walking speeds from published numbers:** for women and men 65+, I used Asher et al.'s means and derived each standard deviation from the share below 1.2 m/s (σ = (1.2 − μ)/Φ⁻¹(p)), which gives about 0.27 m/s for women and 0.30 m/s for men. The derivation is on the Method page.
- **Statistics:** a custom normal CDF and inverse CDF (Acklam's approximation), with tests showing they agree and reproduce Asher et al.'s 93% and 84% exactly.
- **App:** Next.js (App Router, TypeScript), Tailwind CSS, API route handlers `/api/check` and `/api/batch` that the live GitHub Pages site runs in the browser, and custom SVG for the street drawing and the time–distance diagram.
- **Tests:** 10 automated tests (Vitest) covering the statistics, geometry, rounding, the 50% point, starting late versus at WALK, that every fix helps and geometric fixes add no signal time, and CSV parsing and clamping.

## Development process
1. **Problem research:** I read the walking-speed evidence (Asher et al. 2012) and pedestrian signal timing practice (Maryland SHA guidelines, which describe the WALK and clearance intervals and leading pedestrian intervals).
2. **Model first:** I wrote the geometry, timing and probability model as pure functions with tests before any interface.
3. **Fixes as transformations:** each fix is a function from crossing to crossing, re-scored by the same model, which keeps the ranking consistent and easy to extend.
4. **Interface:** the builder, diagram, results, fixes and planner CSV.
5. **Review:** screenshots of every page, and fixes for readability (chart sizing) and honest labelling of assumptions.

## Challenges we ran into
- **No raw distributions.** The paper reports means and shares, not standard deviations. Instead of inventing spreads, I solved for them from the published shares under a normal assumption, and labelled it as an approximation.
- **Fair comparison of fixes.** Engineers trade pedestrian time against vehicle delay, so every fix shows its signal-time cost. Shortening a crossing also shortens the clearance, so geometric fixes often save time, which surprised me.
- **Refuge islands.** Counting the island as a safe place to wait is what makes it so effective in the model. I made that assumption explicit in the results.
- **Live map data.** I wanted to pull crossing geometry from OpenStreetMap, but the public query service was unreliable from my environment, so I built a fast manual builder and a CSV import instead.

## Accomplishments that we're proud of
- It turns a technical timing rule into a human number: "43% of women over 65 can't make it".
- It ranks fixes by people helped *and* by signal time, which is the trade-off engineers actually face.
- It is built only on published numbers, with the derivation visible.

## What I learned
- How pedestrian signal intervals are built from a design walking speed, and why the WALK interval matters as much as the clearance.
- How a small statistical model can make an equity problem visible, and how to derive a distribution honestly from summary statistics.
- That geometry often beats timing: shorter crossings help slow walkers *and* reduce signal time.

## What's next
- Import crossing geometry from OpenStreetMap or city GIS layers.
- Speed distributions for wheelchair users, people using walkers or canes, and children, from published studies.
- Pedestrian start-up delay, crowding, and turning-vehicle conflicts (leading pedestrian intervals).
- A map view of a whole neighbourhood's crossings, coloured by share stranded.

# Real-world impact and feasibility
- **Who benefits:** older adults, people with mobility impairments, and everyone who crosses with them. Crossing safely affects independence, physical activity and social life (Asher et al.).
- **Who uses it:** city transportation engineers, Vision Zero and age-friendly city programs, and community advocates making the case for specific intersections.
- **Feasibility:** it runs in any browser with no accounts, keys or paid data. The inputs are basic street measurements and signal settings that cities already have, and the fixes are standard, well-understood treatments.

# References
1. Asher L, Aresu M, Falaschetti E, Mindell J. Most older pedestrians are unable to cross the road in time: a cross-sectional study. Age Ageing. 2012. PMID 22695790.
2. Maryland State Highway Administration. Bicycle and Pedestrian Design Guidelines, Chapter 11: Pedestrian Signs and Signals. https://roads.maryland.gov/OOTS/Chapter%2011%20-%20Ped%20Signs%20and%20Signals.pdf

# Built with
Next.js, React, TypeScript, Tailwind CSS, Node.js, SVG, Vitest, Playwright, GitHub Pages

# Links
- GitHub: https://github.com/boandme/crosstime
- Website: https://boandme.github.io/crosstime/
