// Renders the illustrated opening frame by frame (deterministic, so it plays perfectly smoothly): frames/intro/f_NNNN.jpg
const { chromium } = require(process.env.PW); const fs = require('fs'), path = require('path'); const B = __dirname;
const TL = JSON.parse(fs.readFileSync(B + '/voice/timeline.json')).lines, at = (id) => TL.find((l) => l.id === id).start;
const S = { swim: at('blood'), cool: at('jan'), float: at('weak'), beach: at('luck'), gap: at('gap'), end: at('name') };
const days = JSON.parse(fs.readFileSync(B + '/data/jan2025.json')).bu_tinah.filter((d) => d.date >= '2025-01-15' && d.date <= '2025-01-22');
const FPS = 30, N = Math.ceil((S.end + 0.6) * FPS), only = process.argv[2] ? process.argv[2].split(',').map(Number) : null;
const OUT = path.join(B, only ? 'test_intro' : 'frames/intro'); fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const b = await chromium.launch({ executablePath: process.env.HOME + '/Library/Caches/ms-playwright/chromium_headless_shell-1228/chrome-headless-shell-mac-x64/chrome-headless-shell' });
  const pg = await (await b.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 })).newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(String(e)));
  await pg.goto('http://127.0.0.1:8799/_intro.html', { waitUntil: 'networkidle' }); await pg.evaluate(() => document.fonts.ready);
  await pg.evaluate(([s, d]) => window.setStory(s, d), [S, days]);
  const list = only ? only.map((t) => Math.round(t * FPS) + 1) : Array.from({ length: N }, (_, i) => i + 1);
  for (const f of list) { await pg.evaluate((t) => window.frameAt(t), (f - 1) / FPS); await pg.screenshot({ path: path.join(OUT, `f_${String(f).padStart(4, '0')}.jpg`), type: 'jpeg', quality: 93 }); }
  console.log('frames', list.length, 'of', N, 'errors', errs.slice(0, 3)); await b.close();
})();
