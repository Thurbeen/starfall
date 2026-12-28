import test from 'node:test';
import assert from 'node:assert/strict';
import { createState, HEIGHT } from '../src/state.js';
import { update } from '../src/update.js';

test('a tank takes several shots, then pushes one kill', () => {
  const state = createState();
  state.enemies.push({ x: 300, y: 200, r: 40, kind: 'tank' });
  let shots = 0;
  const kills = [];
  while (state.enemies.length && shots < 20) {
    const { x, y } = state.enemies[0];
    state.shots.push({ x, y, r: 5 });
    shots += 1;
    update(state, {}, 0.01);
    kills.push(...state.events);
  }
  assert.ok(shots > 1 && shots < 20);
  assert.equal(kills.length, 1);
  assert.equal(kills[0].type, 'kill');
  assert.equal(kills[0].kind, 'tank');
});

test('an enemy that reaches the ship pushes a hit and is removed', () => {
  const state = createState();
  const { ship } = state;
  state.enemies.push({ x: ship.x, y: ship.y, r: 22, kind: 'drone' });
  update(state, {}, 0.01);
  assert.deepEqual(state.events, [{ type: 'hit', x: ship.x, y: ship.y }]);
  assert.equal(state.enemies.length, 0);
});

test('a shot does not pass through a dart in a slow frame', () => {
  const state = createState();
  state.enemies.push({ x: 300, y: 300, r: 14, kind: 'dart' });
  state.shots.push({ x: 300, y: 330, r: 5 });
  update(state, {}, 0.05);
  assert.equal(state.events[0]?.type, 'kill');
});

test('waves grow and bring in all three kinds', () => {
  const state = createState();
  const seen = {};
  for (let i = 0; i < 20000 && state.wave < 5; i++) {
    state.score.lives = 3; // the idle ship is hit often: keep the game going
    const before = new Set(state.enemies);
    update(state, {}, 0.02);
    for (const e of state.enemies) {
      assert.ok(e.y < HEIGHT + e.r);
      if (!before.has(e)) (seen[state.wave] ??= []).push(e.kind);
    }
  }
  assert.equal(state.wave, 5);
  assert.ok(seen[4].length > seen[1].length);
  assert.deepEqual([...new Set(Object.values(seen).flat())].sort(), ['dart', 'drone', 'tank']);
});
