import { WIDTH, HEIGHT } from './state.js';

export function render(ctx, state) {
  ctx.fillStyle = '#3a3a3a';
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  ctx.fillStyle = '#888';
  const { ship } = state;
  ctx.beginPath();
  ctx.moveTo(ship.x, ship.y - ship.r);
  ctx.lineTo(ship.x - ship.r, ship.y + ship.r);
  ctx.lineTo(ship.x + ship.r, ship.y + ship.r);
  ctx.fill();
  for (const e of state.enemies) ctx.fillRect(e.x - e.r, e.y - e.r, e.r * 2, e.r * 2);
  for (const s of state.shots) ctx.fillRect(s.x - 2, s.y - 8, 4, 16);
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
