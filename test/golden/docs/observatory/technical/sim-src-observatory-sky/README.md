<!-- Written by hakutaku docs. Edits here are lost on the next run: write explanations in explain/ instead. -->
# Component `sim/src/observatory/sky/`

`sim/src/observatory/sky/` holds 5 production files and 0 test files, 102 lines in all. 1 of its files is in the core set, and none is an entry point.

## Summary

*No explanation is written for this yet: [the brief](../../brief.md) asks an agent for it, in `explain/summary-sim-src-observatory-sky-e6f13c3d.md` against the source hash `8f24d407489c60c551ff32c805c5a3cb5dcc647435a99c6398dac16385e7c40d`.*

## Neighbourhood

An arrow is a component whose production files import another's; its label counts the imports.

```mermaid
flowchart LR
  n0["sim/src/observatory/sky/"]
  n1["sim/src/observatory/ephemeris/"]
  n2["sim/src/observatory/catalog/"]
  n0 -->|"3"| n1
  n0 -->|"1"| n2
  n1 -->|"1"| n0
```

Every one of its 2 neighbours is drawn.

| It imports from | Imports |
| --- | --- |
| [sim\/src\/observatory\/ephemeris\/](../sim-src-observatory-ephemeris/README.md) | 3 |
| [sim\/src\/observatory\/catalog\/](../sim-src-observatory-catalog/README.md) | 1 |

| Imported by | Imports |
| --- | --- |
| [sim\/src\/observatory\/ephemeris\/](../sim-src-observatory-ephemeris/README.md) | 1 |

## Files

Production files, the most depended-on first:

| File | Lines | Rank | Imported by | Core |
| --- | --- | --- | --- | --- |
| `sim/src/observatory/sky/tonight.py` | 23 | 35 | 2 | yes |
| `sim/src/observatory/sky/coordinates.py` | 40 | 37 | 3 | no |
| `sim/src/observatory/sky/refraction.py` | 15 | 38 | 2 | no |
| `sim/src/observatory/sky/twilight.py` | 23 | 39 | 2 | no |
| `sim/src/observatory/sky/__init__.py` | 1 | 60 | 0 | no |

It holds no test file.

## Entry points

None of its files is an entry point.

## Definitions

The 8 most used of its 13 definitions, the most used first. Callers are counted as `code_callers` counts them by default: bound and scoped calls, tests included, name matches left out. Calls are the bound and scoped calls the map stores.

### `local_sidereal_degrees`

A function in `sim/src/observatory/sky/coordinates.py` at line 14, used by 1 other production file.

- Called at 2 sites from 2 definitions in 2 files: 0 bound, 2 scoped. The strongest: `tonight` in `sim/src/observatory/sky/tonight.py` (scoped), `test_sidereal_time_is_in_one_turn` in `sim/tests/test_coordinates.py` (scoped).
- It calls no definition the map binds.

### `sun_ra_dec`

A function in `sim/src/observatory/sky/coordinates.py` at line 19, used by 1 other production file.

- Called at 2 sites from 2 definitions in 2 files: 0 bound, 2 scoped. The strongest: `tonight` in `sim/src/observatory/sky/tonight.py` (scoped), `test_the_sun_is_far_south_at_the_december_solstice` in `sim/tests/test_tonight.py` (scoped).
- Calls 1 definition at 1 site: `heliocentric_xy` in `sim/src/observatory/ephemeris/planets.py` (scoped).

### `altitude_azimuth`

A function in `sim/src/observatory/sky/coordinates.py` at line 30, used by 1 other production file.

- Called at 4 sites from 3 definitions in 2 files: 0 bound, 4 scoped. The strongest: `tonight` in `sim/src/observatory/sky/tonight.py` (scoped), `test_a_star_on_the_meridian_at_the_zenith` in `sim/tests/test_coordinates.py` (scoped), `test_the_celestial_pole_sits_at_the_observers_latitude` in `sim/tests/test_coordinates.py` (scoped).
- It calls no definition the map binds.

### `apparent_altitude`

A function in `sim/src/observatory/sky/refraction.py` at line 13, used by 1 other production file.

- Called at 2 sites from 2 definitions in 2 files: 0 bound, 2 scoped. The strongest: `tonight` in `sim/src/observatory/sky/tonight.py` (scoped), `test_stars_appear_higher_than_they_are` in `sim/tests/test_refraction.py` (scoped).
- Calls 1 definition at 1 site: `refraction_arcmin` in `sim/src/observatory/sky/refraction.py` (scoped).

### `tonight`

A function in `sim/src/observatory/sky/tonight.py` at line 10, used by 1 other production file.

- Called at 3 sites from 3 definitions in 2 files: 0 bound, 3 scoped. The strongest: `main` in `sim/src/observatory/ephemeris/cli.py` (scoped), `test_midnight_in_december_is_night_in_london` in `sim/tests/test_tonight.py` (scoped), `test_noon_in_june_is_day_in_london` in `sim/tests/test_tonight.py` (scoped).
- Calls 7 definitions at 8 sites: `julian_day` in `sim/src/observatory/ephemeris/timescale.py` (scoped), `local_sidereal_degrees` in `sim/src/observatory/sky/coordinates.py` (scoped), `sun_ra_dec` in `sim/src/observatory/sky/coordinates.py` (scoped), and 4 more.

### `twilight_phase`

A function in `sim/src/observatory/sky/twilight.py` at line 8, used by 1 other production file.

- Called at 3 sites from 3 definitions in 3 files: 0 bound, 3 scoped. The strongest: `tonight` in `sim/src/observatory/sky/tonight.py` (scoped), `is_dark_enough` in `sim/src/observatory/sky/twilight.py` (scoped), `test_phases` in `sim/tests/test_twilight.py` (scoped).
- It calls no definition the map binds.

### `OBLIQUITY`

A constant in `sim/src/observatory/sky/coordinates.py` at line 10, used by 0 other production files.

- A constant is used, not called: `code_references` lists its uses.

### `EARTH_PERIHELION`

A constant in `sim/src/observatory/sky/coordinates.py` at line 11, used by 0 other production files.

- A constant is used, not called: `code_references` lists its uses.

## Examples

Lines from the tests that call its core definitions, as the map stores them, secrets redacted:

### `tonight`, called in `sim/tests/test_tonight.py` at line 16

```python

def test_midnight_in_december_is_night_in_london():
    report = tonight(*LONDON, datetime(2026, 12, 21, 0, 0, tzinfo=timezone.utc))
    assert report["phase"] == "night"
    assert report["stars"]
    assert all(altitude > 0 for _, altitude, _ in report["stars"])
```
