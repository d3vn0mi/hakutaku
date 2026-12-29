<!-- Written by hakutaku docs. Edits here are lost on the next run: write explanations in explain/ instead. -->
# Quality

Where the code is fragile, as the map sees it: import cycles, imports that break a declared rule, and hotspots.

## Import cycles

1 import cycle. A cycle is a set of files that import each other, so none of them can change or be tested alone. Each is listed with the shortest chain of imports that closes it.

### Cycle 1 (warn)

Files: `web/src/sky/catalog.ts`, `web/src/sky/planets.ts`.

1. `web/src/sky/catalog.ts` imports `web/src/sky/planets.ts` at its line 1
2. `web/src/sky/planets.ts` imports `web/src/sky/catalog.ts` at its line 5

## Broken rules

1 import breaks a rule of the rules file. Each is listed with the chain of imports that breaks it.

### 1. Rule `sky-not-from-api` (error)

`web/src/sky/legend.ts` reaches `web/src/api/ephemeris-client.ts`:

1. `web/src/sky/legend.ts` imports `web/src/api/ephemeris-client.ts` at its line 1

## Hotspots

A hotspot is a file the rest of the code depends on that also changes often. Its score, from 0 to 1, crosses the file's PageRank in the import graph with its commits in the 90 days before the mapped commit; 1 is the repo's top hotspot. 15 production files score 0.35 or more:

| File | Hotspot | Commits in 90 days | Rank |
| --- | --- | --- | --- |
| `web/src/orbits/constants.ts` | 1 | 2 | 1 |
| `web/src/sky/planets.ts` | 0.79 | 2 | 3 |
| `web/src/sky/catalog.ts` | 0.75 | 2 | 4 |
| `scripts/lib/common.sh` | 0.69 | 2 | 6 |
| `web/src/orbits/kepler.ts` | 0.65 | 2 | 8 |
| `sim/src/observatory/ephemeris/service.py` | 0.61 | 2 | 10 |
| `sim/src/observatory/ephemeris/cli.py` | 0.5 | 2 | 22 |
| `sim/src/observatory/ephemeris/table.py` | 0.46 | 2 | 25 |
| `web/src/sky/starfield.ts` | 0.45 | 2 | 27 |
| `scripts/check-sky.sh` | 0.44 | 2 | 29 |
| `web/src/api/schema.ts` | 0.41 | 2 | 44 |
| `web/src/sky/constellations.ts` | 0.41 | 2 | 36 |
| `web/src/sky/render.ts` | 0.4 | 2 | 45 |
| `web/src/time/clock.ts` | 0.37 | 1 | 16 |
| `web/src/sky/colors.ts` | 0.36 | 1 | 18 |
