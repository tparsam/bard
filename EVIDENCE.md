# Evidence

Every number Bard states, where it comes from, and how to make it again. Each one carries a label:
- **measured:** counted from data by code in this repository
- **modelled:** from a rule or a model, such as Bard's own score
- **reported:** from a published source, not checked by us
- **assumed:** not checked by anyone yet

The checks of the score, with what was expected and what happened, are in [`analysis/RESULTS.md`](analysis/RESULTS.md).

## The problem

| # | Claim | Number | Label | Source |
|---|---|---|---|---|
| 1 | Sea turtles in Abu Dhabi's waters | about 5,500, about 1,500 of them hawksbills | reported | The National, 25 Feb 2021 |
| 2 | Turtles found cold-stunned on Abu Dhabi's beaches each year | at least 300 | reported | The National, 25 Feb 2021; Gulf News (WAM), 1 Apr 2022 |
| 3 | Turtles rescued in Abu Dhabi, 2024/25 season | 287 (more than 1,500 since 2016) | reported | Khaleej Times, 29 May 2025 |
| 4 | Turtles washed ashore by "high winds and cold temperatures" | about 20 to 22 Jan 2025, Dubai; 12 taken in over two days | reported | Khaleej Times, 22 Jan 2025 |
| 5 | Stranding season and peaks, Dubai | November to March; about 8 a day on average, up to 50 in one day after a storm | reported | The National, 26 Jan 2017 |
| 6 | Strandings timed with Shamal winds, Abu Dhabi shoreline | qualitative | reported | AlMusallami et al. 2024, *Marine Pollution Bulletin*, doi:10.1016/j.marpolbul.2024.117029 |
| 7 | Nearshore winter water | "drops to 12°C or 13°C" | reported | National Aquarium, in Khaleej Times, 29 May 2025 |
| 8 | Rescue line | 800555 | reported | Environment Agency Abu Dhabi, via the articles above |

Links to every article are in [`analysis/events.csv`](analysis/events.csv) and the README.

## The app

| # | Claim | Number | Label | How to make it again |
|---|---|---|---|---|
| 9 | Tracked turtles in the data | 51 turtles, 7,783 positions | measured | `node scripts/turtle-counts.js occurrence.txt` (OBIS-SEAMAP dataset 2069) |
| 10 | Tracked turtles within 30 km of each stretch | Bu Tinah 36, Al Mirfa 17, Ruwais 13, Sir Bani Yas 9, Dalma 5, Al Yasat 2, Al Sila 2 | measured | same command |
| 11 | The score: thresholds 0.5/1.0 °C cooling, 21/19 °C, 28/38 km/h onshore | as listed | **assumed**, set by hand on one event (no published cold-stun temperature for Gulf turtles; see RESULTS.md) | [`js/bard.js`](js/bard.js); `node tests/test.js` |
| 12 | High only with cold water | rule | modelled; added 16 Dec 2026 after the backtest found High days in 30 °C water | RESULTS.md, change 1 |

## The checks

| # | Claim | Number | Label | How to make it again |
|---|---|---|---|---|
| 13 | 22 Jan 2025 is High at the coast; Stay alert from 18 Jan | Bu Tinah: 19.6 °C, cooled from 20.4 °C, 38 km/h from 359° | modelled on measured inputs; **in-sample** (the rules were set on this event) | `node analysis/check.mjs current`, check 2 |
| 14 | The app's sea temperature agrees with NOAA's satellite record | 0.4 to 0.75 °C colder (a daily minimum against a daily mean); correlation 0.97 to 0.99 | measured | check 1 |
| 16 | The day-ahead forecast gives the same level as what happened | 95 % of winter days (Jan 2024 to Feb 2026); 93 % at 2 days, 92 % at 3 | measured | check 7 |
| 19 | Bard's High days match real stranding spikes | **not known**: no public daily stranding data exists | — | check 8 runs when a rescue centre shares daily counts |

## The people

| # | Claim | Number | Label | Where |
|---|---|---|---|---|
| 20 | Testers in round 1 | 2 (a beach visitor and resident, a camper on the Al Dhafra coast); clarity 4 and 4.5 out of 5; both picked the forecast's highest-risk day and found the call button | measured, small sample | [`proof/user-tests/`](proof/user-tests/) |
| 21 | Round 2 protocol, with its pass rule fixed in advance | 7 timed tasks | — | [`proof/user-tests/PROTOCOL.md`](proof/user-tests/PROTOCOL.md) |
