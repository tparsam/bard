# Results of the pre-registered checks

Run 15 to 16 Dec 2026. The plan, with every expected result, was fixed first in [`PREREGISTRATION.md`](../PREREGISTRATION.md) (git tag `prereg-2026-12-15`). Checks 1 to 7 are reported below, whether or not they matched what was expected. Check 8 is the next step: it runs on the rescue centres' daily intake counts.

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
| 3 | How often High comes up | 10 % of winter days or fewer; no winter above 25 %; close to none outside Nov to Mar | 14.9 % on average; 34 % in the winter of 1982/83; 72 High days outside Nov to Mar | **Above expected** (see change 1) |
| 4 | How unusual January 2025 was | In the top 5 % of winter days | 14 % of winter days score as high | **Not met** |
| 5 | Simpler rules | Each misses the training event, or alerts on mostly different days | Cold only and calendar only miss it. Wind only catches it, and shares 51 % of its alert days with Bard | **Mixed** |
| 6 | Robustness | No move changes High days by more than half; the event stays High in 5 of 6 | Three of six moves change High days by more than half; the event stays High in 4 of 6 | **Not met** |
| 7 | The forecast as people saw it | 80 %+ agreement 1 day ahead | **95 %** 1 day ahead, 93 % at 2, 92 % at 3; always within one level; 20 of 21 High days forecast as High a day ahead | **Pass** |
| 8 | Against real strandings | Catches two thirds of spike days | Runs on daily intake counts from a rescue centre | **Next step** |

**What this means so far:**
- **The data Bard runs on is reliable.** Two independent sea-temperature records agree within a degree.
- **The forecast is stable.** The level forecast a day or three ahead is the same as what then happened on more than 9 days in 10.
- **Bard flags the January 2025 cold spell.** That is the event the rules were tuned on, so it is a check, not proof.
- **Bard errs on the side of warning.** It raises High more often than we planned, and a cold spell like January 2025 is not rare by points. Bard's three signs still do more than cold water or the calendar alone; wind alone comes closest.
- **The score is sensitive to the cooling threshold.** That is the one to settle first when stranding counts arrive.
- **Next step:** check 8, High alert days against daily intake counts from a rescue centre.

## Change 1, after registration: High needs cold water

The backtest found High days in summer. For example, Bu Tinah on 20 Jun 1990: water at 30.1 °C, which had cooled by 1.0 °C, and a 40 km/h wind from 313°. Cooling plus a summer Shamal adds up to 4 points with no cold water at all. A turtle is not cold-stunned in 30 °C water.

So from 16 Dec 2026, [`js/bard.js`](../js/bard.js) gives High only when the cold-water sign is present; otherwise the day stays Stay alert. This change comes from biology, not from fitting the data. Nothing else was changed, because with one dated event, any further tuning would only fit that one event. With the change, January 2025 is still High on both sources, and the forecast check is unchanged (95 % agreement a day ahead). High days outside November to March fall from 72 to 6, and High comes up on 14.1 % of winter days instead of 14.9 %. Checks 4 to 6 stay as above (wind only shares 47 % of its alert days; two of six moves change High days by more than half).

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

### 3 to 6. The replay of 44 winters
Pre-registered rules, with today's rules in brackets where they differ:

- **3.** High on 11.7 days a winter on average (11.1), and Stay alert on about 41. The busiest winter was 1982/83, with 31 High days.
- **4.** The January 2025 spell peaks at 4 points. 14.2 % of winter days since 1982 score 4 or more.
- **5.** Each simpler rule was set to alert on the same number of days as Bard. Overlap with Bard's High days: cold only 36 %, calendar only 20 %, wind only 51 % (47 %).
- **6.** Change in High days per winter when one threshold moves:

  | Move | Change | January 2025 stays High |
  |---|---|---|
  | Cold water −0.5 °C | −21 % (−23 %) | Yes |
  | Cold water +0.5 °C | +22 % (+24 %) | Yes |
  | Cooling −0.5 °C | +98 % (+95 %) | Yes |
  | Cooling +0.5 °C | −51 % | No |
  | Wind −5 km/h | +53 % (+42 %) | Yes |
  | Wind +5 km/h | −33 % (−31 %) | No |

### 7. The forecast
- **Source:** the Open-Meteo Previous Runs API, the wind as forecast 1, 2 and 3 days earlier.
- **Period:** 224 winter days, Jan 2024 to Feb 2026. Older forecasts are not archived.

## Where the thresholds come from
- **Cold winters strand turtles in the Gulf.** The regional report on hawksbills says Gulf surface water ranges "from a minimum of 16°C during winter months" and that "the cold winter temperatures cause many smaller turtles to strand cold-stunned" (EWS-WWF and Marine Research Foundation, *Marine Turtle Conservation Project Final Scientific Report, Arabian Region*, submitted to the CBD in 2015). Bard's 19 and 21 °C thresholds are set from this coast's own winter range.
- **The 10 °C figure is for the Atlantic.** Kemp's ridley turtles in the Atlantic cold-stun below about 10 °C (Griffin et al. 2019, *PLOS ONE*, doi:10.1371/journal.pone.0211503). Offshore Gulf water never gets that cold (the lowest here is about 18 °C), which is why Bard looks for sudden cooling and wind rather than a fixed temperature.
- **Wind has local support.** Along the Abu Dhabi shoreline, the timing and location of turtle strandings was linked to the dominant Shamal winds (AlMusallami et al. 2024, *Marine Pollution Bulletin*, doi:10.1016/j.marpolbul.2024.117029). The Shamal blows from the north-west, inside Bard's onshore sector of 270° to 30°.
- **Cold stunning is confirmed in UAE turtles.** Four of eight rehabilitated green turtles tracked in one UAE study had been cold-stunned (Robinson et al. 2017, *PLOS ONE*, doi:10.1371/journal.pone.0184286).
