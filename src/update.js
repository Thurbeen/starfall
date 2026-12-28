import { WIDTH, HEIGHT } from './state.js';
import { scoreEvents } from './score.js';

const SHOT_SPEED = 900;
// speed: pixels per second down; chase: pixels per second sideways towards the ship.
const KINDS = {
  drone: { r: 22, hp: 1, speed: 130, chase: 0 },
  dart: { r: 14, hp: 1, speed: 300, chase: 170 },
  tank: { r: 40, hp: 4, speed: 65, chase: 40 },
};

export function update(state, input, dt) {
  if (state.over) return;
  state.time += dt;
  state.events = [];
  const { ship } = state;
  if (input.left) ship.x -= 520 * dt;
  if (input.right) ship.x += 520 * dt;
  ship.x = Math.max(ship.r, Math.min(WIDTH - ship.r, ship.x));
  if (input.fire) state.shots.push({ x: ship.x, y: ship.y - 30, r: 5 });
  for (const shot of state.shots) shot.y -= SHOT_SPEED * dt;
  state.shots = state.shots.filter((shot) => shot.y > -20);
  spawn(state);
  moveEnemies(state, dt);
  collide(state, dt);
  scoreEvents(state);
}

// Each wave has more enemies, closer together, and starts when the last one is gone.
function spawn(state) {
  if (state.enemies.length === 0 && state.spawns.length === 0) {
    const wave = ++state.wave;
    const gap = Math.max(0.3, 1 - wave * 0.08);
    for (let i = 0; i < 3 + wave * 2; i++) {
      let kind = 'drone';
      if (wave >= 2 && i % 3 === 2) kind = 'dart';
      if (wave >= 3 && i % 5 === 4) kind = 'tank';
      state.spawns.push({ kind, at: state.time + 1 + i * gap });
    }
  }
  while (state.spawns.length && state.spawns[0].at <= state.time) {
    const { kind } = state.spawns.shift();
    const { r, hp } = KINDS[kind];
    const margin = r + 60;
    const x = margin + Math.random() * (WIDTH - margin * 2);
    state.enemies.push({ x, y: -r, r, kind, hp });
  }
}

function moveEnemies(state, dt) {
  const { ship } = state;
  for (const e of state.enemies) {
    const { chase } = KINDS[e.kind];
    e.y += fallSpeed(state, e) * dt;
    if (e.kind === 'drone') e.x += Math.cos(e.y / 50) * 150 * dt;
    e.x += Math.max(-chase * dt, Math.min(chase * dt, ship.x - e.x));
    e.x = Math.max(e.r, Math.min(WIDTH - e.r, e.x));
  }
  state.enemies = state.enemies.filter((e) => e.y < HEIGHT + e.r);
}

function fallSpeed(state, e) {
  return KINDS[e.kind].speed * Math.min(2, 1 + state.wave * 0.08);
}

function collide(state, dt) {
  const { ship } = state;
  state.enemies = state.enemies.filter((e) => {
    // The whole path of the shot in this frame counts, so a slow frame misses nothing.
    const path = (SHOT_SPEED + fallSpeed(state, e)) * dt;
    const i = state.shots.findIndex((s) => {
      const dy = Math.max(s.y - e.y, 0, e.y - s.y - path);
      return Math.hypot(s.x - e.x, dy) < s.r + e.r;
    });
    if (i >= 0) {
      state.shots.splice(i, 1);
      e.hp = (e.hp ?? KINDS[e.kind].hp) - 1;
      if (e.hp <= 0) {
        state.events.push({ type: 'kill', x: e.x, y: e.y, kind: e.kind });
        return false;
      }
    }
    if (Math.hypot(ship.x - e.x, ship.y - e.y) < ship.r + e.r) {
      state.events.push({ type: 'hit', x: ship.x, y: ship.y });
      return false;
    }
    return true;
  });
}
