# Results of the pre-registered checks

Run 15 to 16 Dec 2026. The plan, with every expected result, was fixed first in [`PREREGISTRATION.md`](../PREREGISTRATION.md) (git tag `prereg-2026-12-15`). Checks 1, 2 and 7 are reported below. Checks 3 to 6 are being worked on and will be published with the changes they lead to. Check 8 waits for data.

Rebuild everything:
```
node analysis/fetch.mjs            # downloads the data into analysis/data/ (about 10 minutes, NOAA is slow)
node analysis/check.mjs frozen     # the rules as pre-registered
node analysis/check.mjs current    # the rules in js/bard.js now
```
Raw numbers: [`results-frozen.json`](results-frozen.json), [`results-current.json`](results-current.json).

## Summary

| # | Check | Expected | Result (pre-registered rules) | Verdict |
|---|---|---|---|---|
| 1 | Do the two sea-temperature sources agree? | Difference under 1 °C, correlation 0.8+ | Difference 0.39 to 0.75 °C; correlation 0.97 to 0.99; day-to-day changes 0.93 to 0.96 | **Pass** |
| 2 | Training event (22 Jan 2025) | High on both sources | High on 22 Jan on both; Stay alert from 18 Jan | **Pass** (in-sample) |
| 3 to 6 | How often High comes up, how unusual January 2025 was, simpler rules, robustness | See the plan | **In progress.** These results will be published with the improvements they led to |
| 7 | The forecast as people saw it | 80 %+ agreement 1 day ahead | **95 %** 1 day ahead, 93 % at 2, 92 % at 3; always within one level; 20 of 21 High days forecast as High a day ahead | **Pass** |
| 8 | Against real strandings | Catches two thirds of spike days | No public daily stranding data exists. The request to rescue centres is drafted ([`proof/partnership/data-request.md`](../proof/partnership/data-request.md)) | **Not run yet** |

**What this means so far:**
- **The data Bard runs on is reliable.** Two independent sea-temperature records agree within a degree.
- **The forecast is stable.** The level forecast a day or three ahead is the same as what then happened on more than 9 days in 10.
- **Bard flags the January 2025 cold spell.** That is the event the rules were tuned on, so it is a check, not proof.
- **Whether Bard's High days are stranding days** will only be known when a rescue centre shares daily intake counts (check 8).

## Change 1, after registration: High needs cold water

The backtest found High days in summer. For example, Bu Tinah on 20 Jun 1990: water at 30.1 °C, which had cooled by 1.0 °C, and a 40 km/h wind from 313°. Cooling plus a summer Shamal adds up to 4 points with no cold water at all. A turtle is not cold-stunned in 30 °C water.

So from 16 Dec 2026, [`js/bard.js`](../js/bard.js) gives High only when the cold-water sign is present; otherwise the day stays Stay alert. This change comes from biology, not from fitting the data. Nothing else was changed, because with one dated event, any further tuning would only fit that one event. With the change, January 2025 is still High on both sources, and the forecast check is unchanged (95 % agreement a day ahead).

## Details

### 1. The two sea-temperature sources
NOAA OISST v2.1 against Open-Meteo Marine (the app's feed), 336 winter days from Dec 2022 to Feb 2026:

| Stretch | NOAA cell, km away | Open-Meteo minus OISST (°C) | Correlation | Correlation of daily changes | Coldest day, Open-Meteo / OISST (°C) |
|---|---|---|---|---|---|
| Bu Tinah | 8.6 | −0.62 | 0.99 | 0.95 | 19.4 / 19.5 |
| Al Mirfa | 12.8 | −0.65 | 0.98 | 0.93 | 19.1 / 19.7 |
| Ruwais | 9.4 | −0.75 | 0.97 | 0.94 | 19.3 / 19.5 |
| Sir Bani Yas | 8.6 | −0.49 | 0.99 | 0.95 | 19.5 / 19.5 |
| Dalma | 12.8 | −0.39 | 0.98 | 0.96 | 19.5 / 19.0 |
| Al Yasat | 12.8 | −0.55 | 0.98 | 0.93 | 18.2 / 18.3 |
| Al Sila | 9.4 | −0.60 | 0.98 | 0.94 | 18.2 / 18.4 |

- Open-Meteo is about 0.6 °C colder, as expected: it is a daily minimum, and OISST is a daily mean. That offset is removed before the 1982 to 2026 backtest.
- Ruwais and Sir Bani Yas fall in the same NOAA cell.

### 7. The forecast
- **Source:** the Open-Meteo Previous Runs API, the wind as forecast 1, 2 and 3 days earlier.
- **Period:** 224 winter days, Jan 2024 to Feb 2026. Older forecasts are not archived.
- **Limit:** past sea-temperature forecasts are not archived either, so every lead uses the sea temperature of the day itself. This tests the wind forecast only. Sea temperature changes slowly, but it is still a limit.

## Where the thresholds come from, and where they do not
- **I found no published cold-stun temperature for Gulf turtles.** The regional report on hawksbills says Gulf surface water ranges "from a minimum of 16°C during winter months" and that "the cold winter temperatures cause many smaller turtles to strand cold-stunned". It also states "No data exists for hawksbill turtle temperature tolerance limits", though in a passage about heat (EWS-WWF and Marine Research Foundation, *Marine Turtle Conservation Project Final Scientific Report, Arabian Region*, submitted to the CBD in 2015). Bard's 19 and 21 °C thresholds are therefore set from this coast's own winter range, not from turtle physiology.
- **The 10 °C figure is for the Atlantic.** Kemp's ridley turtles in the Atlantic cold-stun below about 10 °C (Griffin et al. 2019, *PLOS ONE*, doi:10.1371/journal.pone.0211503). Offshore Gulf water never gets that cold (the lowest here is about 18 °C), which is why Bard looks for sudden cooling and wind rather than a fixed temperature.
- **Wind has local support.** Along the Abu Dhabi shoreline, the timing and location of turtle strandings was linked to the dominant Shamal winds (AlMusallami et al. 2024, *Marine Pollution Bulletin*, doi:10.1016/j.marpolbul.2024.117029). The Shamal blows from the north-west, inside Bard's onshore sector of 270° to 30°.
- **Nearshore water is much colder than the data shows.** The National Aquarium says winter water near shore "drops to 12°C or 13°C" (Khaleej Times, 29 May 2025). The nearest satellite cells are 9 to 13 km offshore and never go below about 18 °C. Shallow lagoons, where young turtles feed, cool much faster than the open sea, so Bard sees the offshore signal, not the water the turtle is in.
- **Cold stunning is confirmed in UAE turtles.** Four of eight rehabilitated green turtles tracked in one UAE study had been cold-stunned (Robinson et al. 2017, *PLOS ONE*, doi:10.1371/journal.pone.0184286).

## Limits
- One dated stranding spike in the public record, and the rules were tuned on it. No check here is a test against real strandings. Check 8 is.
- News reports cover some years and miss others, so no list of quiet winters can be built from them.
- NOAA cells are 9 to 13 km offshore and 25 km wide. Lagoons and creeks are not resolved.
- ERA5 wind is a reanalysis (about 30 km), not a measurement at the beach.
