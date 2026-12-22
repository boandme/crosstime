# CrossTime

Estimates the share of older pedestrians who can't finish a signalised crossing before cross traffic gets a green, from street geometry,
signal timing and published walking-speed distributions (Asher et al. 2012), and ranks fixes by people helped and signal time added.

```bash
npm install
npm run dev        # http://localhost:3000
npm test
```

- `lib/crossing.ts`: geometry, clearance, normal-distribution maths, fixes; `lib/csv.ts`: planner CSV
- `app/api/check`, `app/api/batch`: server API routes

Deploys to Vercel with no configuration and no environment variables.
