import { createState } from './state.js';
import { update } from './update.js';
import { render, hudHtml } from './render.js';

const ctx = document.getElementById('screen').getContext('2d');
const hud = document.getElementById('hud');
const input = { left: false, right: false, fire: false };
const keys = { ArrowLeft: 'left', ArrowRight: 'right' };
addEventListener('keydown', (e) => {
  if (keys[e.key]) input[keys[e.key]] = true;
  if (e.key === ' ' && !e.repeat) input.fire = true;
  if (e.key === 'Enter' && !e.repeat) restart();
});
addEventListener('keyup', (e) => {
  if (keys[e.key]) input[keys[e.key]] = false;
});

window.game = { state: createState(), input };
function restart() {
  if (window.game.state.over) window.game.state = createState();
}
hud.addEventListener('click', (e) => {
  if (e.target.closest('[data-restart]')) restart();
});

let shown = '';
let last = performance.now();
function frame(now) {
  update(window.game.state, input, Math.min(0.05, (now - last) / 1000));
  input.fire = false;
  last = now;
  render(ctx, window.game.state);
  // Only on a change: a button replaced on every frame cannot be clicked.
  const html = hudHtml(window.game.state);
  if (html !== shown) hud.innerHTML = shown = html;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
