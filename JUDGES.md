# Bard: proof for the judges

Everything a judge needs, in one file. Bard is a sea chart of the Al Dhafra coast that warns which days this week are cold and windy enough to stun sea turtles, where to look first, and who to call.

| | |
|---|---|
| Live app | https://bard-mu.vercel.app (works on a phone or a laptop, no account) |
| Demo video | https://vimeo.com/1256654771 (2 min 26 s, captions), also in the repository: [`proof/demo.mp4`](proof/demo.mp4) |
| Pitch deck | [`deck/Bard-pitch-deck.pdf`](deck/Bard-pitch-deck.pdf) (8 slides) |
| Full write-up | [`README.md`](README.md) |
| Track | Tatweer Hackathon Edition 2, Track 1 (Environment), Al Dhafra |

## 1. See it working

**Hardware:** Bard has no hardware. It is software only: a web app that installs on a phone, and a small alert server. So the proof is the live app, the video and the screenshots.

Two minutes on the live app, from anywhere:

1. Open https://bard-mu.vercel.app. The chart colours seven stretches of coast by today's risk, from the live forecast.
2. Step through the day ruler under the chart. Every stretch recolours for that day.
3. Tap a stretch. Its note shows the level, the reasons, the sea temperature, the wind and how many of the 51 tagged turtles lived nearby.
4. Switch the chart to **January 2025** and step to 22 January. Bu Tinah and Marawah turns **!! High alert**, on the days turtles were reported washing ashore.
5. Press **Found a turtle?** The four steps and the Call 800555 bar appear.
6. Switch to Arabic, and to the night chart.

| The chart, today | A stretch opened | January 2025 replay |
|---|---|---|
| ![The opening chart](docs/screenshots/opening.jpg) | ![A stretch of coast opened](docs/screenshots/place-card.jpg) | ![The January 2025 replay](docs/screenshots/january-2025.jpg) |

| Phone | Found a turtle | Arabic |
|---|---|---|
| ![Phone: the chart](docs/screenshots/phone-chart.jpg) | ![Phone: the rescue steps](docs/screenshots/phone-found.jpg) | ![Phone: Arabic](docs/screenshots/phone-arabic.jpg) |

## 2. How it works

### How the data flows

```mermaid
flowchart TD
  OM["Open-Meteo Marine API<br/>daily minimum sea temperature"] --> LOAD
  OW["Open-Meteo Forecast API<br/>daily maximum wind and its direction"] --> LOAD
  AR["Open-Meteo Archive API<br/>January 2025 wind, for the replay"] --> LOAD
  TR["A sample of 51 satellite-tagged turtles, 2016 to 2019<br/>shows where turtles tend to live<br/>NOT used for the warning"] -->|"counted once per stretch"| RANK

  subgraph RULES["js/bard.js: one file, used by the page and by the alert server"]
    LOAD["load(): the forecast at the 7 stretches of coast"]
    SCORE["score(): THE WARNING, from weather only<br/>cooling, cold water, onshore wind<br/>Low, Stay alert or High<br/>covers every turtle on this coast"]
    RANK["rank(): where to look first<br/>highest risk first, then where more turtles live"]
    LOAD --> SCORE --> RANK
  end

  SCORE --> PAGE["index.html and js/app.js<br/>chart, day ruler, English and Arabic"]
  RANK --> PAGE
  PAGE --> SW["sw.js<br/>keeps the page and the last forecast for use offline"]
  PAGE -->|"a phone ticks its stretches"| SUB["api/subscribe.js"]
  SUB --> KV[("Upstash Redis<br/>one record per phone")]
  CRON["Vercel cron, 07:00 Gulf time"] --> NOTIFY["api/notify.js"]
  SCORE --> NOTIFY
  KV --> NOTIFY
  NOTIFY -->|"Web Push, encrypted"| PHONE["The phone's notification"]
  PAGE --> CALL["Call 800555"]
  PHONE --> CALL
```

**Bard is for every sea turtle on this coast, not for 51 of them.** The warning (`score()`) reads only the sea temperature and the wind. No turtle data goes into it, so it holds for any turtle in the water, of any species, tagged or not.

The 51 turtles are a sample. Researchers fitted 51 green turtles with satellite tags between 2016 and 2019, and their tracks show where turtles tend to live. Bard uses them for one thing: when two stretches have the same risk, the one where more of the tagged turtles lived is listed first under "Where to look first". Abu Dhabi's waters hold about 5,500 turtles.

The page and the alert server both load `js/bard.js`. There is one copy of the rules, so the notification can never disagree with the chart.

### How the data is structured

Bard has no database of its own apart from the list of phones that asked for alerts. Everything else is computed from the forecast each time.

**A stretch of coast** (`PLACES` in [`js/bard.js`](js/bard.js), seven of them):

```js
{ id: 'bu_tinah', lat: 24.62, lon: 53.04,   // the forecast point, at sea
  turtles: 36,                               // of the 51 tagged turtles, how many lived within 30 km (orders the list only)
  en: 'Bu Tinah and Marawah', ar: 'بوطينة ومروح' }
```

**A day at a stretch** (what `score()` returns, one for each of 4 past days and 7 forecast days):

```js
{ date: '2025-01-22',
  sst: 19.6, wind: 38, dir: 359,             // inputs: °C, km/h, degrees
  drop: 0.8,                                 // °C below the warmest of the 4 days before
  points: 4, level: 'high',                  // 'low' | 'watch' | 'high' | 'unknown'
  reasons: ['cooling', 'cold', 'wind'] }
```

**A phone that asked for alerts** (one Redis hash, `bard:subs`, keyed by a SHA-256 of the push address):

```js
{ sub: { endpoint, keys: { p256dh, auth } }, // the browser's push address and keys
  places: ['bu_tinah', 'mirfa'],
  level: 'watch',                            // 'watch' = Stay alert and High, 'high' = High only
  lang: 'en',
  last: '2026-12-20:high:true' }             // the last alert sent, so none is sent twice
```

No name, no account, no location. The phone's location, when "Nearest to me" is used, stays in the page.

**The scoring rule:**

| Sign | 1 point | 2 points |
|---|---|---|
| The sea cooling, below the warmest of the 4 days before | 0.5 °C or more | 1.0 °C or more |
| Cold water for the Gulf | 21 °C or less | 19 °C or less |
| Wind blowing ashore (from 270° round to 30°) | 28 km/h or more | 38 km/h or more |

0 to 1 points is Low alert, 2 to 3 is Stay alert, 4 or more is High alert, and High also needs at least one cold-water point.

## 3. Technical notes

### How the code works

About 900 lines, no build step, no framework and no npm dependencies.

| File | Lines | What it does |
|---|---|---|
| [`js/bard.js`](js/bard.js) | 74 | The rules, the seven stretches and the forecast loader. Runs in the browser and in Node |
| [`js/app.js`](js/app.js) | 149 | Scores every stretch and fills the page, in English and Arabic |
| [`index.html`](index.html) | | The chart, the day ruler, the alert controls, the day and night themes |
| [`sw.js`](sw.js) | 31 | Offline copy of the page and the last forecast; shows a notification when one arrives |
| [`api/_lib.js`](api/_lib.js) | 112 | Who gets told what; Web Push encryption (RFC 8291) and VAPID signing (RFC 8292) on Node's own `crypto`; the subscriber store |
| [`api/subscribe.js`](api/subscribe.js) | 25 | Turns alerts on or off for one phone, after checking the input |
| [`api/notify.js`](api/notify.js) | 25 | The daily job: one notification to each phone whose stretches have an alert |
| [`tests/`](tests/) | 195 | The risk rules and the alerts |
| [`analysis/`](analysis/) | 260 | The replay of 44 winters and the pre-registered checks |

### How to run it

You need Node 18 or later and Python 3 (only to serve the files). Nothing to install.

```
git clone https://github.com/tparsam/bard.git && cd bard
python3 -m http.server 8000       # the app, at http://localhost:8000
node tests/test.js                # the risk rules: prints "all tests passed"
node tests/alerts.js              # the alerts: prints "all alert tests passed"
node analysis/check.mjs current   # the checks, with today's rules, on the data in analysis/data/
node analysis/check.mjs frozen    # the same checks, with the rules as pre-registered
```

- The app on localhost uses the live forecast, the same as the deployed one. Phone alerts need the deployed server, so try those on https://bard-mu.vercel.app.
- `analysis/check.mjs` runs straight from the repository, with no network: the 44 winters of sea temperature and wind and the archived forecasts are committed in [`analysis/data/`](analysis/data/). `node analysis/fetch.mjs` downloads them again from NOAA and Open-Meteo (slow, 10 minutes or more).
- To deploy your own copy with alerts, the one-time setup is in the README under [Phone alerts: how they are sent](README.md#phone-alerts-how-they-are-sent).

## 4. What is new, and where to see it

| What is new | Where to see it |
|---|---|
| **A cold-stun rule made for the Gulf.** Atlantic research uses a fixed trigger, water below about 10 °C. Gulf water never gets that cold, so Bard scores sudden cooling, water that is cold for the Gulf, and wind blowing ashore | `RULES`, `onshore()` and `score()` in [`js/bard.js`](js/bard.js), lines 6 to 34; sources in [`analysis/RESULTS.md`](analysis/RESULTS.md#where-the-thresholds-come-from) |
| **A forecast turned into a day, a beach and an action.** Risk ranked by stretch, then by where more turtles live (from a sample of 51 tagged turtles) | `rank()` and `PLACES` in [`js/bard.js`](js/bard.js); "Where to look first" on the live app |
| **A warning that comes to you.** One notification on the morning of an alert day, up to two days ahead, in English or Arabic, with no account | `alertFor()` in [`api/_lib.js`](api/_lib.js); the "Alerts" section of the live app |
| **Web Push with no library.** The encryption and signing are written against Node's `crypto`, and the test decrypts a message the way a phone does | `encrypt()` and `vapid()` in [`api/_lib.js`](api/_lib.js); [`tests/alerts.js`](tests/alerts.js) from line 64 |
| **The score was checked against a plan written first.** The expected results were committed and tagged before any check ran | [`PREREGISTRATION.md`](PREREGISTRATION.md), git tag `prereg-2026-12-15`; [`analysis/check.mjs`](analysis/check.mjs) |
| **A replay of a real cold spell** inside the app | The January 2025 switch on the live app; the last test in [`tests/test.js`](tests/test.js) |

We found no other tool that forecasts cold-stun days for the Gulf. What already exists is compared in the README under [What already exists](README.md#what-already-exists-and-how-bard-is-different).

## 5. What is real

Nothing in the app is simulated or made up. Some of it is live, some is real data from the past, and some is not proven yet.

### Live

| Part | Status |
|---|---|
| Sea temperature and wind for the next 7 days | **Live.** Fetched from Open-Meteo every time the page opens |
| The risk levels, the chart colours, "where to look first" | **Live.** Computed in your browser from that forecast. The warning uses weather only, so it is for every turtle |
| The page, the Arabic version, the night chart, installing, offline use | **Live** |
| The alert server | **Live.** Checked on 19 December 2026: `/api/subscribe` answers with the server's public key, and `/api/notify` refuses any call without the secret. The daily job is set for 07:00 Gulf time in [`vercel.json`](vercel.json) |
| Call 800555 | **Real.** The Abu Dhabi Government line the Environment Agency asks the public to use |

### Real data, but from the past

| Part | Status |
|---|---|
| The January 2025 replay | **Real, historical.** Open-Meteo's sea temperature and archived wind for 11 to 25 January 2025, scored by today's rules |
| Tagged turtles near each stretch | **Real, historical, a sample.** Satellite tracks of 51 green turtles from 2016 to 2019 (Gulf Green Turtle Project). They only order the "where to look first" list; the warning covers every turtle. They show where turtles lived then, not where they are today. The counts are fixed numbers in `js/bard.js` |
| The 44 winters in `analysis/data/` | **Real, historical.** NOAA OISST satellite sea temperature and ERA5 wind, 1982 to 2026 |
| The numbers about turtles and rescues | **Reported** by the news articles and papers listed in [`EVIDENCE.md`](EVIDENCE.md). We did not check them ourselves |

### Tested with stand-ins

| Part | Status |
|---|---|
| The alert tests | [`tests/alerts.js`](tests/alerts.js) uses made-up forecasts and a test phone key, and replaces the network. It proves who is told what, and that a phone could decrypt the message |
| The demo video | The app scenes are recordings of the real page with the live forecast of 18 December 2026. The opening turtle is an illustration, labelled as one. The voice is a computer voice. The alerts scene shows choosing the stretches and the alert level. Details: [`video/README.md`](video/README.md) |

### Not proven yet

- **The thresholds are our judgement.** They were set by hand from one dated event, the cold spell of 18 to 22 January 2025, and from the published Gulf temperature range. Flagging that event shows the rules do what they were built to do. It is not independent proof.
- **Bard has not been compared with stranding records.** The public record gives one precisely dated stranding spike. The real test (check 8) needs a rescue centre's daily intake counts, and we do not have them. Bard does not claim to have saved a turtle.
- **Bard raises High alert more often than we planned.** The numbers from `node analysis/check.mjs current`, also in [`analysis/results-current.json`](analysis/results-current.json) and written up in [`analysis/RESULTS.md`](analysis/RESULTS.md):

  | Check | Expected, written first | What the replay of 44 winters gives |
  |---|---|---|
  | 1. Two sea-temperature sources agree | Within 1 °C, correlation 0.8 or more | Within 0.39 to 0.75 °C, correlation 0.97 to 0.99. **Met** |
  | 2. January 2025 is High | On both sources | High on 22 January on both. **Met**, on the event the rules were set on |
  | 3. How often High comes up | 10 % of winter days or fewer; no winter above 25 % | 14 % on average, 34 % in the winter of 1982/83; 6 High days outside November to March. **Above what we expected** |
  | 4. How unusual January 2025 was | In the top 5 % of winter days | 14 % of winter days score as high. **Not met** |
  | 5. Simpler rules | Cold only, calendar only and wind only should miss the event or alert on different days | Cold only and calendar only miss it. Wind only catches it, and shares 47 % of its alert days with Bard. **Mixed** |
  | 6. Moving each threshold a little | High days change by less than half; the event stays High in 5 of 6 moves | Two of six moves change High days by more than half; the event stays High in 4 of 6. **Not met** |
  | 7. The forecast a day ahead | Same level as what happened on 80 % of days or more | 95 % (93 % at two days, 92 % at three). **Met** |
  | 8. Against real strandings | Catches two thirds of spike days | **Not run.** Needs daily intake counts |

  In plain words: the data and the forecast are reliable, and Bard errs on the side of warning. Without stranding counts we cannot yet say how many of its High days were real.
- **Two people have tried it.** A beach visitor and a camper, both on the earlier wording of the levels. Their answers are in [`proof/user-tests/`](proof/user-tests/).
- **Bard is not an official service.** It is not run or endorsed by the Environment Agency Abu Dhabi or any rescue centre.
