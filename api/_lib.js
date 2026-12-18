// Alert server, shared parts: who gets told what, Web Push (RFC 8291 + VAPID, RFC 8292), and the subscriber store.
// No dependencies: Node's crypto and fetch only.
const crypto = require('crypto');
const Bard = require('../js/bard.js');

const un = (s) => Buffer.from(s, 'base64url');
const RANK = { watch: 1, high: 2 }, SYM = { watch: '!', high: '!!' };
const L = {
  en: {
    watch: 'Stay alert', high: 'High alert', today: 'Today', also: 'Also',
    why: { cooling: 'the sea is cooling fast', cold: 'cold water for the Gulf', wind: 'strong wind toward shore' },
    tail: 'Watch the shore. Found a turtle? Call 800555.',
    on: 'Bard alerts are on', onBody: (n) => `You will hear from Bard on the morning of an alert day for: ${n}.`,
  },
  ar: {
    watch: 'ابقَ متيقظًا', high: 'تنبيه مرتفع', today: 'اليوم', also: 'وأيضًا',
    why: { cooling: 'البحر يبرد بسرعة', cold: 'مياه باردة بالنسبة للخليج', wind: 'رياح قوية نحو الشاطئ' },
    tail: 'راقب الشاطئ. وجدت سلحفاة؟ اتصل بالرقم 800555.',
    on: 'تنبيهات «برد» مفعّلة', onBody: (n) => `سيصلك تنبيه من «برد» صباح كل يوم تنبيه في: ${n}.`,
  },
};
const sep = (lang) => (lang === 'ar' ? '، ' : ', ');
const today = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Dubai' });
const addDays = (iso, n) => { const d = new Date(iso + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };

// The one notification a subscriber should get this morning, or null.
// Today's alert wins; otherwise a heads-up for the first alert day in the next two days.
// `tag` lets the sender skip a message it has already sent.
function alertFor(sub, forecast, now = today()) {
  const t = L[sub.lang] || L.en, min = sub.level === 'high' ? 2 : 1;
  for (const date of [now, addDays(now, 1), addDays(now, 2)]) {
    const hits = forecast.filter((p) => sub.places.includes(p.id))
      .map((p) => ({ p, d: p.days.find((x) => x.date === date) }))
      .filter((h) => h.d && (RANK[h.d.level] || 0) >= min)
      .sort((a, b) => b.d.points - a.d.points || b.p.turtles - a.p.turtles);
    if (!hits.length) continue;
    const [top, ...rest] = hits, name = (p) => p[sub.lang] || p.en;
    const day = date === now ? t.today : new Date(date + 'T12:00:00').toLocaleDateString(sub.lang === 'ar' ? 'ar-AE' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'short' });
    const why = top.d.reasons.map((r) => t.why[r]).join(sep(sub.lang));
    return {
      tag: `${date}:${top.d.level}:${date === now}`,
      title: `${SYM[top.d.level]} ${t[top.d.level]}: ${name(top.p)}`,
      body: [`${day}. ${why.charAt(0).toUpperCase() + why.slice(1)}.`, rest.length ? `${t.also}: ${rest.map((h) => name(h.p)).join(sep(sub.lang))}.` : '', t.tail].filter(Boolean).join(' '),
      lang: sub.lang, dir: sub.lang === 'ar' ? 'rtl' : 'ltr',
    };
  }
  return null;
}

const welcome = (sub) => {
  const t = L[sub.lang] || L.en;
  const n = Bard.PLACES.filter((p) => sub.places.includes(p.id)).map((p) => p[sub.lang] || p.en).join(sep(sub.lang));
  return { tag: 'on', title: t.on, body: t.onBody(n), lang: sub.lang, dir: sub.lang === 'ar' ? 'rtl' : 'ltr' };
};

// Only the browsers' own push services are ever contacted (the endpoint comes from the client)
const PUSH_HOSTS = ['fcm.googleapis.com', '.push.services.mozilla.com', '.push.apple.com', '.notify.windows.com'];
function clean(body) {
  const b = body || {}, s = b.sub || {}, k = s.keys || {};
  let host = '';
  try { const u = new URL(s.endpoint); if (u.protocol === 'https:') host = u.hostname; } catch {}
  if (!host || String(s.endpoint).length > 1000 || !PUSH_HOSTS.some((h) => host === h || (h[0] === '.' && host.endsWith(h)))) return null;
  if (typeof k.p256dh !== 'string' || typeof k.auth !== 'string' || un(k.p256dh).length !== 65 || un(k.auth).length !== 16) return null;
  const ids = Bard.PLACES.map((p) => p.id), places = Array.isArray(b.places) ? ids.filter((id) => b.places.includes(id)) : [];
  if (!places.length) return null;
  return { sub: { endpoint: s.endpoint, keys: { p256dh: k.p256dh, auth: k.auth } }, places, level: b.level === 'high' ? 'high' : 'watch', lang: b.lang === 'ar' ? 'ar' : 'en' };
}

// Encrypt a payload for one subscription (aes128gcm, RFC 8291)
function encrypt(sub, text) {
  const ua = un(sub.keys.p256dh), salt = crypto.randomBytes(16), ecdh = crypto.createECDH('prime256v1'), as = ecdh.generateKeys();
  const hk = (ikm, s, info, n) => Buffer.from(crypto.hkdfSync('sha256', ikm, s, info, n));
  const ikm = hk(ecdh.computeSecret(ua), un(sub.keys.auth), Buffer.concat([Buffer.from('WebPush: info\0'), ua, as]), 32);
  const c = crypto.createCipheriv('aes-128-gcm', hk(ikm, salt, 'Content-Encoding: aes128gcm\0', 16), hk(ikm, salt, 'Content-Encoding: nonce\0', 12));
  const head = Buffer.alloc(5); head.writeUInt32BE(4096); head[4] = as.length;
  return Buffer.concat([salt, head, as, c.update(Buffer.concat([Buffer.from(text), Buffer.from([2])])), c.final(), c.getAuthTag()]);
}

// Signed proof to the push service that this server may send (VAPID)
function vapid(endpoint, env = process.env) {
  const pub = un(env.VAPID_PUBLIC_KEY), b = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
  const key = crypto.createPrivateKey({ format: 'jwk', key: { kty: 'EC', crv: 'P-256', d: env.VAPID_PRIVATE_KEY, x: pub.subarray(1, 33).toString('base64url'), y: pub.subarray(33).toString('base64url') } });
  const unsigned = `${b({ typ: 'JWT', alg: 'ES256' })}.${b({ aud: new URL(endpoint).origin, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: env.VAPID_SUBJECT || 'https://bard-mu.vercel.app' })}`;
  return `vapid t=${unsigned}.${crypto.sign('sha256', Buffer.from(unsigned), { key, dsaEncoding: 'ieee-p1363' }).toString('base64url')}, k=${env.VAPID_PUBLIC_KEY}`;
}

// Returns the push service's HTTP status: 201 sent, 404 or 410 the phone has unsubscribed
async function send(sub, message) {
  const r = await fetch(sub.endpoint, {
    method: 'POST', body: encrypt(sub, JSON.stringify(message)),
    headers: { 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream', TTL: '43200', Urgency: 'high', Authorization: vapid(sub.endpoint) },
  });
  return r.status;
}

// Subscribers live in one Redis hash (Upstash REST, the store Vercel offers), keyed by a hash of the endpoint
const idOf = (endpoint) => crypto.createHash('sha256').update(endpoint).digest('hex');
async function redis(...cmd) {
  const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL, token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) throw new Error('store not configured');
  const r = await fetch(url, { method: 'POST', headers: { Authorization: `Bearer ${token}` }, body: JSON.stringify(cmd) }).then((x) => x.json());
  if (r.error) throw new Error(r.error);
  return r.result;
}
const store = {
  put: (rec) => redis('HSET', 'bard:subs', idOf(rec.sub.endpoint), JSON.stringify(rec)),
  del: (endpoint) => redis('HDEL', 'bard:subs', idOf(endpoint)),
  count: () => redis('HLEN', 'bard:subs'),
  all: async () => (await redis('HVALS', 'bard:subs')).map((v) => JSON.parse(v)),
};

module.exports = { alertFor, welcome, clean, encrypt, vapid, send, store, today };
