# Pre-registration: how far can Bard's score be checked, and what must it show?

Written 15 Dec 2026, before any of the checks below were run. The git tag `prereg-2026-12-15` marks this file, the frozen rules and the event list. Anything changed after the tag is reported as a change, with the reason.

## What is frozen
- The score in [`js/bard.js`](js/bard.js) as of commit `75f7ac5`:
  - cooling: 0.5 or 1.0 °C below the warmest of the 4 days before
  - cold water: 21 °C or less, or 19 °C or less
  - onshore wind: 28 or 38 km/h, from 270° round to 30°
  - 0 to 1 points is Low, 2 to 3 Stay alert, 4 or more High
- The seven forecast points in [`js/app.js`](js/app.js).
- How the rules were set: by hand, from one event, 18 to 22 Jan 2025. That is the **training event**. A check on it is not independent evidence.
- One thing was already seen before this file: an earlier replay of Dec 2024 to Feb 2026 at three stretches. It found High days on 25 to 28 Feb 2025 with no known stranding. The rules were not changed after it.

## Ground truth, stated first
Strandings in the UAE are not rare, separate events. They run all winter: about 300 a year in Abu Dhabi (EAD), "about 8 turtles a day on average" at the Dubai project, and "as many as 50 ... in one day" after a storm. The public record (news, iNaturalist, OBIS) gives **one** precisely dated spike: Dubai, about 20 to 22 Jan 2025. That is the training event. The sources are listed in [`analysis/events.csv`](analysis/events.csv).

So the test of Bard's High days against stranding spikes needs daily intake counts, which the rescue centres hold. That test is fixed below (Test 8), and it runs as soon as a rescue centre shares them. The checks before it test everything else.

## Data
- **Sea temperature, 1981 to now:** NOAA OISST v2.1 (daily mean, 0.25° grid, a satellite and in-situ blend), from NOAA CoastWatch ERDDAP, at the nearest sea cell to each point.
- **Sea temperature, Dec 2022 to now:** Open-Meteo Marine daily minimum, the feed the live app uses. Before Dec 2022 the feed has no data.
- **Wind:** ERA5 reanalysis via the Open-Meteo Archive API, daily maximum 10 m wind and dominant direction.
- **Forecasts as issued:** the Open-Meteo Previous Runs API (wind forecast 1, 2 and 3 days ahead).
- Before the score runs on OISST, OISST is shifted per point by its mean winter (Dec to Feb) difference from Open-Meteo over the overlap. The shift is reported.

## Checks, with the expected result written down now
"Winter" is 1 Dec to 28/29 Feb. The "coast level" for a day is the highest level of the seven points.

1. **Do the two sea-temperature sources agree?** Over the Dec 2022 to Feb 2026 overlap, per point. Expected: mean winter difference under 1 °C, and day-to-day correlation of 0.8 or more. If not, every temperature threshold is source-dependent, and that is reported.
2. **Training event.** Does the coast reach High between 17 and 22 Jan 2025 on Open-Meteo data (in-sample, by construction) **and** on OISST data (a second, independent temperature source)?
3. **Does it cry wolf?** Over 1982/83 to 2025/26 (44 winters), the coast level. Expected: High on 10 % of winter days or fewer on average, and in no single winter on more than 25 % of days. Also reported: High days outside Nov to Mar, which should be close to zero.
4. **How unusual was January 2025?** Where the 18 to 22 Jan 2025 spell ranks among all winter days since 1982, by points. Expected: in the top 5 % of days.
5. **Simpler rules.** Each simpler rule is set to fire on the same number of winter days as Bard's coast High:
   - A. cold water only (the coldest days)
   - B. calendar only (the same fixed dates every winter)
   - C. onshore wind only (the windiest onshore days)
   Reported for each: does it catch the training event? And how much do its alert days overlap with Bard's? Bard is only worth its three parts if A, B or C miss the training event, or alert on mostly different days.
6. **Robustness.** Each threshold moved by ±0.5 °C (cold water, cooling) or ±5 km/h (wind), one at a time. Reported: High days per winter, and whether the training event stays High. Expected: no single move changes High days per winter by more than half, and the training event stays High under at least 5 of the 6 moves.
7. **The forecast as people would have seen it.** For the winters the Previous Runs API covers, the coast level computed with the wind forecast from 1, 2 and 3 days earlier, against the level computed with what happened. Expected: agreement on Low/Stay alert/High on 80 % or more of days at 1 day ahead.
8. **Against real strandings (runs when daily intake data arrives).** With daily intake counts from a rescue centre (EAD, The National Aquarium, Yas SeaWorld or the Dubai project):
   - a **spike day** is one with more turtles taken in than the 90th percentile for that winter
   - a spike is caught if the coast reaches High in the 5 days up to it
   - Pass: catches at least two thirds of spikes, and beats A, B and C (matched as in 5) on catches, or ties them with fewer High days.

## What gets reported
Every check above is reported in [`analysis/RESULTS.md`](analysis/RESULTS.md), with its expected result and what happened, whether or not it matched.

## Changes after the tag
- 19 Dec 2026: the paragraph under "Ground truth, stated first" was shortened. No check, expected result or pass rule was changed. The file as first written is at the tag `prereg-2026-12-15`.
