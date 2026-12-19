const { chromium } = require(process.env.PW); const fs = require('fs'), path = require('path'); const B = __dirname;
const TL = JSON.parse(fs.readFileSync(B + '/voice/timeline.json')); const L = TL.lines;
const span = (shot) => { const ls = L.filter((l) => l.shot === shot), i = L.indexOf(ls[ls.length - 1]); return [ls[0].start, i + 1 < L.length ? L[i + 1].start : TL.duration + 3.5]; };
(async () => {
  const b = await chromium.launch({ executablePath: process.env.HOME + '/Library/Caches/ms-playwright/chromium_headless_shell-1228/chrome-headless-shell-mac-x64/chrome-headless-shell' });
  for (const c of ['title', 'card_95', 'card_flaw', 'card_people', 'end']) {
    const [a, z] = span(c), OUT = path.join(B, 'cards', c); fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
    const ctx = await b.newContext({ viewport: { width: 1440, height: 810 } }); const pg = await ctx.newPage();
    await pg.goto('http://127.0.0.1:8799/_stage.html?card=' + c, { waitUntil: 'networkidle' }); await pg.evaluate(() => document.fonts.ready); await pg.waitForTimeout(300);
    const cdp = await ctx.newCDPSession(pg); const frames = []; let n = 0; let t0 = Date.now() / 1000;
    cdp.on('Page.screencastFrame', (ev) => { const f = `f_${String(n++).padStart(5, '0')}.jpg`; fs.writeFileSync(path.join(OUT, f), Buffer.from(ev.data, 'base64')); frames.push([Date.now() / 1000 - t0, f]); cdp.send('Page.screencastFrameAck', { sessionId: ev.sessionId }).catch(() => {}); });
    await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 93, maxWidth: 1920, maxHeight: 1080, everyNthFrame: 1 }); await pg.evaluate(() => window.start());
    await pg.waitForTimeout((z - a) * 1000);
    await cdp.send('Page.stopScreencast'); fs.writeFileSync(path.join(OUT, 'frames.json'), JSON.stringify({ T0: a, END: z, frames }));
    console.log(c, a, z, frames.length); await ctx.close();
  }
  await b.close();
})();
