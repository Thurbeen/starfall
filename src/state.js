import { createScore, LIVES } from './score.js';

export const WIDTH = 1280;
export const HEIGHT = 720;

export function createState() {
  return {
    time: 0,
    over: false,
    ship: { x: WIDTH / 2, y: HEIGHT - 90, r: 22 },
    shots: [],
    enemies: [],
    wave: 0,
    spawns: [],
    events: [],
    score: createScore(LIVES),
  };
}
