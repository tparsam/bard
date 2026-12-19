// Real screen capture of the Bard page, paced by the narration timeline. Writes app/f_NNNNN.jpg + app/frames.json
const { chromium } = require(process.env.PW);
const fs = require('fs'), path = require('path');
const B = __dirname, OUT = path.join(B, process.argv[2] || 'app');
const TL = JSON.parse(fs.readFileSync(B + '/voice/timeline.json')).lines;
const at = (id) => TL.find((l) => l.id === id);
const T0 = at('what').start - 0.4, END = at('high').end + 0.6;
fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
const CURSOR = () => {
  const c = document.createElement('div');
  c.innerHTML = '<svg width="30" height="36" viewBox="0 0 28 34"><path d="M2 2 L2 27 L8.5 21 L13 31 L17.5 29 L13 19.5 L22 19.5 Z" fill="white" stroke="#1b1b1b" stroke-width="2" stroke-linejoin="round"/></svg>';
  c.style.cssText = 'position:fixed;left:0;top:0;z-index:2147483647;pointer-events:none;transform:translate(-2px,-2px);filter:drop-shadow(0 2px 3px rgba(0,0,0,.45))';
  document.body.appendChild(c);
  const st = document.createElement('style');
  st.textContent = '.demo-rip{position:fixed;z-index:2147483646;pointer-events:none;width:46px;height:46px;margin:-23px 0 0 -23px;border-radius:50%;border:3px solid #c8452c;animation:demo-rip .6s ease-out forwards}@keyframes demo-rip{from{transform:scale(.3);opacity:1}to{transform:scale(1.5);opacity:0}}';
  document.head.appendChild(st);
  document.addEventListener('mousemove', (e) => { c.style.left = e.clientX + 'px'; c.style.top = e.clientY + 'px'; }, true);
  document.addEventListener('mousedown', (e) => { const r = document.createElement('div'); r.className = 'demo-rip'; r.style.left = e.clientX + 'px'; r.style.top = e.clientY + 'px'; document.body.appendChild(r); setTimeout(() => r.remove(), 700); }, true);
};
(async () => {
  const b = await chromium.launch({ executablePath: process.env.HOME + '/Library/Caches/ms-playwright/chromium_headless_shell-1228/chrome-headless-shell-mac-x64/chrome-headless-shell' });
  const ctx = await b.newContext({ viewport: { width: 1440, height: 810 }, deviceScaleFactor: 4 / 3, colorScheme: 'light', locale: 'en-GB', timezoneId: 'Asia/Dubai' });
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(String(e)));
  await pg.goto('http://127.0.0.1:8799/index.html', { waitUntil: 'networkidle' });
  await pg.waitForSelector('#ruler button'); await pg.waitForTimeout(2500);
  await pg.evaluate(CURSOR);
  let pos = [720, 620]; await pg.mouse.move(...pos);
  const cdp = await ctx.newCDPSession(pg);
  const frames = []; let n = 0, t0 = 0;
  cdp.on('Page.screencastFrame', (ev) => {
    const f = `f_${String(n++).padStart(5, '0')}.jpg`;
    fs.writeFileSync(path.join(OUT, f), Buffer.from(ev.data, 'base64'));
    frames.push([Date.now() / 1000 - t0, f]);
    cdp.send('Page.screencastFrameAck', { sessionId: ev.sessionId }).catch(() => {});
  });
  // the clip's clock starts at narration time T0
  t0 = Date.now() / 1000 - 0; const clock = () => Date.now() / 1000 - t0 + T0;
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 93, maxWidth: 1920, maxHeight: 1080, everyNthFrame: 1 });
  const until = async (t) => { const d = (t - clock()) * 1000; if (d > 0) await pg.waitForTimeout(d); };
  const move = async (x, y, dur = 0.7) => {
    const [x0, y0] = pos, s0 = Date.now();
    for (;;) { const u = Math.min(1, (Date.now() - s0) / (dur * 1000)), e = u * u * (3 - 2 * u); await pg.mouse.move(x0 + (x - x0) * e, y0 + (y - y0) * e); if (u >= 1) break; await pg.waitForTimeout(12); }
    pos = [x, y];
  };
  const centre = async (sel) => { const r = await pg.locator(sel).first().boundingBox(); return [r.x + r.width / 2, r.y + r.height / 2]; };
  const click = async (sel, dur = 0.6) => { const [x, y] = await centre(sel); await move(x, y, dur); await pg.mouse.down(); await pg.waitForTimeout(70); await pg.mouse.up(); };
  const scrollTo = (sel, off = 90) => pg.evaluate(([s, o]) => { const e = s ? document.querySelector(s) : null; window.scrollTo({ top: e ? e.getBoundingClientRect().top + scrollY - o : 0, behavior: 'smooth' }); }, [sel, off]);
  const marks = {};
  const mark = (k) => { marks[k] = +clock().toFixed(2); };

  // what: the chart, a slow look across the coast
  await until(at('what').start + 1.5); await move(980, 330, 2.2); await move(520, 420, 2.4);
  // marks: step the day ruler, end on the week's worst day
  await until(at('marks').start + 0.2);
  const lv = await pg.$$eval('#ruler button', (bs) => bs.map((x) => x.dataset.l));
  const rank = { high: 3, watch: 2, low: 1, unknown: 0 };
  let worst = 0; lv.forEach((l, i) => { if (i > 0 && rank[l] > rank[lv[worst]]) worst = i; }); if (worst === 0) worst = 3;
  for (let i = 1; i < lv.length; i++) { await click(`#ruler button[data-i="${i}"]`, 0.3); await pg.waitForTimeout(330); }
  await click(`#ruler button[data-i="${worst}"]`, 0.5); mark('worstDay');
  // tap: open the stretch with the highest level that day
  await until(at('tap').start + 0.3);
  const pl = await pg.$$eval('.mk[data-place]', (ms) => ms.map((x) => [x.dataset.place, x.dataset.l]));
  const top = pl.slice().sort((a, b) => rank[b[1]] - rank[a[1]])[0][0];
  await click(`.mk[data-place="${top}"] .ring`, 0.8); mark('card');
  await until(at('tap').start + 3.2); const cb = await pg.locator('#card').boundingBox(); if (cb) await move(cb.x + cb.width / 2, cb.y + cb.height * 0.6, 1.2);
  // rank: the list
  await until(at('rank').start - 0.5); await click('#card .close', 0.5);
  await scrollTo('#h-places', 110); await until(at('rank').start + 1.6); { const [x, y] = await centre('#places li'); await move(x - 60, y, 0.9); }
  // found: the rescue steps and the call button
  await until(at('found').start - 0.2); await scrollTo('#found', 110); await pg.waitForTimeout(1300);
  { const [x, y] = await centre('#found ol'); await move(x, y, 1.0); }
  await until(at('found').start + 4.6); { const [x, y] = await centre('#found a.call'); await move(x, y, 0.9); }
  // alerts: tick two stretches and choose High alert days only (not switched on: that needs a real phone's permission)
  await until(at('alerts').start - 0.6); await scrollTo('#alerts', 120); await pg.waitForTimeout(1200);
  await click('#alert-places label:nth-of-type(1)', 0.7); await pg.waitForTimeout(500); await click('#alert-places label:nth-of-type(2)', 0.5);
  await until(at('alerts').start + 4.3); await scrollTo('#alert-form fieldset:nth-of-type(2)', 330); await pg.waitForTimeout(900);
  await until(at('alerts').start + 5.6); await click('input[name="level"][value="high"]', 0.7);
  await until(at('alerts').start + 7.6); { const [x, y] = await centre('#alert-on'); await move(x, y, 0.8); }
  // arabic + night chart
  await until(at('arabic').start - 1.7); await scrollTo(null); await pg.waitForFunction(() => scrollY < 2, null, { timeout: 5000 }).catch(() => {}); await pg.waitForTimeout(250);
  await click('#lang', 0.5); mark('arabic');
  await until(at('arabic').start + 2.5); await click('#theme', 0.5); mark('night');
  await until(at('arabic').start + 4.9); if (await pg.evaluate(() => document.documentElement.lang === 'ar')) await click('#lang', 0.5);
  // replay January 2025
  await until(at('replay').start + 1.3); await click('#mode-past', 0.8); mark('past');
  await until(at('replay').start + 3.4); await click('#ruler button[data-i="0"]', 0.6);
  await until(at('high').start + 0.1);
  for (const i of [3, 4, 5, 6]) { await click(`#ruler button[data-i="${i}"]`, 0.42); await pg.waitForTimeout(330); }
  await until(at('high').start + 4.3); await click('#ruler button[data-i="7"]', 0.5); mark('jan22');
  await until(at('high').start + 6.0); await click('.mk[data-place="bu_tinah"] .ring', 0.9);
  await until(at('high').start + 9.0); { const r = await pg.locator('#card').boundingBox(); if (r) await move(r.x + r.width * 0.5, r.y + r.height + 60, 1.4); }
  await until(END);
  await cdp.send('Page.stopScreencast');
  fs.writeFileSync(path.join(OUT, 'frames.json'), JSON.stringify({ T0, END, frames, marks, worst, top, lv, errs }));
  console.log('frames', frames.length, 'secs', (END - T0).toFixed(1), 'marks', JSON.stringify(marks), 'worst', worst, lv.join(','), 'top', top, 'errs', errs.length);
  await b.close();
})();
