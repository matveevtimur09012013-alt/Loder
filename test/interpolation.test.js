const test = require('node:test');
const assert = require('node:assert/strict');
const { interpolateAngle, SnapshotBuffer } = require('../public/interpolation.js');

test('interpolates position and shortest-path yaw between snapshots', () => {
  const buffer = new SnapshotBuffer();
  buffer.push({ x: 0, z: 2, yaw: Math.PI - 0.1 }, 0, 'FREE:main');
  buffer.push({ x: 6, z: 4, yaw: -Math.PI + 0.1 }, 100, 'FREE:main');
  const middle = buffer.sample(50);
  assert.equal(middle.x, 3);
  assert.equal(middle.z, 3);
  assert.ok(Math.abs(Math.abs(middle.yaw) - Math.PI) < 1e-9);
});

test('resets interpolation on state, location, and large coordinate discontinuities', () => {
  const buffer = new SnapshotBuffer();
  buffer.push({ x: 1, z: 1 }, 0, 'FREE:main');
  const initialRevision = buffer.revision;
  assert.equal(buffer.push({ x: 2, z: 1 }, 50, 'CARRIED:main'), true);
  assert.equal(buffer.revision, initialRevision + 1);
  assert.equal(buffer.sample(25).x, 2);
  assert.equal(buffer.push({ x: 109, z: 7 }, 100, 'CARRIED:basement'), true);
  assert.equal(buffer.sample(75).x, 109);
});

test('supports optional stairsProgress and bounded buffering under delayed packets', () => {
  const buffer = new SnapshotBuffer({ capacity: 3 });
  buffer.push({ x: 0, z: 0, stairsProgress: 0 }, 0, 'FREE:main');
  buffer.push({ x: 1, z: 0, stairsProgress: 0.5 }, 80, 'FREE:main');
  assert.equal(buffer.sample(40).stairsProgress, 0.25);
  buffer.push({ x: 2, z: 0 }, 220, 'FREE:main');
  buffer.push({ x: 3, z: 0 }, 400, 'FREE:main');
  assert.equal(buffer.samples.length, 3);
  assert.equal(buffer.sample(400).x, 3);
});

test('retains snapshots without stairsProgress', () => {
  const buffer = new SnapshotBuffer();
  buffer.push({ x: 0, z: 0 }, 0);
  buffer.push({ x: 1, z: 0 }, 100);
  assert.equal(buffer.sample(50).stairsProgress, undefined);
});
