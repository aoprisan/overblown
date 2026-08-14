// DOM overlays: score, timer, title and game-over cards. Everything here is
// outside the play gesture — design pillar 1 means no buttons during play.

import * as C from './config.js';

function el<T extends HTMLElement>(id: string): T {
  const node = document.getElementById(id);
  if (!node) throw new Error(`missing element #${id}`);
  return node as T;
}

export class Hud {
  private score = el('score');
  private time = el('time');
  private title = el('title');
  private over = el('over');
  private finalScore = el('final-score');
  private best = el('best');
  private lastScore = -1;
  private lastTime = -1;

  onStart: (() => void) | null = null;

  constructor() {
    for (const id of ['start', 'again']) {
      el<HTMLButtonElement>(id).addEventListener('click', () => this.onStart?.());
    }
  }

  showTitle(): void {
    this.title.classList.remove('hidden');
    this.over.classList.add('hidden');
  }

  startRun(): void {
    this.title.classList.add('hidden');
    this.over.classList.add('hidden');
    this.lastScore = -1;
    this.lastTime = -1;
  }

  /** Called every frame — writes only when the displayed value actually changed. */
  update(score: number, timeLeft: number): void {
    if (score !== this.lastScore) {
      this.score.textContent = String(score);
      this.lastScore = score;
    }
    const secs = Math.ceil(timeLeft);
    if (secs !== this.lastTime) {
      this.time.textContent = String(secs);
      this.lastTime = secs;
    }
  }

  endRun(score: number): number {
    let best = score;
    try {
      best = Math.max(score, Number(localStorage.getItem(C.BEST_KEY) ?? 0) || 0);
      localStorage.setItem(C.BEST_KEY, String(best));
    } catch {
      // private mode or storage disabled — the run still counts, it just won't persist
    }
    this.finalScore.textContent = String(score);
    this.best.textContent = String(best);
    this.over.classList.remove('hidden');
    return best;
  }
}
