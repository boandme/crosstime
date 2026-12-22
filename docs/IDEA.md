# CrossTime: is this crosswalk long enough for the people who actually use it?

Tracks: Accessibility, Smart Transportation.

## Problem
Pedestrian signals are usually timed for a walking speed of 3.5 ft/s (about 1.07 m/s) during the clearance
interval, after a WALK interval of 4 to 7 seconds (Maryland SHA Bicycle and Pedestrian Design Guidelines, Ch. 11,
describing MUTCD practice). Many older adults walk much slower. In a random sample of 3,145 adults aged 65+ in
England, mean walking speed was 0.9 m/s in men and 0.8 m/s in women, and 84% of men and 93% of women were below
the 1.2 m/s that UK crossings assume (Asher et al., Age and Ageing 2012, PMID 22695790). The authors note the
consequences: limited independence and fewer chances for physical activity and social contact.

City engineers can change this with timing (walk length, slower clearance speed, leading pedestrian intervals) and
geometry (curb extensions, refuge islands, road diets), but there's no simple tool that shows *what share of older
pedestrians each crossing leaves stranded, and which fix helps most*.

## Solution
A web app:
- **Crossing builder:** lanes and widths, parking and bike lanes, median refuge, curb extensions → crossing length.
- **Signal:** WALK seconds; clearance computed at 3.5 ft/s (or 3.0 ft/s), rounded up; optional leading pedestrian interval.
- **Who's crossing:** walking-speed distributions for older women and older men, derived from Asher et al.'s published
  means and the share below 1.2 m/s (normal approximation, so SD = (1.2 − mean)/z), plus a custom group and the
  user's own measured speed (a timed 4 m walk in the app).
- **Result:** the share of each group that can't reach the far curb before the clearance ends, for someone who starts
  at the beginning of WALK and someone who starts late; seconds short for the median walker; a time–distance diagram.
- **Fixes ranked:** each design and timing change re-scored, with its cost in extra seconds per signal cycle.
- **Planner batch:** upload a CSV of crossings → ranked list of the worst crossings for older pedestrians.

## Novelty
Signal timing calculators compute clearance from a single design speed; research shows older adults are slower.
I found no tool that converts a crossing's geometry and timing into the *share of older pedestrians who can't finish*,
using published speed distributions, and ranks fixes by people helped.

## Ideas considered
1. CrossTime (chosen)  2. Wheelchair routing (OpenSidewalks exists)  3. Hospital access equity map (data heavy)
4. Safe-routes-to-school risk map  5. Bus-stop shade & bench planner  6. Curb-ramp audit from street imagery
7. Near-road school air pollution screen  8. Snow-clearing priority for sidewalks

## Scoring (0-10; innovation, technical execution, impact, feasibility, presentation)
| Idea | Innov. | Tech | Impact | Feasible | Present. | Mean |
|---|---|---|---|---|---|---|
| CrossTime | 8 | 8 | 9 | 9 | 8 | **8.4** |
| Safe routes to school | 7 | 7 | 8 | 6 | 8 | 7.2 |
| Bus-stop shade | 7 | 6 | 7 | 8 | 8 | 7.2 |
| Curb-ramp audit | 8 | 7 | 8 | 5 | 7 | 7.0 |

## Critique and refinement
R1 "Speed distributions are guesses." → derived only from published means and percentages, the derivation is shown, and it is editable.
R2 "Engineers trade pedestrian time against vehicle delay." → every fix shows added seconds per cycle; geometric fixes that shorten crossings cost none.
R3 "Standards differ by place." → timing parameters editable; no claim of legal compliance.

## Final scope
Next.js + TS + Tailwind. `/` landing, `/check` builder, `/batch` CSV ranking, `/method`. `lib/crossing.ts` (tested), API `POST /api/check`, `POST /api/batch`.
