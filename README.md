# CrossTime

**Live site: https://boandme.github.io/urbanforge-project/**

Estimates the share of older pedestrians who can't finish a signalised crossing before cross traffic gets a green, from street geometry,
signal timing and published walking-speed distributions (Asher et al. 2012), and ranks fixes by people helped and signal time added.

```bash
npm install
npm run dev        # http://localhost:3000
npm test
```

- `lib/crossing.ts`: geometry, clearance, normal-distribution maths, fixes; `lib/csv.ts`: planner CSV
- `app/api/check`, `app/api/batch`: API route handlers

Hosted on GitHub Pages: every push to `main` builds the static site, where the API handlers (`route.api.ts`) run in the browser. On a Node host, `npm run build && npm start` serves the same handlers as API routes. No environment variables.
