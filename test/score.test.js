import test from 'node:test';
import assert from 'node:assert/strict';
import { createState } from '../src/state.js';
import { createScore, scoreEvents, POINTS, COMBO_TIME, COMBO_MAX } from '../src/score.js';
import { hudHtml } from '../src/render.js';
import { update } from '../src/update.js';

const memory = () => {
  const data = {};
  return { getItem: (k) => data[k] ?? null, setItem: (k, v) => { data[k] = String(v); } };
};
const game = (lives, store = memory()) => ({ ...createState(), score: createScore(lives, store), store });
const send = (state, ...events) => {
  state.events = events;
  scoreEvents(state, state.store);
};
const kill = (kind) => ({ type: 'kill', x: 0, y: 0, kind });
const hit = { type: 'hit', x: 0, y: 0 };

test('kills pay by kind, and quick kills multiply', () => {
  const state = game(2);
  send(state, kill('drone'));
  assert.equal(state.score.points, POINTS.drone);
  send(state, kill('tank'));
  assert.equal(state.score.points, POINTS.drone + POINTS.tank * 2);
  state.time += COMBO_TIME + 0.1;
  const before = state.score.points;
  send(state, kill('constructor'));
  assert.equal(state.score.points, before + POINTS.default);
  for (let i = 0; i < 20; i++) send(state, kill('dart'));
  assert.equal(state.score.combo, COMBO_MAX);
});

test('hits cost lives, the last one ends the game, and the best score stays', () => {
  const state = game(2);
  send(state, kill('dart'), hit);
  assert.equal(state.score.lives, 1);
  assert.equal(state.over, false);
  assert.doesNotMatch(hudHtml(state), /game over/i);
  send(state, hit, hit);
  assert.equal(state.score.lives, 0);
  assert.equal(state.over, true);
  assert.match(hudHtml(state), /game over/i);
  assert.equal(createScore(2, state.store).best, POINTS.dart);
});

test('a new game has three lives, and update leaves a finished game alone', () => {
  const state = createState();
  assert.equal(state.score.lives, 3);
  update(state, {}, 0.1);
  assert.equal(state.over, false);
  assert.equal(state.score.points, 0);
  send(state, hit, hit, hit);
  const { time } = state;
  update(state, {}, 0.1);
  assert.equal(state.time, time);
});

test('real shots and collisions reach the score', () => {
  const state = createState();
  state.enemies = [{ x: 300, y: 300, r: 14, kind: 'dart', hp: 1 }];
  state.shots = [{ x: 300, y: 310, r: 5 }];
  update(state, {}, 0.01);
  assert.equal(state.score.points, POINTS.dart);
  const { ship } = state;
  state.enemies = [{ x: ship.x, y: ship.y, r: 22, kind: 'drone', hp: 1 }];
  update(state, {}, 0.01);
  assert.equal(state.score.lives, 2);
});
