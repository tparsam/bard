// Bard: daily cold-stun risk for turtles on the Al Dhafra coast.
// Rules of thumb, tuned on one dated event (the cold, windy spell of 18-22 Jan 2025 that
// stranded turtles on UAE beaches). Open-sea forecasts in the Gulf rarely go below ~19 C,
// so the score looks for fast cooling + water cold for the Gulf + strong onshore wind,
// not the 10 C threshold used in the US. Calibrate against EAD stranding records.
const RULES = {
  cooling: [[1.0, 2], [0.5, 1]], // C below the warmest of the previous 4 days
  cold: [[19, 2], [21, 1]], // sea surface temperature at or below, C
  wind: [[38, 2], [28, 1]], // daily max wind, km/h, blowing onshore
};

// Al Dhafra's coast faces north: wind from west-northwest round to north-northeast pushes water ashore
const onshore = (dir) => dir >= 270 || dir <= 30;
const pick = (rules, test) => (rules.find(([limit]) => test(limit)) || [0, 0])[1];

// High needs cold water: cooling and a summer Shamal alone reached 4 points on 30 C days in the
// 1982-2026 backtest, and no turtle is cold-stunned in warm water (analysis/RESULTS.md, change 1).
function level(points, cold = 1) {
  return points >= 4 && cold > 0 ? 'high' : points >= 2 ? 'watch' : 'low';
}

function score({ sst, prev = [], wind, dir }) {
  if (sst == null) return { points: 0, level: 'unknown', reasons: [] };
  const past = prev.filter((v) => v != null);
  const drop = past.length ? Math.max(...past) - sst : 0;
  const parts = {
    cooling: pick(RULES.cooling, (l) => drop >= l - 1e-9),
    cold: pick(RULES.cold, (l) => sst <= l),
    wind: wind != null && dir != null && onshore(dir) ? pick(RULES.wind, (l) => wind >= l) : 0,
  };
  const points = parts.cooling + parts.cold + parts.wind;
  return { points, level: level(points, parts.cold), reasons: Object.keys(parts).filter((k) => parts[k] > 0), drop };
}

// Score every day of an API series, each day against the 4 days before it
function series({ time, sst, wind, dir }) {
  return time.map((t, i) => ({
    date: t, sst: sst[i], wind: wind[i], dir: dir[i],
    ...score({ sst: sst[i], prev: sst.slice(Math.max(0, i - 4), i), wind: wind[i], dir: dir[i] }),
  }));
}

// Where to look first: highest risk today, then the most turtles nearby
const rank = (stretches) => [...stretches].sort((a, b) => b.today.points - a.today.points || b.turtles - a.turtles);

// Stretches of coast: forecast point at sea, and distinct tracked turtles within 30 km
const PLACES = [
  { id: 'bu_tinah', lat: 24.62, lon: 53.04, turtles: 36, en: 'Bu Tinah and Marawah', ar: 'بوطينة ومروح' },
  { id: 'mirfa', lat: 24.29, lon: 53.46, turtles: 17, en: 'Al Mirfa', ar: 'المرفأ' },
  { id: 'ruwais', lat: 24.29, lon: 52.63, turtles: 13, en: 'Ruwais and Jebel Dhanna', ar: 'الرويس وجبل الظنة' },
  { id: 'sir_bani_yas', lat: 24.38, lon: 52.54, turtles: 9, en: 'Sir Bani Yas', ar: 'صير بني ياس' },
  { id: 'dalma', lat: 24.54, lon: 52.29, turtles: 5, en: 'Dalma', ar: 'دلما' },
  { id: 'yasat', lat: 24.29, lon: 51.96, turtles: 2, en: 'Al Yasat islands', ar: 'جزر الياسات' },
  { id: 'sila', lat: 24.21, lon: 51.88, turtles: 2, en: 'Al Sila', ar: 'السلع' },
];
const FORECAST = { range: 'past_days=4&forecast_days=7', windApi: 'https://api.open-meteo.com/v1/forecast' };

// One Open-Meteo call per API for all stretches; arrays come back in the same order
async function load(params = FORECAST) {
  const lat = PLACES.map((p) => p.lat).join(','), lon = PLACES.map((p) => p.lon).join(',');
  const q = `latitude=${lat}&longitude=${lon}&timezone=Asia%2FDubai&${params.range}`;
  const [m, w] = await Promise.all([
    fetch(`https://marine-api.open-meteo.com/v1/marine?${q}&daily=sea_surface_temperature_min`).then((r) => r.json()),
    fetch(`${params.windApi}?${q}&daily=wind_speed_10m_max,wind_direction_10m_dominant`).then((r) => r.json()),
  ]);
  if (!Array.isArray(m) || !Array.isArray(w)) throw new Error((m && m.reason) || (w && w.reason) || 'bad response');
  return PLACES.map((p, i) => ({
    ...p,
    days: series({ time: m[i].daily.time, sst: m[i].daily.sea_surface_temperature_min, wind: w[i].daily.wind_speed_10m_max, dir: w[i].daily.wind_direction_10m_dominant }),
  }));
}

const Bard = { RULES, PLACES, FORECAST, score, series, level, rank, onshore, load };
if (typeof module !== 'undefined') module.exports = Bard;
