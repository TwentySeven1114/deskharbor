import test from 'node:test';
import assert from 'node:assert/strict';
import {
  blank,
  record,
  clock,
  level,
  milestones,
  keyOf,
  sum,
  timeline,
  sampleDay,
  normalize,
  seedOf,
} from '../src/day.js';

test('local dates roll over at midnight and months are one-based', () => {
  const a = new Date(2026, 11, 31, 23, 59, 59),
    b = new Date(2027, 0, 1, 0, 0, 0);
  const data = {};
  record(data, a);
  record(data, b);
  assert.equal(keyOf(a), '2026-12-31');
  assert.equal(data['2026-12-31'][1439], 1);
  assert.equal(data['2027-01-01'][0], 1);
  assert.equal(clock(1440), '00:00');
});
test('a minute cannot hold more than 60 active seconds', () => {
  const log = {};
  for (let n = 0; n < 70; n++) record(log, new Date(2026, 0, 1, 2, 2));
  assert.equal(sum(log['2026-01-01']), 60);
});
test('keep only the latest 30 active days', () => {
  const log = {};
  for (let n = 1; n <= 31; n++) record(log, new Date(2026, 0, n));
  assert.equal(Object.keys(log).length, 30);
  assert.equal(log['2026-01-01'], undefined);
  assert.equal(Object.keys(normalize({ ...log, '2026-02-01': blank() })).length, 30);
});
test('discard malformed days', () => {
  const malformed = blank();
  malformed[70] = -1;
  assert.deepEqual(normalize({ '2026-02-08': malformed, '2026-01-01': [1, 2], __invalid: blank() }), {});
});
test('empty replay and edge minutes', () => {
  const data = blank();
  assert.equal(timeline(data).at(0.9).seconds, 0);
  data[0] = 3;
  data[1439] = 59;
  const track = timeline(data);
  assert.equal(track.at(1).seconds, 62);
  assert.equal(track.at(0).seconds, 0);
});
test('an idle gap never advances construction', () => {
  const data = blank();
  data[300] = 40;
  data[900] = 30;
  const track = timeline(data);
  assert.equal(track.at(0.2).seconds, 40);
  assert.equal(track.at(0.7).seconds, 40);
  assert.equal(track.at(0.7).working, false);
  assert.equal(track.total, 70);
});
test('each unlock occurs exactly at its threshold', () => {
  for (const [i, [n]] of milestones.entries()) {
    assert.equal(level(n - 1), i);
    assert.equal(level(n), i + 1);
  }
});
test('sample is deterministic, monotone and reaches the festival', () => {
  const track = timeline(sampleDay());
  let last = 0;
  for (let i = 0; i <= 100; i++) {
    const s = track.at(i / 100);
    assert.ok(s.seconds >= last);
    last = s.seconds;
  }
  assert.equal(track.at(1).level, 12);
  assert.notEqual(seedOf('2026-10-01'), seedOf('2026-10-02'));
});
