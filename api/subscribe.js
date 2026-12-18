// GET: the public key the browser needs to subscribe. POST: turn alerts on (or change them). DELETE: turn them off.
const { clean, welcome, send, store } = require('./_lib.js');
const MAX = 5000; // ponytail: flat cap against someone filling the store; add per-IP rate limiting if Bard gets real traffic

module.exports = async (req, res) => {
  try {
    if (req.method === 'GET') return res.status(200).json({ key: process.env.VAPID_PUBLIC_KEY || null });
    if (req.method === 'DELETE') {
      const endpoint = req.body && req.body.endpoint;
      if (typeof endpoint !== 'string' || endpoint.length > 1000) return res.status(400).json({ error: 'bad request' });
      await store.del(endpoint);
      return res.status(200).json({ ok: true });
    }
    if (req.method !== 'POST') return res.status(405).json({ error: 'method not allowed' });
    const rec = clean(req.body);
    if (!rec) return res.status(400).json({ error: 'bad request' });
    if ((await store.count()) >= MAX) return res.status(503).json({ error: 'full' });
    await store.put(rec);
    const status = await send(rec.sub, welcome(rec)); // proves on the spot that this phone receives Bard's notifications
    return res.status(200).json({ ok: true, sent: status === 201 });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: 'server error' });
  }
};
