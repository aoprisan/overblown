// Pointer Events only — no touch/mouse duplication, per CLAUDE.md.
// Produces one Frame per tick; the sim derives press/release from it changing.

import type { Frame } from './sim/index.js';

export class Input {
  private down = false;
  private x = 0;
  private y = 0;
  /** a tap shorter than one tick still has to register */
  private latched = false;
  /** fires on the first press, so audio can start inside a gesture */
  onGesture: (() => void) | null = null;

  attach(canvas: HTMLCanvasElement): void {
    canvas.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      canvas.setPointerCapture?.(e.pointerId);
      this.down = true;
      this.latched = true;
      this.x = e.clientX;
      this.y = e.clientY;
      this.onGesture?.();
    });

    canvas.addEventListener('pointermove', (e) => {
      if (!this.down) return;
      this.x = e.clientX;
      this.y = e.clientY;
    });

    const up = (): void => { this.down = false; };
    addEventListener('pointerup', up);
    addEventListener('pointercancel', up);
    addEventListener('blur', up);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) up();
    });
  }

  /** Force the bubble to let go — used when the run ends or play is paused. */
  release(): void {
    this.down = false;
    this.latched = false;
  }

  sample(): Frame {
    const frame: Frame = { down: this.down || this.latched, x: this.x, y: this.y };
    this.latched = false;
    return frame;
  }
}
