# CrossTime

**Live site: https://boandme.github.io/crosstime/**

Pedestrian signals are usually timed for a walking speed of 3.5 ft/s. Most people over 65 walk slower. CrossTime estimates the share of older
pedestrians who are still in the road when cross traffic gets a green, from a crossing's geometry and signal timing, and ranks the fixes by
people helped and seconds of signal time.

It is for city traffic engineers, and for the older-adult advocates who ask them for safer crossings.

![A 4-lane arterial: 43% of women over 65 are still in the road when cross traffic gets a green](docs/screenshots/02-check-arterial.png)

![What each fix costs: the refuge island is the least costly change that serves 85% of women over 65 on the example arterial](docs/screenshots/03-fix-costs.png)

## What it does

- **Check a crossing.** Lanes, parking, bike lanes, median, curb extensions, WALK seconds and clearance speed go in. Out come the share of women
  and men over 65 who can't finish, the time it would take to serve 85% of women over 65, a scale plan view showing where the slowest walkers are
  when the light changes, and a time-distance diagram.
- **Against the federal timing guidance.** The three pedestrian timing checks of MUTCD Section 4I.06 (clearance at 3.5 ft/s, a 7 s WALK,
  and WALK plus clearance at 3 ft/s from 6 ft behind the curb), each with the seconds given and needed, and the share of women over 65 the
  crossing still leaves in the road when it meets them. The example arterial meets all three and still leaves 43%.
- **What to do first.** The change that helps most without adding signal time, the WALK that would serve 85% with the street as built, and one
  sentence to put to the city.
- **What each fix costs.** Every change carries its Caltrans cost band (under $10,000, $10,000 to $100,000, over $100,000), with a dollar range
  for curb extensions from 28 US bids, and quick-build versions where Caltrans lists them. A chart places each fix by cost against the share of
  older women it still leaves in the road, and one sentence names the least costly change that serves 85% of them without adding signal time.
- **Share and print.** The address bar always holds the crossing, so a link opens it exactly. "Print timing sheet" gives a one-page summary
  with the inputs, result and ranked fixes. "Copy a note to the city" puts a short request on the clipboard, ready for a 311
  form or an email to the traffic engineer: the crossing, the finding, what to ask for and the link.
- **Rank crossings.** Paste or upload a CSV of crossings and get them ranked (the example list is ranked on arrival), each with its MUTCD
  timing result and linked to its full check, and download the ranked list as CSV.

## How it works

Crossing length comes from the lanes and median. Clearance is the length divided by the clearance speed, rounded up; the time to cross is WALK
plus clearance. Walking speeds for adults over 65 are normal distributions built from Asher et al. (2012): the published means, with each spread
solved from the published share below 1.2 m/s. The share stranded is the share slower than length divided by time. Each fix is applied to the
crossing and scored again. The full derivation and its limits are on the Method page.

## Run it

```bash
npm install
npm run dev        # http://localhost:3000
npm test
```

- `lib/crossing.ts`: geometry, clearance, normal-distribution maths, fixes; `lib/advice.ts`: what to do first; `lib/costs.ts`: fix costs; `lib/share.ts`: crossing links; `lib/csv.ts`: planner CSV
- `app/api/check`, `app/api/batch`: API route handlers

Hosted on GitHub Pages: every push to `main` builds the static site, where the API handlers (`route.api.ts`) run in the browser. On a Node host,
`npm run build && npm start` serves the same handlers as API routes. No environment variables.

## Data and limits

- Walking speeds: Asher L, Aresu M, Falaschetti E, Mindell J. Most older pedestrians are unable to cross the road in time: a cross-sectional
  study. Age Ageing 2012 (PMID 22695790). One English survey; wheelchair users, people with walkers and children need their own data.
- Timing conventions: Maryland State Highway Administration, Bicycle and Pedestrian Design Guidelines, Chapter 11.
- Fix costs: Caltrans, Pedestrian Safety Countermeasures Toolbox (2019), Table 3; Bushell, Poole, Rodriguez and Zegeer, Costs for Pedestrian
  and Bicyclist Infrastructure Improvements (UNC Highway Safety Research Center, 2013). Planning estimates, not bid prices.
- A planning aid, not a traffic engineering study or a statement of compliance with any standard. No start-up delay, crowding or turning
  vehicles are modelled. A refuge island counts as a safe place to wait.
- The crossings in the examples and the sample CSV are fictional.
