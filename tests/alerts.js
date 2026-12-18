// Run: node tests/alerts.js   (no dependencies, no network: fetch is replaced)
const assert = require('assert');
const crypto = require('crypto');
const { alertFor, welcome, clean, encrypt, vapid } = require('../api/_lib.js');
const Bard = require('../js/bard.js');

// A forecast where only the named stretches have alerts: { place: { date: [level, points, reasons] } }
const fc = (alerts) => Bard.PLACES.map((p) => ({
  ...p,
  days: ['2026-12-18', '2026-12-19', '2026-12-20', '2026-12-21'].map((date) => {
    const [level, points, reasons] = (alerts[p.id] || {})[date] || ['low', 0, []];
    return { date, level, points, reasons };
  }),
}));
const me = (o) => ({ places: ['dalma'], level: 'watch', lang: 'en', ...o });

// Nothing on my stretches -> no notification, even when another stretch is High
assert.strictEqual(alertFor(me(), fc({ mirfa: { '2026-12-18': ['high', 5, ['cold', 'wind']] } }), '2026-12-18'), null);

// Stay alert today on my stretch
let a = alertFor(me(), fc({ dalma: { '2026-12-18': ['watch', 2, ['cooling', 'wind']] } }), '2026-12-18');
assert.strictEqual(a.title, '! Stay alert: Dalma');
assert.ok(a.body.startsWith('Today. The sea is cooling fast, strong wind toward shore.'), a.body);
assert.ok(a.body.endsWith('Call 800555.'));
assert.strictEqual(a.tag, '2026-12-18:watch:true');

// "High alert only" ignores Stay alert days but hears about a High day
assert.strictEqual(alertFor(me({ level: 'high' }), fc({ dalma: { '2026-12-18': ['watch', 3, ['wind']] } }), '2026-12-18'), null);
assert.ok(alertFor(me({ level: 'high' }), fc({ dalma: { '2026-12-18': ['high', 4, ['cold', 'wind']] } }), '2026-12-18').title.startsWith('!! High alert'));

// Heads-up up to two days ahead, named by its day; three days ahead is too early
a = alertFor(me(), fc({ dalma: { '2026-12-20': ['high', 5, ['cold']] } }), '2026-12-18');
assert.ok(a.body.startsWith('Sunday 20 Dec.'), a.body);
assert.strictEqual(a.tag, '2026-12-20:high:false');
assert.strictEqual(alertFor(me(), fc({ dalma: { '2026-12-21': ['high', 5, ['cold']] } }), '2026-12-18'), null);

// Several of my stretches: the worst leads, the others are listed
a = alertFor(me({ places: ['dalma', 'mirfa', 'sila'] }), fc({ dalma: { '2026-12-18': ['watch', 2, ['wind']] }, mirfa: { '2026-12-18': ['high', 4, ['cold', 'wind']] } }), '2026-12-18');
assert.strictEqual(a.title, '!! High alert: Al Mirfa');
assert.ok(a.body.includes('Also: Dalma.'), a.body);

// Arabic subscribers get Arabic, right to left
a = alertFor(me({ lang: 'ar' }), fc({ dalma: { '2026-12-18': ['high', 4, ['cold']] } }), '2026-12-18');
assert.strictEqual(a.title, '!! تنبيه مرتفع: دلما');
assert.strictEqual(a.dir, 'rtl');
assert.ok(welcome(me({ places: ['dalma', 'sila'] })).body.includes('Dalma, Al Sila'));

// A phone's subscription, as a browser would produce it
const ua = crypto.createECDH('prime256v1'); ua.generateKeys();
const auth = crypto.randomBytes(16);
const sub = { endpoint: 'https://fcm.googleapis.com/fcm/send/abc', keys: { p256dh: ua.getPublicKey('base64url'), auth: auth.toString('base64url') } };

// Input from the page is checked: only real push services, only known places
assert.deepStrictEqual(clean({ sub, places: ['dalma', 'nowhere'], level: 'high', lang: 'ar' }), { sub, places: ['dalma'], level: 'high', lang: 'ar' });
assert.strictEqual(clean({ sub, places: ['dalma'], level: 'x', lang: 'x' }).level, 'watch');
assert.strictEqual(clean({ sub: { ...sub, endpoint: 'https://evil.example/x' }, places: ['dalma'] }), null, 'unknown host refused');
assert.strictEqual(clean({ sub: { ...sub, endpoint: 'https://fcm.googleapis.com.evil.example/x' }, places: ['dalma'] }), null, 'look-alike host refused');
assert.strictEqual(clean({ sub: { ...sub, endpoint: 'http://fcm.googleapis.com/x' }, places: ['dalma'] }), null, 'http refused');
assert.strictEqual(clean({ sub, places: [] }), null, 'no places refused');
assert.strictEqual(clean({ sub: { ...sub, keys: { p256dh: 'short', auth: 'short' } }, places: ['dalma'] }), null, 'bad keys refused');
assert.strictEqual(clean(null), null);
assert.ok(clean({ sub: { ...sub, endpoint: 'https://web.push.apple.com/abc' }, places: ['dalma'] }), 'iPhone endpoint accepted');

// The encrypted message opens with the phone's keys, following the receiving side of RFC 8291
const msg = encrypt(sub, 'مرحبا Bard');
const salt = msg.subarray(0, 16), as = msg.subarray(21, 21 + msg[20]), body = msg.subarray(21 + msg[20]);
const hk = (ikm, s, info, n) => Buffer.from(crypto.hkdfSync('sha256', ikm, s, info, n));
const ikm = hk(ua.computeSecret(as), auth, Buffer.concat([Buffer.from('WebPush: info\0'), ua.getPublicKey(), as]), 32);
const d = crypto.createDecipheriv('aes-128-gcm', hk(ikm, salt, 'Content-Encoding: aes128gcm\0', 16), hk(ikm, salt, 'Content-Encoding: nonce\0', 12));
d.setAuthTag(body.subarray(-16));
const plain = Buffer.concat([d.update(body.subarray(0, -16)), d.final()]);
assert.strictEqual(plain.subarray(0, -1).toString(), 'مرحبا Bard');
assert.strictEqual(plain.at(-1), 2, 'last-record padding byte');

// The sender's proof is a JWT signed by the server key, for that push service only
const server = crypto.createECDH('prime256v1'); server.generateKeys();
const env = { VAPID_PUBLIC_KEY: server.getPublicKey('base64url'), VAPID_PRIVATE_KEY: server.getPrivateKey('base64url') };
const [, jwt, k] = vapid(sub.endpoint, env).match(/^vapid t=(.+), k=(.+)$/);
const [h, c, sig] = jwt.split('.');
const pub = Buffer.from(k, 'base64url');
const pubKey = crypto.createPublicKey({ format: 'jwk', key: { kty: 'EC', crv: 'P-256', x: pub.subarray(1, 33).toString('base64url'), y: pub.subarray(33).toString('base64url') } });
assert.ok(crypto.verify('sha256', Buffer.from(`${h}.${c}`), { key: pubKey, dsaEncoding: 'ieee-p1363' }, Buffer.from(sig, 'base64url')), 'signature verifies');
assert.strictEqual(JSON.parse(Buffer.from(c, 'base64url')).aud, 'https://fcm.googleapis.com');

// The two endpoints, with the store, the forecast and the push service replaced
(async () => {
  Object.assign(process.env, env, { KV_REST_API_URL: 'https://store.test', KV_REST_API_TOKEN: 't', CRON_SECRET: 's3' });
  const db = new Map(), pushed = [];
  let pushStatus = 201;
  const day = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Dubai' });
  const realLoad = Bard.load;
  Bard.load = async () => Bard.PLACES.map((p) => ({ ...p, days: [{ date: day, level: p.id === 'dalma' ? 'high' : 'low', points: p.id === 'dalma' ? 4 : 0, reasons: p.id === 'dalma' ? ['cold', 'wind'] : [] }] }));
  global.fetch = async (url, o) => {
    if (url === 'https://store.test') {
      const [cmd, , id, val] = JSON.parse(o.body);
      const result = cmd === 'HSET' ? db.set(id, val) && 1 : cmd === 'HDEL' ? +db.delete(id) : cmd === 'HLEN' ? db.size : [...db.values()];
      return { json: async () => ({ result }) };
    }
    pushed.push({ url, auth: o.headers.Authorization }); return { status: pushStatus };
  };
  const call = async (fn, req) => { const out = {}; await fn({ headers: {}, ...req }, { status(c) { out.code = c; return this; }, json(b) { out.body = b; return this; } }); return out; };
  const subscribe = require('../api/subscribe.js'), notify = require('../api/notify.js');

  assert.strictEqual((await call(subscribe, { method: 'GET' })).body.key, env.VAPID_PUBLIC_KEY);
  assert.strictEqual((await call(subscribe, { method: 'POST', body: { sub, places: [] } })).code, 400);
  let r = await call(subscribe, { method: 'POST', body: { sub, places: ['dalma'], level: 'watch', lang: 'en' } });
  assert.deepStrictEqual(r.body, { ok: true, sent: true });
  assert.strictEqual(db.size, 1, 'subscriber stored');
  assert.strictEqual(pushed.length, 1, 'welcome notification sent');
  assert.ok(pushed[0].auth.startsWith('vapid t='));

  assert.strictEqual((await call(notify, { method: 'GET' })).code, 401, 'no secret, no send');
  const cron = { method: 'GET', headers: { authorization: 'Bearer s3' } };
  r = await call(notify, cron);
  assert.deepStrictEqual(r.body, { subscribers: 1, sent: 1, gone: 0, failed: 0 });
  r = await call(notify, cron);
  assert.strictEqual(r.body.sent, 0, 'the same alert is not sent twice');
  assert.strictEqual(pushed.length, 2);

  // A phone that has uninstalled Bard is forgotten
  db.set([...db.keys()][0], JSON.stringify({ ...JSON.parse([...db.values()][0]), last: null }));
  pushStatus = 410;
  r = await call(notify, cron);
  assert.strictEqual(r.body.gone, 1);
  assert.strictEqual(db.size, 0);

  // Turning alerts off removes the subscriber
  pushStatus = 201;
  await call(subscribe, { method: 'POST', body: { sub, places: ['dalma'] } });
  assert.strictEqual(db.size, 1);
  assert.strictEqual((await call(subscribe, { method: 'DELETE', body: { endpoint: sub.endpoint } })).code, 200);
  assert.strictEqual(db.size, 0);
  Bard.load = realLoad;
  console.log('all alert tests passed');
})().catch((e) => { console.error(e); process.exit(1); });
