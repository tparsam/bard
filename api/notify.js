// Runs every morning (vercel.json cron, 07:00 Gulf time): one notification to each subscriber whose stretches have an alert.
const Bard = require('../js/bard.js');
const { alertFor, send, store, today } = require('./_lib.js');

module.exports = async (req, res) => {
  // Vercel sends this header on cron runs when CRON_SECRET is set; without the secret nobody else can trigger a send
  if (!process.env.CRON_SECRET || req.headers.authorization !== `Bearer ${process.env.CRON_SECRET}`) return res.status(401).json({ error: 'unauthorized' });
  try {
    const [subs, forecast] = await Promise.all([store.all(), Bard.load()]), now = today();
    const out = { subscribers: subs.length, sent: 0, gone: 0, failed: 0 };
    // ponytail: one send at a time; batch with Promise.all once there are more than a few hundred subscribers
    for (const rec of subs) {
      const a = alertFor(rec, forecast, now);
      if (!a || a.tag === rec.last) continue;
      const status = await send(rec.sub, a).catch(() => 0);
      if (status === 404 || status === 410) { await store.del(rec.sub.endpoint); out.gone++; }
      else if (status === 201) { await store.put({ ...rec, last: a.tag }); out.sent++; }
      else out.failed++;
    }
    return res.status(200).json(out);
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: 'server error' });
  }
};
