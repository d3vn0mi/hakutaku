<!-- Written by hakutaku docs. Edits here are lost on the next run: write explanations in explain/ instead. -->
# Entry points

Where the system starts: each file or definition a manifest launches, what kind of entry point it is, and the manifest line that launches it. Development scripts are not counted.

The map found 14 entry points, the most depended-on first:

| Entry point | Kind | What it is | Launched by |
| --- | --- | --- | --- |
| `main` in `sim/src/observatory/ephemeris/cli.py` | `console-script` | Python console script | `sim/pyproject.toml` line 13 |
| `sim/src/observatory/ephemeris/cli.py` | `container` | container entry point | `sim/Dockerfile` line 10 |
| `scripts/check-sky.sh` | `ci` | CI job | `.github/workflows/sky.yml` line 16 |
| `plugins/aurora/index.ts` | `plugin` | plugin entry point | `plugins/aurora/plugin.json` line 4 |
| `scripts/sync-sky.sh` | `executable` | executable file with a shebang | `scripts/sync-sky.sh` line 1 |
| `scripts/sync-sky.sh` | `script` | package script | `web/package.json` line 14 |
| `scripts/sync-sky.sh` | `unit` | service unit | `deploy/observatory-sync.service` line 10 |
| `sim/src/observatory/__main__.py` | `main-guard` | Python main guard | `sim/src/observatory/__main__.py` line 1 |
| `sim/src/observatory/__main__.py` | `procfile` | Procfile process | `Procfile` line 2 |
| `sim/src/observatory/tools/rebuild.py` | `main-guard` | Python main guard | `sim/src/observatory/tools/rebuild.py` line 42 |
| `web/app/api/stars/route.ts` | `route` | web route | `web/app/api/stars/route.ts` line 1 |
| `web/app/page.tsx` | `route` | web route | `web/app/page.tsx` line 1 |
| `web/scripts/build-catalog.mjs` | `script` | package script | `web/package.json` line 13 |
| `web/src/cli/export-sky.ts` | `bin` | command installed by the package | `web/package.json` line 7 |
