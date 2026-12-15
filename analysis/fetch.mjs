// Download everything the checks need into analysis/data/. Run once: node analysis/fetch.mjs
// Sources: NOAA OISST v2.1 (ERDDAP), Open-Meteo Marine, Open-Meteo Archive (ERA5), Open-Meteo Previous Runs.
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { PLACES } from './places.mjs';

const DIR = new URL('./data/', import.meta.url);
fs.mkdirSync(DIR, { recursive: true });
const save = (name, obj) => fs.writeFileSync(new URL(name, DIR), JSON.stringify(obj));
const have = (name) => fs.existsSync(new URL(name, DIR));
const END = '2026-12-14';

// curl, not fetch: NOAA's server is often slower to connect than Node's 10 s limit
function get(url, as = 'json') {
  const out = execFileSync('curl', ['-sSfL', '--retry', '4', '--retry-delay', '5', '--connect-timeout', '60', '-m', '600', '-g', url], { maxBuffer: 1 << 28 }).toString();
  return as === 'json' ? JSON.parse(out) : out;
}

const OM = (p) => `latitude=${p.lat}&longitude=${p.lon}&timezone=Asia%2FDubai`;

// 1. OISST: nearest 0.25° cell to each point that has sea data
const ERD = 'https://coastwatch.pfeg.noaa.gov/erddap/griddap/ncdcOisst21Agg.csv';
const rows = (csv) => csv.trim().split('\n').slice(2).map((l) => l.split(','));
// One request for a box around all points: the server's cost is per day, not per cell
const [la0, la1] = [Math.min(...PLACES.map((p) => p.lat)) - 0.3, Math.max(...PLACES.map((p) => p.lat)) + 0.3].map((v) => v.toFixed(2));
const [lo0, lo1] = [Math.min(...PLACES.map((p) => p.lon)) - 0.3, Math.max(...PLACES.map((p) => p.lon)) + 0.3].map((v) => v.toFixed(2));
if (!PLACES.every((p) => have(`oisst_${p.id}.json`))) {
  const all = rows(get(`${ERD}?sst[(1981-09-01T12:00:00Z):1:(last)][(0.0)][(${la0}):(${la1})][(${lo0}):(${lo1})]`, 'text'));
  for (const p of PLACES) {
    // Nearest cell with sea data on a winter day
    const sea = all.filter((r) => r[0].startsWith('2025-01-15') && r[4] !== 'NaN')
      .map((r) => ({ lat: +r[2], lon: +r[3], d: Math.hypot(+r[2] - p.lat, (+r[3] - p.lon) * Math.cos(p.lat * Math.PI / 180)) }))
      .sort((a, b) => a.d - b.d);
    const c = sea[0];
    const data = all.filter((r) => +r[2] === c.lat && +r[3] === c.lon).map((r) => [r[0].slice(0, 10), r[4] === 'NaN' ? null : +r[4]]);
    save(`oisst_${p.id}.json`, { cell: { lat: c.lat, lon: c.lon, km: +(c.d * 111).toFixed(1) }, time: data.map((d) => d[0]), sst: data.map((d) => d[1]) });
    console.log('oisst', p.id, c, data.length);
  }
}

// 2. ERA5 wind, 1981 to now
for (const p of PLACES) {
  const f = `era5_${p.id}.json`;
  if (have(f)) continue;
  const d = get(`https://archive-api.open-meteo.com/v1/archive?${OM(p)}&start_date=1981-09-01&end_date=${END}&daily=wind_speed_10m_max,wind_direction_10m_dominant`);
  save(f, { time: d.daily.time, wind: d.daily.wind_speed_10m_max, dir: d.daily.wind_direction_10m_dominant });
  console.log('era5', p.id, d.daily.time.length);
}

// 3. Open-Meteo Marine SST (the app's feed): its archive starts in late 2022
for (const p of PLACES) {
  const f = `marine_${p.id}.json`;
  if (have(f)) continue;
  const d = get(`https://marine-api.open-meteo.com/v1/marine?${OM(p)}&start_date=2022-11-01&end_date=${END}&daily=sea_surface_temperature_min`);
  save(f, { time: d.daily.time, sst: d.daily.sea_surface_temperature_min });
  console.log('marine', p.id, d.daily.time.length);
}

// 4. Forecasts as issued: hourly wind as forecast 0 to 3 days ahead, plus marine SST 1 to 3 days ahead
const H = ['', '_previous_day1', '_previous_day2', '_previous_day3'];
for (const p of PLACES) {
  const f = `prev_${p.id}.json`;
  if (have(f)) continue;
  const vars = H.flatMap((h) => [`wind_speed_10m${h}`, `wind_direction_10m${h}`]).join(',');
  const w = get(`https://previous-runs-api.open-meteo.com/v1/forecast?${OM(p)}&start_date=2022-11-01&end_date=${END}&hourly=${vars}`);
  const sv = H.map((h) => `sea_surface_temperature${h}`).join(',');
  const s = get(`https://marine-api.open-meteo.com/v1/marine?${OM(p)}&start_date=2022-11-01&end_date=${END}&hourly=${sv}`);
  save(f, { wind: w.hourly, sst: s.hourly });
  console.log('prev', p.id, w.hourly.time.length);
}
console.log('done');
