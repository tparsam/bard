// Run: node tests/test.js   (no dependencies)
const assert = require('assert');
const B = require('../js/bard.js');

// One day: sea temp now, the 4 days before it, max wind (km/h) and its direction (degrees)
const day = (sst, prev, wind, dir) => ({ sst, prev, wind, dir });

// Calm, warm, steady water -> Low
let r = B.score(day(23.4, [23.4, 23.5, 23.4, 23.3], 15, 320));
assert.strictEqual(r.level, 'low', 'calm warm day is low');
assert.deepStrictEqual(r.reasons, [], 'no reasons on a calm day');

// Cooling: 1.0 C below the warmest of the previous 4 days -> 2 points
assert.strictEqual(B.score(day(22.0, [23.0, 22.8, 22.5, 22.2], 10, 0)).points, 2, 'fast cooling');
// 0.5 C drop -> 1 point
assert.strictEqual(B.score(day(22.5, [23.0, 22.9, 22.8, 22.7], 10, 0)).points, 1, 'slow cooling');

// Cold for the Gulf: <= 21 -> 1 point, <= 19 -> 2 points (no cooling, no wind)
assert.strictEqual(B.score(day(20.8, [20.8, 20.8], 10, 90)).points, 1, 'cool water');
assert.strictEqual(B.score(day(18.9, [18.9, 18.9], 10, 90)).points, 2, 'cold water');

// Onshore wind for a north-facing coast (270..360 and 0..30 degrees)
assert.strictEqual(B.score(day(23, [23], 30, 300)).points, 1, 'strong NW wind');
assert.strictEqual(B.score(day(23, [23], 40, 10)).points, 2, 'gale from the north');
assert.strictEqual(B.score(day(23, [23], 40, 120)).points, 0, 'offshore wind does not count');

// Levels: 0-1 low, 2-3 watch, 4+ high
assert.strictEqual(B.level(1), 'low');
assert.strictEqual(B.level(2), 'watch');
assert.strictEqual(B.level(4), 'high');

// High needs cold water: a summer Shamal cooling 30 C water scores 4 points but stays Stay alert
r = B.score(day(29.0, [30.2, 30.1, 30.0, 29.8], 40, 313));
assert.strictEqual(r.points, 4, 'summer Shamal: fast cooling + gale');
assert.strictEqual(r.level, 'watch', 'no High without cold water');

// Replay of 22 Jan 2025 at Bu Tinah (Open-Meteo: SST 19.6, previous 4 days 20.4 20.0 19.8 19.8, wind 38 km/h from 359)
r = B.score(day(19.6, [20.4, 20.0, 19.8, 19.8], 38, 359));
assert.strictEqual(r.level, 'high', '22 Jan 2025 cold windy spell is flagged high');
assert.deepStrictEqual(r.reasons, ['cooling', 'cold', 'wind']);

// Daily series from API arrays: first days lack history but still score
const days = B.series({
  time: ['d1', 'd2', 'd3'], sst: [23, 22.4, 21.9], wind: [10, 20, 35], dir: [0, 0, 330],
});
assert.strictEqual(days.length, 3);
assert.strictEqual(days[2].points, 2 + 0 + 1, 'd3: 1.1 C below d1, not yet cold, strong NW wind');

// Missing data (null from the API) gives an unknown day, not a crash or a false Low
assert.strictEqual(B.score(day(null, [], 10, 0)).level, 'unknown');

// Priority: higher risk first, then more turtles nearby
const ranked = B.rank([
  { id: 'a', turtles: 2, today: { points: 4 } },
  { id: 'b', turtles: 36, today: { points: 2 } },
  { id: 'c', turtles: 17, today: { points: 4 } },
]);
assert.deepStrictEqual(ranked.map((s) => s.id), ['c', 'a', 'b']);

console.log('all tests passed');
