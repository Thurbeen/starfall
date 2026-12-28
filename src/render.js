import { WIDTH, HEIGHT } from './state.js';

const TAU = Math.PI * 2;
const SHIP = '#3df5ff';
const SHOT = '#fff36b';
const HIT = '#ff3b6b';
const MAX_PARTICLES = 500;

// Outlines in units of the enemy's radius.
const KINDS = {
  drone: { colour: '#ff4fd8', points: polygon(6) },
  dart: { colour: '#ffa02e', points: [[0, 1.2], [-0.8, -0.9], [0, -0.4], [0.8, -0.9]] },
  tank: {
    colour: '#6dff7a',
    points: [[-0.5, -1], [0.5, -1], [1, -0.5], [1, 0.5], [0.5, 1], [-0.5, 1], [-1, 0.5], [-1, -0.5]],
  },
};
const UNKNOWN = { colour: '#b18cff', points: polygon(4) };
const SHIP_POINTS = [[0, -1.2], [-1, 1], [0, 0.5], [1, 1]];

const STARS = Array.from({ length: 150 }, (_, i) => {
  const depth = 1 + (i % 3);
  return { x: Math.random() * WIDTH, y: Math.random() * HEIGHT, size: depth * 0.8, speed: depth * depth * 14 };
});

// Particles, flash and shake outlive the frame of their event, so they are kept per game.
const effects = new WeakMap();

function polygon(sides) {
  return Array.from({ length: sides }, (_, i) => {
    const angle = (i / sides) * TAU - Math.PI / 2;
    return [Math.cos(angle), Math.sin(angle)];
  });
}

function burst(fx, { x, y }, colour, count) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * TAU;
    const speed = 60 + Math.random() * 340;
    const life = 0.35 + Math.random() * 0.5;
    fx.particles.push({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, life, left: life, colour });
  }
  if (fx.particles.length > MAX_PARTICLES) fx.particles.splice(0, fx.particles.length - MAX_PARTICLES);
}

function stepEffects(state, now) {
  let fx = effects.get(state);
  if (!fx) effects.set(state, fx = { now, particles: [], hit: 0, seen: new WeakSet() });
  const dt = Math.min(0.05, (now - fx.now) / 1000);
  fx.now = now;
  fx.hit = Math.max(0, fx.hit - dt / 0.4);
  for (const p of fx.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx -= p.vx * 2 * dt;
    p.vy -= p.vy * 2 * dt;
    p.left -= dt;
  }
  fx.particles = fx.particles.filter((p) => p.left > 0);
  // The last events stay in the state once the game is over: play each one only once.
  for (const event of state.events) {
    if (fx.seen.has(event)) continue;
    fx.seen.add(event);
    if (event.type === 'kill') burst(fx, event, (KINDS[event.kind] ?? UNKNOWN).colour, 36);
    if (event.type === 'hit') {
      burst(fx, event, HIT, 50);
      fx.hit = 1;
    }
  }
  return fx;
}

// Layered strokes glow like shadowBlur, at a fraction of its cost.
function glow(ctx, colour) {
  ctx.strokeStyle = colour;
  for (const [width, alpha] of [[14, 0.12], [7, 0.25], [2.5, 1]]) {
    ctx.lineWidth = width;
    ctx.globalAlpha = alpha;
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

function drawShape(ctx, { x, y, r }, points, colour) {
  ctx.beginPath();
  for (const [px, py] of points) ctx.lineTo(x + px * r, y + py * r);
  ctx.closePath();
  ctx.fillStyle = colour;
  ctx.globalAlpha = 0.18;
  ctx.fill();
  glow(ctx, colour);
}

export function render(ctx, state, now = performance.now()) {
  const fx = stepEffects(state, now);
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#05060f';
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  ctx.save();
  const shake = fx.hit * fx.hit * 14;
  ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
  ctx.globalCompositeOperation = 'lighter';
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  ctx.fillStyle = '#a9c4ff';
  for (const s of STARS) {
    ctx.globalAlpha = 0.25 * s.size;
    ctx.fillRect(s.x, (s.y + (now / 1000) * s.speed) % HEIGHT, s.size, s.size);
  }

  for (const e of state.enemies) {
    const { points, colour } = KINDS[e.kind] ?? UNKNOWN;
    drawShape(ctx, e, points, colour);
  }
  if (state.shots.length) {
    ctx.beginPath();
    for (const s of state.shots) {
      ctx.moveTo(s.x, s.y - 8);
      ctx.lineTo(s.x, s.y + 8);
    }
    glow(ctx, SHOT);
  }
  drawShape(ctx, state.ship, SHIP_POINTS, SHIP);

  for (const p of fx.particles) {
    ctx.globalAlpha = p.left / p.life;
    ctx.fillStyle = p.colour;
    ctx.fillRect(p.x - 2, p.y - 2, 4, 4);
  }
  ctx.restore();

  if (fx.hit > 0) {
    ctx.globalAlpha = fx.hit * 0.3;
    ctx.fillStyle = HIT;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    ctx.globalAlpha = 1;
  }
}

export function hudHtml(state) {
  const { points, best, record, combo, lives } = state.score;
  const board = `<div class="score">${points}</div>
<div>best ${best}</div>
<div class="lives" aria-label="${lives} lives">${'▲'.repeat(lives)}</div>
${combo > 1 ? `<div class="combo">combo x${combo}</div>` : ''}`;
  if (!state.over) return board;
  return `${board}
<div class="panel" role="dialog" aria-label="Game over">
<h1>Game over</h1>
<p>${points} points</p>
<p>${record ? 'New best score!' : `best ${best}`}</p>
<button data-restart>Play again (Enter)</button>
</div>`;
}
