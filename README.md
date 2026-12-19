# Bard · برد

A sea chart of the Al Dhafra coast that warns which days this week are cold and windy enough to stun sea turtles, shows where to look first, sends a notification to your phone on alert days, and puts the rescue number one tap away.

**Try it here: https://bard-mu.vercel.app** (on a phone, choose Add to Home Screen to install it as an app)

**Watch the demo: [video](https://vimeo.com/1256654771?share=copy&fl=sv&fe=ci)** (2 minutes 26 seconds, with captions; [how it was made](video/README.md))

**Pitch deck: [deck/Bard-pitch-deck.pdf](deck/Bard-pitch-deck.pdf)** (8 slides)

Tatweer Hackathon Edition 2, Track 1 (Environment), Al Dhafra, UAE

![The opening screen: a hand-drawn chart of the Al Dhafra coast, each stretch of coast marked by today's cold-stun risk, with a day ruler underneath](docs/screenshots/opening.jpg)

## For the judges: where to find each criterion

| Criterion | Where to look |
|---|---|
| Working MVP | [The live app](https://bard-mu.vercel.app) · [demo video](https://vimeo.com/1256654771) · [what you can try](#what-you-can-try-right-now) · tests: `node tests/test.js`, `node tests/alerts.js` |
| Problem and fit | [Why we built this](#why-we-built-this) · [who it is for](#who-it-is-for) |
| Evidence from real users | [Who has tried it](#who-has-tried-it) · [the testers' own answers](proof/user-tests/) |
| Novelty | [What already exists, and how Bard is different](#what-already-exists-and-how-bard-is-different) |
| Feasibility and impact | [Who runs it, and what it costs](#who-runs-it-and-what-it-costs) · [how far the score is proven](#how-far-the-score-is-proven) |

**All the proof in one file: [`JUDGES.md`](JUDGES.md)** (see it working, the data-flow diagram, how to run it, what is new, and what is live or historical).

Pitch deck: [8 slides](deck/Bard-pitch-deck.pdf). Every number in this README is sourced in [`EVIDENCE.md`](EVIDENCE.md).

## Changes since Milestone 3

Milestone 3 was on 15 December 2026. Since then:

- **Phone alerts.** Tick the stretches you care about and get one notification on the morning of an alert day (`api/`, `tests/alerts.js`).
- **A simpler page.** One column to scroll, one idea per section, and a cleaner chart.
- **The score was tested.** The checks were written down first ([`PREREGISTRATION.md`](PREREGISTRATION.md)), then run over 44 winters ([`analysis/RESULTS.md`](analysis/RESULTS.md)).
- **One rule changed because of that test.** High alert now needs cold water, after the replay found High alerts in warm summer water.
- **A demo video and a pitch deck** ([`proof/demo.mp4`](proof/demo.mp4), [`deck/`](deck/)), and this guide for judges.

## Why we built this

Abu Dhabi's waters hold around 5,500 sea turtles, about 1,500 of them critically endangered hawksbills ([The National, Feb 2021](https://www.thenationalnews.com/uae/environment/call-to-report-sightings-of-cold-stunned-turtles-on-abu-dhabi-beaches-1.1173250)). Most of them live off Al Dhafra, between Abu Al Abyadh and Bu Tinah and around Al Yasat ([Environment Agency Abu Dhabi](https://ead.gov.ae/en/Discover-Our-Biodiversity/Amphibians-and-Reptiles/Hawksbill-Turtle)).

Every winter some of them are cold-stunned. Turtles are cold-blooded: when the sea cools suddenly and strong wind churns the water, they become too weak to swim or dive. They float, or the waves push them ashore, and they die unless someone finds them in time. Around 20 to 22 January 2025, "high winds and cold temperatures" washed turtles ashore on UAE beaches ([Khaleej Times, 22 Jan 2025](https://www.khaleejtimes.com/uae/dubai-large-number-of-turtles-stranded-on-beaches-rescue-group-calls-on-residents-to-help)).

Abu Dhabi has a strong rescue programme. The agency, The National Aquarium and Yas SeaWorld Research & Rescue saved 287 turtles in the 2024/25 season and more than 1,500 since 2016 ([Khaleej Times, May 2025](https://www.khaleejtimes.com/uae/abu-dhabi-sea-turtles-rescued-released)). Each winter the agency asks the public to report stranded turtles on **800555**.

But a rescue only starts when someone happens to walk past. Nothing tells rangers, volunteers or beach users in advance **which days** are dangerous and **which stretch of coast** to check first. Al Dhafra's coast is long and quiet, so that matters most there. Bard fills that gap.

## What already exists, and how Bard is different

| What exists | What it does | What it leaves open |
|---|---|---|
| The 800555 line and Abu Dhabi's rescue programme (Environment Agency, The National Aquarium, Yas SeaWorld) | Rescues and treats turtles that people report | Nobody knows in advance which days or beaches to check |
| Marine weather forecasts | Give sea temperature and wind for the Gulf | They are not read for turtles, and do not name a beach or an action |
| Cold-stun research from the Atlantic | Uses a fixed trigger: water below about 10 °C (Griffin et al. 2019) | Gulf water never gets that cold, so the rule cannot be copied here |

**New in Bard:** a cold-stun forecast made for the Gulf (sudden cooling and onshore wind, not a fixed temperature), turned into a day, a beach, a phone alert and a number to call. We found no other tool that does this for the Gulf.

## Who it is for

Bard is for every sea turtle on this coast. The warning comes from the sea and the wind, not from tracking any animal.

- **Rangers and volunteer groups**, who can only patrol so much coast: which days to go out, and where to start.
- **Campers, fishermen and beach visitors** on the Al Dhafra coast: a warning on risky days, and exactly what to do if they find a turtle.

## How it works

1. Bard reads the live sea temperature forecast (Open-Meteo marine) and wind forecast for seven stretches of the Al Dhafra coast: Bu Tinah and Marawah, Al Mirfa, Ruwais and Jebel Dhanna, Sir Bani Yas, Dalma, Al Yasat and Al Sila.
2. Every day, for every stretch, it scores three warning signs:

   | Sign | 1 point | 2 points |
   |---|---|---|
   | The sea cooling, below the warmest of the 4 days before | 0.5 °C or more | 1.0 °C or more |
   | Cold water for the Gulf | 21 °C or less | 19 °C or less |
   | Strong wind blowing ashore (from the west round to the north-north-east) | 28 km/h or more | 38 km/h or more |

   **0 to 1 points is ✓ Low alert, 2 to 3 is ! Stay alert, 4 or more is !! High alert, but only when the water is cold** (a cold-stun needs cold water, so a summer Shamal can never raise a High). The marks ✓, ! and !! sit inside every circle on the chart and on the day ruler, so the risk can be read without reading a word.
3. The chart colours each stretch by its risk. **The risk comes only from the weather, so the warning is for every turtle on this coast**, whatever its species and whether or not anyone has ever tagged it.
4. The "where to look first" list ranks the stretches by risk, then by where more turtles live. For that second step only, Bard uses a sample: 51 green turtles that researchers fitted with satellite tags between 2016 and 2019 (the Gulf Green Turtle Project, 7,783 positions). Bard counts how many of them lived within 30 km of each stretch. The 51 are a guide to where turtles gather. They are not the turtles Bard watches, and they play no part in the warning.
5. Anyone who ticks the stretches they care about gets one notification on the morning of an alert day, with a heads-up up to two days ahead. A job runs every day at 07:00 Gulf time with the same forecast and the same rules as the page.
6. Anyone who finds a turtle gets the agency's advice and a button that calls 800555.

<p>
<img src="docs/screenshots/phone-chart.jpg" width="32%" alt="Phone: the chart, the title and the day ruler">
<img src="docs/screenshots/phone-found.jpg" width="32%" alt="Phone: the four steps if you find a turtle, and the red Call 800555 bar">
<img src="docs/screenshots/phone-arabic.jpg" width="32%" alt="Phone: the same page in Arabic">
</p>

## What you can try right now

You do not need to be on the coast for any of this.

- **Pick a day.** The ruler under the chart steps through the next 7 days, and every stretch of coast recolours for that day.
- **Tap a place on the chart.** A note opens with that stretch's risk and the reasons, the sea temperature, the wind and where it comes from, how many of the 51 tagged turtles lived nearby, and its own row for the week.
- **A warning on your phone.** Tick the stretches you care about (or "Tick the ones near me"), choose Stay alert and High alert days or High alert days only, and turn on alerts. On the morning of an alert day Bard sends one notification naming the stretch, the reasons and the 800555 number, with a heads-up up to two days ahead. On iPhone, add Bard to the Home Screen first. Bard keeps only the stretches, the language and the phone's notification address.
- **Nearest to me.** Uses your phone's location to open the closest stretch. The location stays on your screen and is never sent anywhere.
- **Found a turtle?** The red bar at the bottom of every screen calls 800555 in one tap. The steps are the agency's own: keep your distance, do not pull off barnacles, say exactly where you are, and follow their instructions.
- **Replay a real cold spell.** Switch the chart to January 2025 and step through it day by day.
- **Read it in Arabic**, use it in dark mode (a night chart), or install it on your phone, where the last forecast stays readable without signal.

![A stretch of coast opened on the chart: Bu Tinah and Marawah, High on Sunday, with the sea temperature, the wind, the tracked turtles nearby and the week ahead](docs/screenshots/place-card.jpg)


### Phone alerts: how they are sent

The page is static; three small files under `api/` do the sending on Vercel, with no dependencies (Web Push encryption and VAPID are written against Node's own `crypto`, and checked in `node tests/alerts.js`).

- `api/subscribe.js` stores a phone's choice and sends a confirmation notification straight away.
- `api/notify.js` runs once a day at 07:00 Gulf time (`vercel.json` cron). It loads the same forecast and the same rules as the page (`js/bard.js`) and sends one notification to each phone whose stretches have an alert. It never sends the same alert twice and forgets phones that have unsubscribed.
- Setup, once, in the Vercel project: run `node scripts/vapid.js` and add `VAPID_PUBLIC_KEY` and `VAPID_PRIVATE_KEY`; add `CRON_SECRET` (any long random string); add an Upstash Redis store from the Storage tab (it provides `KV_REST_API_URL` and `KV_REST_API_TOKEN`). Then redeploy.


## Who has tried it

Two possible users have tried it: a beach visitor and resident, and a camper on the Al Dhafra coast. Both rated it clear (4 and 4.5 out of 5), both picked the week's highest-risk day as the one to watch, both went straight to the Call 800555 button when asked what they would do if they found a turtle, and both said they would share it, with family and friends and with other campers. Neither asked for a change. Their answers are in [`proof/user-tests/`](proof/user-tests/), roles only and published with their consent. 

## Who runs it, and what it costs

- **Who runs it:** nobody has to, day to day. The page reads the forecast when it is opened, and one scheduled job sends the alerts every morning at 07:00 Gulf time.
- **What it costs:** the sea-temperature and wind data are free and open (Open-Meteo, CC BY 4.0). The page is static files, and the alert job is three small files with no dependencies.
- **Upkeep:** no accounts for users, nothing to install, no keys for the page. If a threshold needs changing, it is one line in [`js/bard.js`](js/bard.js), covered by tests.
- **Handing it over:** a rescue group or an agency can run its own copy from this repository. The one-time setup is in [Phone alerts: how they are sent](#phone-alerts-how-they-are-sent).
- **Who benefits:** rangers and volunteer groups who patrol the coast, campers and fishermen who use it, the rescue centres, and the turtles.
- **Other coasts:** the seven stretches are a short list of coordinates in [`js/bard.js`](js/bard.js). Adding a stretch of the Gulf coast means adding a point.

## How far the score is proven

We tested the score the way a scientist would, and wrote down what it had to show **before** running anything: [`PREREGISTRATION.md`](PREREGISTRATION.md). The plan as first written is frozen at the git tag `prereg-2026-12-15`. The results so far are in [`analysis/RESULTS.md`](analysis/RESULTS.md). Every number in this README is labelled and sourced in [`EVIDENCE.md`](EVIDENCE.md).

We replayed 44 winters (1982 to 2026) of NOAA satellite sea temperature and ERA5 wind for all seven stretches, and checked the forecasts as they were issued.

- **The data it runs on is reliable.** The app's sea-temperature feed agrees with NOAA's satellite record (correlation 0.97 to 0.99, within 0.4 to 0.75 °C). The level forecast a day ahead matches what then happened on **95 %** of winter days (92 % three days ahead).
- **It flags the January 2025 cold spell.** On 22 January 2025, during the reported strandings, Bard puts Bu Tinah and Marawah on **!! High alert** (the sea had cooled to 19.6 °C, with a 38 km/h north wind), after four days of **! Stay alert**. This is the event the rules were tuned on, so it shows the rules do what they were built to do. It is not proof on its own.
- **The test found a flaw, and we fixed it.** The original rules could raise High on a 30 °C summer day, when cooling and a summer Shamal coincided. Cold-stunning needs cold water, so High now needs the cold-water sign. That change came after the pre-registration, and it is reported as one.

![The January 2025 replay at night: Bu Tinah and Marawah marked High on 22 January 2025, with the cold spell in the day ruler](docs/screenshots/january-2025.jpg)

## Run it yourself

Plain files. No build step and no keys. Location and installing only work over HTTPS or on localhost.

```
python3 -m http.server 8000     # then open http://localhost:8000
node tests/test.js              # the risk rules, including the January 2025 replay
node tests/alerts.js            # phone alerts: who is told what, the encryption, the two endpoints
node scripts/turtle-counts.js occurrence.txt   # rebuild the tracked-turtle counts
node analysis/check.mjs current # run the pre-registered checks on the data in analysis/data/ (frozen: the rules as registered)
node analysis/fetch.mjs         # optional: download that data again (10 minutes or more)
```

Where things are:

```
index.html            the page: the chart and its controls
sw.js                 keeps the app and the last forecast available offline
manifest.webmanifest  lets it install as an app
js/bard.js            the risk rules, the seven stretches and the forecast loader (shared by the page and the alerts)
js/app.js             scores every stretch and fills the page in both languages
icons/                app icons
api/                  phone alerts: subscribe.js stores a choice, notify.js sends the daily alerts
vercel.json           runs api/notify.js every day at 07:00 Gulf time
tests/test.js         tests for the risk rules
tests/alerts.js       tests for the phone alerts
scripts/              turtle-counts.js rebuilds the tracked-turtle counts; vapid.js makes the alert keys
docs/                 DESIGN.md (the look) and the screenshots in this README
proof/user-tests/     tester feedback (roles only) and the round 2 protocol
proof/demo.mp4        the demo video, with its captions in demo.srt
deck/                 the pitch deck: Bard-pitch-deck.pdf (8 slides) and its source, index.html
video/                the scripts that made the demo video, and what in it is real
analysis/             the checks of the score: data download, checks, events, RESULTS.md
JUDGES.md             all the proof for the judges in one file
PREREGISTRATION.md    what the checks had to show, written before running them
EVIDENCE.md           every number, labelled and sourced
```

## Credits

Built by [tparsam](https://github.com/tparsam) during the hackathon.

- Sea temperature and wind: [Open-Meteo](https://open-meteo.com) Marine, Forecast and Archive APIs (CC BY 4.0).
- Turtle tracks: Gulf Green Turtle Project 2016 to 2019, N. Pilcher, Marine Research Foundation, via [OBIS-SEAMAP dataset 2069](https://seamap.env.duke.edu/dataset/2069) (CC BY 4.0).
- Rescue advice and the 800555 line: Environment Agency Abu Dhabi, as reported in the articles linked above.
- The look is inspired by the hand-painted sea charts of the browser game Dérive (derive-ocean.com). No assets from it are used.
- AI tools: Claude (Anthropic), in Claude Code, helped research the problem, write the code and tests, and draft this README.
