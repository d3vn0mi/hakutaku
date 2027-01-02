<!-- Written by hakutaku docs. Edits here are lost on the next run: write explanations in explain/ instead. -->
# Usage guide

How the code is started: every entry point the map found, development scripts included, under the manifest that launches it, with the manifest's line and a test that calls into it.

## `.github/workflows/sky.yml`

### `MAX_AGE_HOURS=0 bash scripts/check-sky.sh sim/tests/data`: CI job

Line 16 starts `scripts/check-sky.sh`.

```yaml
        run: MAX_AGE_HOURS=0 bash scripts/check-sky.sh sim/tests/data
```

No test in the map calls into it.

## `Procfile`

### `ephemeris`: Procfile process

Line 2 starts `sim/src/observatory/__main__.py`.

```
ephemeris: python -m observatory serve --port $PORT
```

No test in the map calls into it.

## `deploy/observatory-sync.service`

### `observatory-sync.service`: service unit

Line 10 starts `scripts/sync-sky.sh`.

```ini
ExecStart=/opt/observatory/scripts/sync-sky.sh --quiet
```

No test in the map calls into it.

## `plugins/aurora/plugin.json`

### `plugins/aurora/plugin.json`: plugin entry point

Line 4 starts `plugins/aurora/index.ts`.

```json
  "entry": "./index.ts"
```

No test in the map calls into it.

## `scripts/sync-sky.sh`

### `scripts/sync-sky.sh`: executable file with a shebang

Line 1 starts `scripts/sync-sky.sh`.

```
#!/usr/bin/env bash
```

No test in the map calls into it.

## `sim/Dockerfile`

### `python -m observatory.ephemeris.cli serve --port 8080`: container entry point

Line 10 starts `sim/src/observatory/ephemeris/cli.py`.

```dockerfile
CMD ["python", "-m", "observatory.ephemeris.cli", "serve", "--port", "8080"]
```

Exercised by `sim/tests/test_cli.py` at line 7:

```python

def test_refuses_an_unknown_body(capsys):
    assert main(["table", "Pluto"]) == 2
    assert "unknown body 'Pluto'" in capsys.readouterr().err


def test_prints_one_row_a_day(service):
```

## `sim/pyproject.toml`

### `ephemeris`: Python console script

Line 13 starts `main` in `sim/src/observatory/ephemeris/cli.py`.

```toml
ephemeris = "observatory.ephemeris.cli:main"
```

Exercised by `sim/tests/test_cli.py` at line 7:

```python

def test_refuses_an_unknown_body(capsys):
    assert main(["table", "Pluto"]) == 2
    assert "unknown body 'Pluto'" in capsys.readouterr().err


def test_prints_one_row_a_day(service):
```

## `sim/src/observatory/__main__.py`

### `sim/src/observatory/__main__.py`: Python main guard

Line 1 starts `sim/src/observatory/__main__.py`.

```
"""Runs the ephemeris command line as python -m observatory."""
```

No test in the map calls into it.

## `sim/src/observatory/tools/rebuild.py`

### `sim/src/observatory/tools/rebuild.py`: Python main guard

Line 42 starts `sim/src/observatory/tools/rebuild.py`.

```
if __name__ == "__main__":
```

No test in the map calls into it.

## `web/app/api/stars/route.ts`

### `/api/stars`: web route

Line 1 starts `web/app/api/stars/route.ts`.

No test in the map calls into it.

## `web/app/page.tsx`

### `/`: web route

Line 1 starts `web/app/page.tsx`.

No test in the map calls into it.

## `web/package.json`

### `export-sky`: command installed by the package

Line 7 starts `web/src/cli/export-sky.ts`.

```json
    "export-sky": "./dist/cli/export-sky.js"
```

Exercised by `web/src/cli/export-sky.test.ts` at line 6:

```typescript
it("prints the brightest stars as CSV", () => {
  const out: string[] = [];
  expect(exportSky(["--csv", "--limit", "2"], (line) => out.push(line))).toBe(0);
  expect(out.join("\n").split("\n")).toEqual([
    "name,ra,dec,magnitude",
    "Sirius,06h 45m 09s,-16d 42m 58s,-1.46 mag",
    "Canopus,06h 23m 57s,-52d 41m 46s,-0.74 mag",
```

### `catalog`: package script

Line 13 starts `web/scripts/build-catalog.mjs`.

```json
    "catalog": "node scripts/build-catalog.mjs data/bright-stars.csv public/catalog.json",
```

No test in the map calls into it.

### `sync`: package script

Line 14 starts `scripts/sync-sky.sh`.

```json
    "sync": "bash ../scripts/sync-sky.sh",
```

No test in the map calls into it.

### `test`: development script

Line 15 starts `web/scripts/run-tests.mjs`.

```json
    "test": "node scripts/run-tests.mjs"
```

No test in the map calls into it.
