# Bard · برد

**Cold-stun alerts for sea turtles on the Al Dhafra coast.** A free phone web page that shows which days this week are cold and windy enough to stun turtles, which stretch of coast to check first, and what to do if you find one.

**Try it:** https://bard-mu.vercel.app (works on any phone; Add to Home Screen to install it as an app)

Tatweer Hackathon Edition 2 · Track 1: Environment (Protecting Al Dhafra's water and nature)

## The problem

- Sea turtles are cold-blooded. When the sea cools suddenly and strong wind churns the water, they become too weak to swim or dive. They float, or the waves push them ashore, and they die unless someone finds them.
- In the UAE this happens every winter, December to February. EAD asks the public each winter to report stranded turtles on **800555**, and around 20 to 22 January 2025 "high winds and cold temperatures" washed turtles ashore on UAE beaches ([Khaleej Times, 22 Jan 2025](https://www.khaleejtimes.com/uae/dubai-large-number-of-turtles-stranded-on-beaches-rescue-group-calls-on-residents-to-help)).
- Abu Dhabi's rescue programme (EAD with The National Aquarium and Yas SeaWorld Research & Rescue) saved 287 turtles in the 2024/25 season and over 1,500 since 2016 ([Khaleej Times, May 2025](https://www.khaleejtimes.com/uae/abu-dhabi-sea-turtles-rescued-released)). In 2021, EAD put the number of affected turtles rescued on the emirate's beaches at about 300 a year ([The National, Feb 2021](https://www.thenationalnews.com/uae/environment/call-to-report-sightings-of-cold-stunned-turtles-on-abu-dhabi-beaches-1.1173250)).
- Most of Abu Dhabi's turtles live in Al Dhafra waters, between Abu Al Abyadh and Bu Tinah and around Al Yasat ([EAD](https://ead.gov.ae/en/Discover-Our-Biodiversity/Amphibians-and-Reptiles/Hawksbill-Turtle)). Al Dhafra's coast is long and lightly visited, so a stunned turtle there is less likely to be seen in time. *This last point is our reasoning, not a published finding: we have not found public stranding records for Al Dhafra specifically, and have asked EAD for them.*

**Today rescue depends on luck: someone happens to walk past.** Nothing tells rangers, volunteers or beach users in advance which days and which stretches of coast to check.

## Who it is for

- **Rangers and volunteer groups:** which days to patrol, and which stretch of coast to check first.
- **Beach visitors, campers and fishermen** on the Al Dhafra coast: a warning on risky days, and exactly what to do if they find a turtle.

## What Bard does

Bard is a website that installs as a phone app. Its front page is a hand-drawn sea chart of the Al Dhafra coast.

1. **The chart.** Seven stretches of coast (Bu Tinah and Marawah, Al Mirfa, Ruwais and Jebel Dhanna, Sir Bani Yas, Dalma, Al Yasat, Al Sila), each marked by today's risk: **Low**, **Watch** or **High**, from the live Open-Meteo sea temperature and wind forecast.
2. **Pick a day.** A ruler under the chart steps through the next 7 days; every mark on the coast recolours for that day.
3. **Tap a place.** A log card opens: that stretch's risk and why, sea temperature, wind speed and direction, how many tracked turtles live nearby, and its own 7-day row.
4. **Which stretch is nearest me?** Uses your phone's location (on screen only, never sent) to open the closest stretch.
5. **Found a turtle?** EAD's advice only: keep your distance (handling can worsen injuries), do not pull off barnacles, call 800555 and say where you are, follow their instructions. One tap to call, one tap to show your GPS position to read out.
6. **Replay a real cold spell.** Switch the chart to January 2025 and step through it day by day. Bard flags **22 January 2025 as High** at Bu Tinah, during the reported strandings.
7. **Install it.** Add to Home Screen gives Bard its own icon and full screen, and the last forecast stays readable without signal (service worker).

English and Arabic. Light and dark mode (the dark mode is a night chart). Keyboard and screen-reader friendly. No account, no server, nothing about the user is stored or sent anywhere.

## How the risk is worked out

Each day, for each stretch of coast, gets points (`bard.js`):

| Signal | 1 point | 2 points |
|---|---|---|
| Sea cooling: drop below the warmest of the 4 days before | 0.5 °C or more | 1.0 °C or more |
| Cold water for the Gulf (sea surface temperature) | 21 °C or less | 19 °C or less |
| Strong wind blowing ashore (from 270° round to 30°, as the coast faces north) | 28 km/h or more | 38 km/h or more |

**0 to 1 = Low, 2 to 3 = Watch, 4 or more = High.**

Why not the usual 10 °C threshold? That figure comes from the US ([NOAA](https://www.fisheries.noaa.gov/national/marine-life-distress/cold-stunning-and-sea-turtles-frequently-asked-questions)). Open-sea temperatures off Al Dhafra rarely go below about 19 °C, yet turtles are still stunned, so Bard looks for **fast cooling plus cold-for-the-Gulf water plus onshore wind**, the pattern seen in January 2025.

**Backtest over two winters** (Open-Meteo archive, Dec to Feb): "High" fires on 1 to 9 days per stretch per winter, and 22 January 2025 is High at Bu Tinah, Al Mirfa and Al Sila. "Watch" fires on roughly a quarter to two fifths of winter days.

## Honest limits

- **The rules are tuned on one dated event.** They need EAD's stranding records (dates and places) to calibrate. We have asked for them.
- **The forecast is for the open sea** (Open-Meteo, roughly 5 km grid). Shallow lagoons and beaches get colder than it shows.
- **Turtle locations are green turtles only, 2016 to 2019,** tagged mostly at Bu Tinah, so Bu Tinah is over-represented. Hawksbills, often the ones stunned, are not in this dataset.
- **No published stranding record for Al Dhafra specifically** has been found yet.
- **Not an EAD service.** Bard only sends people to 800555 and repeats EAD's published advice.

## What already exists, and how Bard differs

- **EAD's 800555 line and the rescue programme** respond after a turtle is found. Bard works before: it tells people when and where to look, and hands them to 800555.
- **Dubai Turtle Rehabilitation Project** treats turtles after rescue, in Dubai.
- **NOAA cold-stun alerts (US)** use fixed temperature thresholds for US waters. Bard uses a Gulf-specific pattern.
- **Dhafra Coast Guardian** (another Tatweer team) lets people report any harmed wildlife on WhatsApp. It does not forecast. Bard and a reporting tool could work together.
- We found no tool that forecasts cold-stun risk for UAE turtles.

## Evidence

| Evidence | Where | Status |
|---|---|---|
| Working core: interactive chart with live 7-day risk, day ruler, place cards, nearest stretch, found-a-turtle steps, January 2025 replay, installable app | `index.html`, `app.js`, `bard.js`, `sw.js` | Done |
| Tests of the scoring rules, including the 22 Jan 2025 replay | `node test.js` | Passing |
| Reproducible turtle counts per stretch | `node turtle-counts.js occurrence.txt` | Done |
| Feedback from at least 2 possible users | `proof/user-tests/` | In progress |
| Short recording of the core working | `proof/` | In progress |
| EAD stranding records for Al Dhafra | requested | Waiting |

## Run it or check it

```bash
node test.js                 # scoring rules
python3 -m http.server 8000  # then open http://localhost:8000
```

It needs an internet connection for the Open-Meteo forecast. No API key.

## Data and credits

- Sea surface temperature: [Open-Meteo Marine API](https://open-meteo.com/en/docs/marine-weather-api). Wind: Open-Meteo Forecast and Archive APIs. CC BY 4.0.
- Turtle positions: Gulf Green Turtle Project 2016-2019, N. Pilcher, Marine Research Foundation, via [OBIS-SEAMAP dataset 2069](https://seamap.env.duke.edu/dataset/2069), CC BY 4.0.
- Rescue advice and hotline: Environment Agency Abu Dhabi, as reported in the articles linked above.

## AI tools used

Claude (Anthropic), in Claude Code, helped research the problem, design and write the code and tests, and draft this README. The visual style is inspired by the watercolour sea charts of the browser game Dérive (derive-ocean.com); no assets from it are used. Every source was checked and every number was run against the real data.
