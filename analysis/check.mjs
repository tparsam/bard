// Runs the checks in PREREGISTRATION.md on the data from fetch.mjs.
// Run: node analysis/check.mjs frozen    the rules as pre-registered (git tag prereg-2026-12-15)
//      node analysis/check.mjs current   the rules in js/bard.js now
// Prints a summary and writes analysis/results-<which>.json
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { PLACES } from './places.mjs';

const which = process.argv[2] === 'frozen' ? 'frozen' : 'current';
const frozenFile = new URL('./data/bard-frozen.cjs', import.meta.url);
if (which === 'frozen') fs.writeFileSync(frozenFile, execFileSync('git', ['show', 'prereg-2026-12-15:js/bard.js'], { cwd: new URL('..', import.meta.url) }));
const Bard = createRequire(import.meta.url)(which === 'frozen' ? frozenFile.pathname : '../js/bard.js');
const load = (f) => JSON.parse(fs.readFileSync(new URL(`./data/${f}`, import.meta.url)));
const byDate = (time, ...cols) => new Map(time.map((t, i) => [t, cols.map((c) => c[i])]));
const mean = (a) => a.reduce((s, v) => s + v, 0) / a.length;
const corr = (x, y) => {
  const mx = mean(x), my = mean(y);
  const sxy = x.reduce((s, v, i) => s + (v - mx) * (y[i] - my), 0);
  return sxy / Math.sqrt(x.reduce((s, v) => s + (v - mx) ** 2, 0) * y.reduce((s, v) => s + (v - my) ** 2, 0));
};
const r2 = (v) => Math.round(v * 100) / 100;
const month = (d) => +d.slice(5, 7);
const isWinter = (d) => [12, 1, 2].includes(month(d));
const winterOf = (d) => (month(d) === 12 ? +d.slice(0, 4) : +d.slice(0, 4) - 1); // Dec 2024 to Feb 2025 -> 2024
const RANK = { low: 0, watch: 1, high: 2 };
const out = {};

// ---------- Data, aligned per point ----------
const pts = PLACES.map((p) => {
  const o = load(`oisst_${p.id}.json`), e = load(`era5_${p.id}.json`), m = load(`marine_${p.id}.json`);
  return { ...p, cell: o.cell, oisst: byDate(o.time, o.sst), era5: byDate(e.time, e.wind, e.dir), marine: byDate(m.time, m.sst) };
});

// ---------- Check 1: do the two sea-temperature sources agree? ----------
out.check1 = pts.map((p) => {
  const days = [...p.marine.keys()].filter((d) => isWinter(d) && p.marine.get(d)[0] != null && p.oisst.get(d)?.[0] != null);
  const om = days.map((d) => p.marine.get(d)[0]), oi = days.map((d) => p.oisst.get(d)[0]);
  const dOm = om.slice(1).map((v, i) => v - om[i]), dOi = oi.slice(1).map((v, i) => v - oi[i]);
  p.bias = mean(om) - mean(oi); // added to OISST so it reads like the app's feed
  return { id: p.id, oisstCellKm: p.cell.km, days: days.length, bias: r2(p.bias), r: r2(corr(om, oi)), rDailyChange: r2(corr(dOm, dOi)), minOpenMeteo: Math.min(...om), minOisst: Math.min(...oi) };
});

// ---------- Scoring helpers ----------
// Score one point over a date list, with sea temperature from `sstOf` and wind from ERA5
function scorePoint(p, dates, sstOf) {
  const sst = dates.map(sstOf), wind = dates.map((d) => p.era5.get(d)?.[0] ?? null), dir = dates.map((d) => p.era5.get(d)?.[1] ?? null);
  return Bard.series({ time: dates, sst, wind, dir });
}
// Coast score for each date: the highest points among the seven points
function coast(series) {
  return series[0].map((_, i) => {
    const known = series.map((s) => s[i]).filter((d) => d.level !== 'unknown');
    if (!known.length) return { date: series[0][i].date, points: null, level: 'unknown' };
    const best = known.reduce((a, b) => (b.points > a.points ? b : a));
    return { date: best.date, points: best.points, level: best.level };
  });
}
const allDates = [...pts[0].oisst.keys()].filter((d) => d >= '1981-11-01');
const oisstCoast = () => coast(pts.map((p) => scorePoint(p, allDates, (d) => (p.oisst.get(d)?.[0] == null ? null : p.oisst.get(d)[0] + p.bias))));
const winters = (days) => days.filter((d) => isWinter(d.date) && winterOf(d.date) >= 1982 && winterOf(d.date) <= 2025 && d.level !== 'unknown');
const inTraining = (d) => d >= '2025-01-17' && d <= '2025-01-22';

// ---------- Check 2: the training event on both sources ----------
const omDates = [...pts[0].marine.keys()];
const omCoast = coast(pts.map((p) => scorePoint(p, omDates, (d) => p.marine.get(d)?.[0] ?? null)));
const hist = oisstCoast();
const show = (days) => days.filter((d) => inTraining(d.date)).map((d) => `${d.date.slice(5)} ${d.points} ${d.level}`);
out.check2 = { openMeteo: show(omCoast), oisst: show(hist) };

// ---------- Check 3: does it cry wolf? ----------
const W = winters(hist);
const perWinter = {};
W.forEach((d) => { const w = (perWinter[winterOf(d.date)] ||= { days: 0, high: 0, watch: 0 }); w.days++; w[d.level === 'high' ? 'high' : d.level === 'watch' ? 'watch' : 'x']++; });
const shares = Object.values(perWinter).map((w) => w.high / w.days);
out.check3 = {
  winters: shares.length,
  highShareMean: r2(mean(shares) * 100),
  highShareMax: r2(Math.max(...shares) * 100),
  worstWinter: +Object.keys(perWinter).find((k) => perWinter[k].high / perWinter[k].days === Math.max(...shares)),
  highDaysPerWinterMean: r2(mean(Object.values(perWinter).map((w) => w.high))),
  watchDaysPerWinterMean: r2(mean(Object.values(perWinter).map((w) => w.watch))),
  highOutsideNovMar: hist.filter((d) => d.level === 'high' && ![11, 12, 1, 2, 3].includes(month(d.date))).length,
  perWinter: Object.fromEntries(Object.entries(perWinter).map(([k, w]) => [k, w.high])),
};

// ---------- Check 4: how unusual was January 2025? ----------
const peak = Math.max(...hist.filter((d) => inTraining(d.date)).map((d) => d.points));
out.check4 = { trainingPeakPoints: peak, shareOfWinterDaysAtOrAbove: r2((W.filter((d) => d.points >= peak).length / W.length) * 100) };

// ---------- Check 5: simpler rules with the same number of alert days ----------
const N = W.filter((d) => d.level === 'high').length;
const bardSet = new Set(W.filter((d) => d.level === 'high').map((d) => d.date));
const coastSst = (d) => Math.min(...pts.map((p) => (p.oisst.get(d)?.[0] ?? Infinity) + p.bias));
const coastOnshoreWind = (d) => Math.max(...pts.map((p) => { const [w, dir] = p.era5.get(d) || []; return w != null && Bard.onshore(dir) ? w : 0; }));
const topN = (score) => new Set([...W].sort((a, b) => score(b.date) - score(a.date)).slice(0, N).map((d) => d.date));
// Calendar rule: the same days every winter, the coldest of the average winter
const doy = (d) => d.slice(5);
const clim = {};
W.forEach((d) => (clim[doy(d.date)] ||= []).push(coastSst(d.date)));
const perW = Math.round(N / shares.length);
const coldDays = new Set(Object.entries(clim).sort((a, b) => mean(a[1]) - mean(b[1])).slice(0, perW).map(([k]) => k));
const rules = {
  coldOnly: topN((d) => -coastSst(d)),
  calendar: new Set(W.filter((d) => coldDays.has(doy(d.date))).map((d) => d.date)),
  windOnly: topN(coastOnshoreWind),
};
const catches = (set) => [...set].some(inTraining);
out.check5 = {
  alertDays: N,
  bard: { days: N, catchesTraining: catches(bardSet) },
  ...Object.fromEntries(Object.entries(rules).map(([k, s]) => [k, { days: s.size, catchesTraining: catches(s), overlapWithBard: r2(([...s].filter((d) => bardSet.has(d)).length / N) * 100) }])),
  calendarDays: [...coldDays].sort(),
};

// ---------- Check 6: robustness ----------
const base = JSON.parse(JSON.stringify(Bard.RULES));
const moves = { 'cold -0.5': ['cold', -0.5], 'cold +0.5': ['cold', 0.5], 'cooling -0.5': ['cooling', -0.5], 'cooling +0.5': ['cooling', 0.5], 'wind -5': ['wind', -5], 'wind +5': ['wind', 5] };
const baseHigh = out.check3.highDaysPerWinterMean;
out.check6 = Object.fromEntries(Object.entries(moves).map(([name, [k, dv]]) => {
  Bard.RULES[k] = base[k].map(([lim, pts2]) => [lim + dv, pts2]);
  const h = oisstCoast(), w = winters(h);
  const high = w.filter((d) => d.level === 'high').length / shares.length;
  Bard.RULES[k] = base[k];
  return [name, { highDaysPerWinter: r2(high), change: r2(((high - baseHigh) / baseHigh) * 100), trainingStaysHigh: h.some((d) => inTraining(d.date) && d.level === 'high') }];
}));

// ---------- Check 7: the forecast as people would have seen it ----------
// Daily values from hourly forecasts made L days earlier (L = 0 is the run of that day).
// The archive keeps past wind forecasts (from Jan 2024) but not past sea-temperature forecasts,
// so every lead uses the sea temperature of the day itself: this checks the wind forecast only.
function daily(hourly, key, how) {
  const m = new Map();
  hourly.time.forEach((t, i) => { const v = hourly[key]?.[i]; if (v != null) (m.get(t.slice(0, 10)) || m.set(t.slice(0, 10), []).get(t.slice(0, 10))).push(i); });
  return new Map([...m].map(([d, idx]) => [d, how(idx)]));
}
const leadKey = (L) => (L ? `_previous_day${L}` : '');
const fc = PLACES.map((p) => {
  const { wind: w, sst: s } = load(`prev_${p.id}.json`);
  return [0, 1, 2, 3].map((L) => {
    const sp = w[`wind_speed_10m${leadKey(L)}`], dr = w[`wind_direction_10m${leadKey(L)}`];
    const wind = daily(w, `wind_speed_10m${leadKey(L)}`, (idx) => Math.max(...idx.map((i) => sp[i])));
    // Dominant direction: speed-weighted vector mean, as Open-Meteo does for daily values
    const dir = daily(w, `wind_direction_10m${leadKey(L)}`, (idx) => {
      const x = idx.reduce((a, i) => a + sp[i] * Math.sin((dr[i] * Math.PI) / 180), 0), y = idx.reduce((a, i) => a + sp[i] * Math.cos((dr[i] * Math.PI) / 180), 0);
      return ((Math.atan2(x, y) * 180) / Math.PI + 360) % 360;
    });
    const sst = daily(s, 'sea_surface_temperature', (idx) => Math.min(...idx.map((i) => s.sea_surface_temperature[i])));
    return { wind, dir, sst };
  });
});
const fDates = [...fc[0][1].wind.keys()].filter(isWinter);
const fcCoast = (L) => fDates.map((d, i) => {
  const per = fc.map((leads) => {
    const now = leads[L], obs = leads[0];
    const prev = fDates.slice(Math.max(0, i - 4), i).map((x) => obs.sst.get(x) ?? null); // the days before are already known
    return Bard.score({ sst: now.sst.get(d) ?? null, prev, wind: now.wind.get(d) ?? null, dir: now.dir.get(d) ?? null });
  }).filter((s) => s.level !== 'unknown');
  return per.length ? per.reduce((a, b) => (b.points > a.points ? b : a)).level : 'unknown';
});
const truth = fcCoast(0);
out.check7 = Object.fromEntries([1, 2, 3].map((L) => {
  const f = fcCoast(L), ok = truth.map((t, i) => t !== 'unknown' && f[i] !== 'unknown');
  const n = ok.filter(Boolean).length, agree = truth.filter((t, i) => ok[i] && t === f[i]).length;
  const highTrue = truth.filter((t, i) => ok[i] && t === 'high').length, highCaught = truth.filter((t, i) => ok[i] && t === 'high' && f[i] === 'high').length;
  const highFc = f.filter((t, i) => ok[i] && t === 'high').length;
  const within1 = truth.filter((t, i) => ok[i] && Math.abs(RANK[t] - RANK[f[i]]) <= 1).length;
  return [`${L} day${L > 1 ? 's' : ''} ahead`, { days: n, agree: r2((agree / n) * 100), withinOneLevel: r2((within1 / n) * 100), highDays: highTrue, highForecastAsHigh: highCaught, highForecastTotal: highFc }];
}));

// ---------- Check 8: real strandings (runs only when analysis/intake.csv exists: date,turtles) ----------
const intakeFile = new URL('./intake.csv', import.meta.url);
out.check8 = fs.existsSync(intakeFile) ? (() => {
  const rows = fs.readFileSync(intakeFile, 'utf8').trim().split('\n').slice(1).map((l) => l.split(',')).map(([d, n]) => ({ d, n: +n }));
  const byW = {};
  rows.forEach((r) => (byW[winterOf(r.d)] ||= []).push(r.n));
  const p90 = Object.fromEntries(Object.entries(byW).map(([w, a]) => [w, [...a].sort((x, y) => x - y)[Math.floor(a.length * 0.9)]]));
  const spikes = rows.filter((r) => r.n > p90[winterOf(r.d)]).map((r) => r.d);
  const high = new Set(hist.filter((d) => d.level === 'high').map((d) => d.date));
  const caught = (set) => spikes.filter((s) => [0, 1, 2, 3, 4, 5].some((k) => set.has(new Date(Date.parse(s) - k * 864e5).toISOString().slice(0, 10)))).length;
  return { spikes: spikes.length, bard: caught(high), ...Object.fromEntries(Object.entries(rules).map(([k, s]) => [k, caught(s)])) };
})() : 'waiting for daily intake counts from a rescue centre';

fs.writeFileSync(new URL(`./results-${which}.json`, import.meta.url), JSON.stringify(out, null, 1));
console.log(JSON.stringify(out, (k, v) => (k === 'perWinter' ? undefined : v), 1));
