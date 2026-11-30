const test = require('node:test');
const assert = require('node:assert/strict');
const { GROUND, STAIRS, BASEMENT, beginTransition, advanceTransition, publicLocation } = require('../src/stairs');
const { createGame, applyInput, tick, publicState } = require('../src/game');

test('stair progress descends, stops without input, reverses, then finishes downstairs', () => {
  const entity = { x: 29, z: 7, location: GROUND, stairsProgress: null, stairsFrom: null };
  assert.equal(beginTransition(entity, 1), true);
  advanceTransition(entity, 1, 2.5, 1);
  assert.equal(entity.location, STAIRS);
  assert.equal(entity.stairsProgress, 0.5);
  advanceTransition(entity, 0, 2.5, 1);
  assert.equal(entity.stairsProgress, 0.5);
  advanceTransition(entity, -1, 2.5, 1);
  assert.equal(entity.location, GROUND);
  assert.equal(entity.stairsProgress, null);
  assert.equal(beginTransition(entity, 1), true);
  advanceTransition(entity, 1, 2.5, 2);
  assert.equal(entity.location, BASEMENT);
  assert.equal(entity.stairsProgress, null);
});

test('upstairs transition starts at basement progress and lands on ground', () => {
  const entity = { x: 109, z: 7, location: BASEMENT, stairsProgress: null, stairsFrom: null };
  assert.equal(beginTransition(entity, -1), true);
  assert.equal(entity.stairsProgress, 1);
  advanceTransition(entity, -1, 2.5, 2);
  assert.equal(entity.location, GROUND);
  assert.equal(entity.stairsProgress, null);
});

test('public game state exposes location separately from life state', () => {
  const game = createGame('STAIRS1', 'coop');
  applyInput(game, 'one', 'engineer', {});
  applyInput(game, 'two', 'scout', {});
  const player = game.players[0];
  beginTransition(player, 1);
  advanceTransition(player, 1, 1, 1);
  const view = publicState(game, 2);
  assert.equal(view.players[0].location, STAIRS);
  assert.equal(view.players[0].state, 'FREE');
  assert.equal(view.players[0].stairsProgress, player.stairsProgress);
  assert.deepEqual(publicLocation(player), { location: STAIRS, stairsProgress: player.stairsProgress });
});

test('reaching a landing cannot immediately retrigger the transition', () => {
  const game = createGame('STAIRS2', 'coop');
  applyInput(game, 'one', 'engineer', {});
  applyInput(game, 'two', 'scout', {});
  const player = game.players[0];
  game.monster.state = 'DESPAWNED';
  player.x = 29;
  player.z = 7;
  player.yaw = 0;
  applyInput(game, 'one', 'engineer', { up: true, yaw: 0 });
  tick(game, .05);
  assert.equal(player.location, STAIRS);
  for (let i = 0; i < 45; i++) tick(game, .05);
  assert.equal(player.location, BASEMENT);
  player.x = 109;
  player.z = 7;
  applyInput(game, 'one', 'engineer', { up: true, yaw: 0 });
  tick(game, .05);
  assert.notEqual(player.location, STAIRS);
});

test('player can enter the stairs from the basement and climb upward', () => {
  const game = createGame('STAIRS3', 'coop');
  applyInput(game, 'one', 'engineer', {});
  applyInput(game, 'two', 'scout', {});
  const player = game.players[0];
  game.monster.state = 'DESPAWNED';
  player.x = 109;
  player.z = 7;
  applyInput(game, 'one', 'engineer', { up: true, yaw: 0 });
  tick(game, .05);
  assert.equal(player.location, STAIRS);
  assert.ok(player.stairsProgress < 1);
  for (let i = 0; i < 45; i++) tick(game, .05);
  assert.equal(player.location, GROUND);
});
