<!-- Written by hakutaku docs. Edits here are lost on the next run: write explanations in explain/ instead. -->
# Component `sim/src/observatory/ephemeris/`

`sim/src/observatory/ephemeris/` holds 9 production files and 0 test files, 348 lines in all. 4 of its files are in the core set, and 1 is an entry point.

## Summary

*No explanation is written for this yet: [the brief](../../brief.md) asks an agent for it, in `explain/summary-sim-src-observatory-ephemeris-b14dad40.md` against the source hash `54ca56fde0ee5efd3ffdd73c68ebd9fdb1a0bff2f239bd1d43520c77d358b78a`.*

## Neighbourhood

An arrow is a component whose production files import another's; its label counts the imports.

```mermaid
flowchart LR
  n0["sim/src/observatory/ephemeris/"]
  n1["sim/src/observatory/sky/"]
  n2["sim/src/observatory/"]
  n3["sim/src/observatory/tools/"]
  n0 -->|"1"| n2
  n0 -->|"1"| n1
  n1 -->|"3"| n0
  n3 -->|"2"| n0
  n2 -->|"1"| n0
```

Every one of its 3 neighbours is drawn.

| It imports from | Imports |
| --- | --- |
| [sim\/src\/observatory\/](../sim-src-observatory/README.md) | 1 |
| [sim\/src\/observatory\/sky\/](../sim-src-observatory-sky/README.md) | 1 |

| Imported by | Imports |
| --- | --- |
| [sim\/src\/observatory\/sky\/](../sim-src-observatory-sky/README.md) | 3 |
| [sim\/src\/observatory\/tools\/](../sim-src-observatory-tools/README.md) | 2 |
| [sim\/src\/observatory\/](../sim-src-observatory/README.md) | 1 |

## Files

Production files, the most depended-on first:

| File | Lines | Rank | Imported by | Core |
| --- | --- | --- | --- | --- |
| `sim/src/observatory/ephemeris/timescale.py` | 31 | 2 | 11 | yes |
| `sim/src/observatory/ephemeris/interpolate.py` | 22 | 9 | 3 | yes |
| `sim/src/observatory/ephemeris/service.py` | 53 | 10 | 4 | yes |
| `sim/src/observatory/ephemeris/planets.py` | 35 | 14 | 4 | yes |
| `sim/src/observatory/ephemeris/cli.py` | 66 | 22 | 2 | no |
| `sim/src/observatory/ephemeris/table.py` | 50 | 25 | 2 | no |
| `sim/src/observatory/ephemeris/moon.py` | 39 | 33 | 2 | no |
| `sim/src/observatory/ephemeris/server.py` | 51 | 34 | 1 | no |
| `sim/src/observatory/ephemeris/__init__.py` | 1 | 59 | 0 | no |

It holds no test file.

## Entry points

| Entry point | Kind | Launched by |
| --- | --- | --- |
| `main` in `sim/src/observatory/ephemeris/cli.py` | `console-script` | `sim/pyproject.toml` line 13 |
| `sim/src/observatory/ephemeris/cli.py` | `container` | `sim/Dockerfile` line 10 |

## Definitions

The 8 most used of its 45 definitions, the most used first. Callers are counted as `code_callers` counts them by default: bound and scoped calls, tests included, name matches left out. Calls are the bound and scoped calls the map stores.

### `julian_day`

A function in `sim/src/observatory/ephemeris/timescale.py` at line 12, used by 4 other production files.

- Called at 12 sites from 12 definitions in 7 files: 0 bound, 12 scoped. The strongest: `EphemerisService.where` in `sim/src/observatory/ephemeris/service.py` (scoped), `EphemerisService.distance` in `sim/src/observatory/ephemeris/service.py` (scoped), `main` in `sim/src/observatory/ephemeris/cli.py` (scoped), and 9 more.
- It calls no definition the map binds.

### `EphemerisService`

A class in `sim/src/observatory/ephemeris/service.py` at line 13, used by 3 other production files.

- Called at 4 sites from 4 definitions in 4 files: 0 bound, 4 scoped. The strongest: `main` in `sim/src/observatory/ephemeris/cli.py` (scoped), `serve` in `sim/src/observatory/ephemeris/server.py` (scoped), `rebuild` in `sim/src/observatory/tools/rebuild.py` (scoped), and 1 more.
- It calls no definition the map binds.

### `EphemerisService.bodies`

A method in `sim/src/observatory/ephemeris/service.py` at line 21, used by 3 other production files.

- Called at 3 sites from 3 definitions in 3 files: 0 bound, 3 scoped. The strongest: `main` in `sim/src/observatory/ephemeris/cli.py` (scoped), `EphemerisHandler.do_GET` in `sim/src/observatory/ephemeris/server.py` (scoped), `rebuild` in `sim/src/observatory/tools/rebuild.py` (scoped).
- It calls no definition the map binds.

### `lagrange`

A function in `sim/src/observatory/ephemeris/interpolate.py` at line 11, used by 2 other production files.

- Called at 4 sites from 4 definitions in 3 files: 0 bound, 4 scoped. The strongest: `EphemerisService.distance` in `sim/src/observatory/ephemeris/service.py` (scoped), `EphemerisTable.interpolate` in `sim/src/observatory/ephemeris/table.py` (scoped), `test_lagrange_is_exact_on_a_cubic` in `sim/tests/test_interpolate.py` (scoped), and 1 more.
- It calls no definition the map binds.

### `heliocentric_xy`

A function in `sim/src/observatory/ephemeris/planets.py` at line 30, used by 2 other production files.

- Called at 4 sites from 4 definitions in 4 files: 0 bound, 4 scoped. The strongest: `EphemerisService._build` in `sim/src/observatory/ephemeris/service.py` (scoped), `sun_ra_dec` in `sim/src/observatory/sky/coordinates.py` (scoped), `test_each_planet_stays_between_perihelion_and_aphelion` in `sim/tests/test_planets.py` (scoped), and 1 more.
- Calls 1 definition at 1 site: `eccentric_anomaly` in `sim/src/observatory/ephemeris/planets.py` (scoped).

### `EphemerisService.where`

A method in `sim/src/observatory/ephemeris/service.py` at line 42, used by 2 other production files.

- Called at 2 sites from 2 definitions in 2 files: 0 bound, 2 scoped. The strongest: `print_table` in `sim/src/observatory/ephemeris/cli.py` (scoped), `EphemerisHandler.do_GET` in `sim/src/observatory/ephemeris/server.py` (scoped).
- Calls 4 definitions at 4 sites: `utc_to_tt` in `sim/src/observatory/ephemeris/timescale.py` (scoped), `julian_day` in `sim/src/observatory/ephemeris/timescale.py` (scoped), `EphemerisService.table_for` in `sim/src/observatory/ephemeris/service.py` (scoped), and 1 more.

### `main`

A function in `sim/src/observatory/ephemeris/cli.py` at line 45, used by 1 other production file.

- Called at 2 sites from 2 definitions in 2 files: 0 bound, 2 scoped. The strongest: the top level of `sim/src/observatory/__main__.py` (scoped), `test_refuses_an_unknown_body` in `sim/tests/test_cli.py` (scoped).
- Calls 11 definitions at 11 sites: `build_parser` in `sim/src/observatory/ephemeris/cli.py` (scoped), `julian_day` in `sim/src/observatory/ephemeris/timescale.py` (scoped), `phase_name` in `sim/src/observatory/ephemeris/moon.py` (scoped), and 8 more.

### `linear`

A function in `sim/src/observatory/ephemeris/interpolate.py` at line 4, used by 1 other production file.

- Called at 3 sites from 3 definitions in 2 files: 0 bound, 3 scoped. The strongest: `EphemerisTable.interpolate` in `sim/src/observatory/ephemeris/table.py` (scoped), `test_linear_halfway` in `sim/tests/test_interpolate.py` (scoped), `test_linear_on_one_point` in `sim/tests/test_interpolate.py` (scoped).
- It calls no definition the map binds.

## Examples

Lines from the tests that call its core definitions, as the map stores them, secrets redacted:

### `julian_day`, called in `sim/tests/test_service.py` at line 15

```python
def test_answers_close_to_the_elements(service, equinox):
    x, y, z = service.where("Mars", equinox)
    jd = timescale.utc_to_tt(timescale.julian_day(equinox))
    ex, ey = heliocentric_xy("Mars", jd)
    assert (x, y, z) == pytest.approx((ex, ey, 0.0), abs=1e-6)

```

### `EphemerisService`, called in `sim/tests/conftest.py` at line 19

```python
def service():
    """A service with short tables, so that tests build them quickly."""
    return EphemerisService(step_days=1.0, span_days=20)
```

### `lagrange`, called in `sim/tests/test_interpolate.py` at line 17

```python
    xs = [0, 1, 2, 3]
    ys = [x**3 - 2 * x for x in xs]
    assert lagrange(xs, ys, 1.5) == pytest.approx(1.5**3 - 3)


def test_lagrange_refuses_mismatched_points():
    with pytest.raises(ValueError):
```
