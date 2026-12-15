// Recompute "tracked turtles within 30 km" for each stretch of coast.
// Data: Gulf Green Turtle Project 2016-2019 (OBIS-SEAMAP dataset 2069, CC BY 4.0).
// Download the Darwin Core archive from https://seamap.env.duke.edu/dataset/2069, unzip it, then:
//   node scripts/turtle-counts.js path/to/occurrence.txt
const fs = require('fs');
const file = process.argv[2];
if (!file) { console.error('usage: node scripts/turtle-counts.js occurrence.txt'); process.exit(1); }

const [head, ...lines] = fs.readFileSync(file, 'utf8').trim().split('\n');
const h = head.split('\t');
const [lat, lon, id] = ['decimalLatitude', 'decimalLongitude', 'organismID'].map((k) => h.indexOf(k));
const rows = lines.map((l) => l.split('\t')).map((c) => ({ la: +c[lat], lo: +c[lon], id: c[id] }));

const PLACES = { bu_tinah: [24.62, 53.04], mirfa: [24.29, 53.46], ruwais: [24.29, 52.63], sir_bani_yas: [24.38, 52.54], dalma: [24.54, 52.29], yasat: [24.29, 51.96], sila: [24.21, 51.88] };
const km = (a, b, c, d) => { const r = Math.PI / 180; return 6371 * Math.hypot((d - b) * r * Math.cos(((a + c) / 2) * r), (c - a) * r); };

for (const [name, [la, lo]] of Object.entries(PLACES)) {
  const near = rows.filter((r) => km(la, lo, r.la, r.lo) <= 30);
  console.log(name.padEnd(13), String(new Set(near.map((r) => r.id)).size).padStart(3), 'turtles', String(near.length).padStart(5), 'positions');
}
console.log('all'.padEnd(13), String(new Set(rows.map((r) => r.id)).size).padStart(3), 'turtles', String(rows.length).padStart(5), 'positions');
