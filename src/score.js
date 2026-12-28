export const LIVES = 3; // the owner's choice
export const POINTS = { drone: 100, dart: 150, tank: 300, default: 50 };
export const COMBO_TIME = 1.5; // seconds a combo waits for the next kill
export const COMBO_MAX = 5;
const BEST_KEY = 'starfall.best';

// localStorage can be missing (node) or blocked (private windows): play on without it.
const browserStore = {
  getItem(key) {
    try { return localStorage.getItem(key); } catch { return null; }
  },
  setItem(key, value) {
    try { localStorage.setItem(key, value); } catch { /* the best score is not kept */ }
  },
};

export function createScore(lives, store = browserStore) {
  return {
    points: 0,
    best: Number(store.getItem(BEST_KEY)) || 0,
    record: false,
    combo: 1,
    lastKill: -Infinity,
    lives,
  };
}

export function scoreEvents(state, store = browserStore) {
  const { score } = state;
  if (state.time - score.lastKill > COMBO_TIME) score.combo = 1;
  for (const event of state.events) {
    if (event.type === 'kill') {
      const quick = state.time - score.lastKill <= COMBO_TIME;
      score.combo = quick ? Math.min(COMBO_MAX, score.combo + 1) : 1;
      score.lastKill = state.time;
      score.points += score.combo * (Object.hasOwn(POINTS, event.kind) ? POINTS[event.kind] : POINTS.default);
    } else if (event.type === 'hit') {
      score.lives = Math.max(0, score.lives - 1);
      if (score.lives === 0) state.over = true;
    }
  }
  if (score.points > score.best) {
    score.best = score.points;
    score.record = true;
    store.setItem(BEST_KEY, score.best);
  }
}
