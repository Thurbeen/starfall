import test from 'node:test';
import assert from 'node:assert/strict';
import { createState } from '../src/state.js';
import { render } from '../src/render.js';

// A canvas context that records the colours stroked and counts the rectangles.
function fakeCtx() {
  const seen = { strokes: new Set(), rects: 0 };
  const ctx = new Proxy({}, {
    get: (target, key) => target[key] ?? (() => {
      if (key === 'stroke') seen.strokes.add(target.strokeStyle);
      if (key === 'fillRect') seen.rects++;
    }),
  });
  return { ctx, seen };
}

function draw(state, now) {
  const { ctx, seen } = fakeCtx();
  render(ctx, state, now);
  return seen;
}

test('each enemy kind has its own colour, and unknown kinds still show', () => {
  const plain = draw(createState(), 0).strokes;
  const colourOf = (kind) => {
    const state = createState();
    state.enemies.push({ x: 100, y: 100, r: 24, kind });
    return [...draw(state, 0).strokes].filter((c) => !plain.has(c)).join();
  };
  const colours = ['drone', 'dart', 'tank', undefined].map(colourOf);
  assert.ok(colours.every(Boolean));
  assert.equal(new Set(colours).size, 4);
  assert.equal(colourOf('mystery'), colourOf(undefined));
});

test('a kill bursts once, even if its event stays in the state, then fades', () => {
  const state = createState();
  const quiet = draw(state, 0).rects;
  state.events = [{ type: 'kill', x: 100, y: 100, kind: 'drone' }];
  const burst = draw(state, 16).rects;
  assert.ok(burst > quiet);
  assert.equal(draw(state, 32).rects, burst);
  for (let now = 48; now < 3000; now += 16) draw(state, now);
  assert.equal(draw(state, 3000).rects, quiet);
});
