// Canvas2D renderer. Reads sim state, never writes it.

import * as C from './config.js';
import { dangerOf, maxR, type State } from './sim/index.js';

const colorOf = (i: number): string => C.COLORS[i] ?? C.COLORS[0];

export class Renderer {
  private cx: CanvasRenderingContext2D;
  private bg: HTMLCanvasElement | null = null;
  private w = 0;
  private h = 0;
  private dpr = 1;
  /** honoured for wobble, tremble and shake — the motion, not the information */
  reduced = false;

  constructor(private canvas: HTMLCanvasElement) {
    const cx = canvas.getContext('2d');
    if (!cx) throw new Error('canvas 2d context unavailable');
    this.cx = cx;
  }

  get width(): number { return this.w; }
  get height(): number { return this.h; }

  resize(w: number, h: number, dpr: number): void {
    this.w = w;
    this.h = h;
    this.dpr = Math.min(dpr || 1, C.MAX_DPR);
    this.canvas.width = Math.round(w * this.dpr);
    this.canvas.height = Math.round(h * this.dpr);
    this.canvas.style.width = `${w}px`;
    this.canvas.style.height = `${h}px`;
    this.cx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.makeBg();
  }

  private makeBg(): void {
    const bg = document.createElement('canvas');
    // the prototype builds this at CSS size; match DPR so it stays crisp
    bg.width = Math.round(this.w * this.dpr);
    bg.height = Math.round(this.h * this.dpr);
    const g = bg.getContext('2d');
    if (!g) return;
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    const gr = g.createRadialGradient(
      this.w / 2, this.h * C.BG_CENTER_Y, 0,
      this.w / 2, this.h * C.BG_CENTER_Y, Math.max(this.w, this.h) * C.BG_RADIUS
    );
    for (const [stop, col] of C.BG_STOPS) gr.addColorStop(stop, col);
    g.fillStyle = gr;
    g.fillRect(0, 0, this.w, this.h);
    this.bg = bg;
  }

  private bubble(x: number, y: number, r: number, color: string, alpha: number): void {
    const cx = this.cx;
    cx.globalAlpha = alpha;
    cx.beginPath();
    cx.arc(x, y, r, 0, Math.PI * 2);
    cx.fillStyle = color + C.BUBBLE_FILL_ALPHA;
    cx.fill();
    cx.lineWidth = Math.max(C.BUBBLE_LINE_MIN, r * C.BUBBLE_LINE_FACTOR);
    cx.strokeStyle = color;
    cx.stroke();
    cx.beginPath();
    cx.arc(x + r * C.SPECULAR_X, y + r * C.SPECULAR_Y, r * C.SPECULAR_R, 0, Math.PI * 2);
    cx.fillStyle = `rgba(255,255,255,${C.SPECULAR_ALPHA})`;
    cx.fill();
    cx.globalAlpha = 1;
  }

  draw(s: State): void {
    const cx = this.cx;
    let ox = 0;
    let oy = 0;
    if (s.shake > 0 && !this.reduced) {
      ox = (Math.random() * 2 - 1) * s.shake * C.SHAKE_AMP;
      oy = (Math.random() * 2 - 1) * s.shake * C.SHAKE_AMP;
    }

    cx.save();
    cx.translate(ox, oy);
    if (this.bg) cx.drawImage(this.bg, 0, 0, this.w, this.h);

    for (const b of s.bubbles) {
      this.bubble(b.x, b.y, b.r, colorOf(b.color), C.BUBBLE_ALPHA);
    }

    for (const q of s.particles) {
      cx.globalAlpha = 1 - q.t / q.life;
      cx.fillStyle = colorOf(q.color);
      cx.beginPath();
      cx.arc(q.x, q.y, C.PARTICLE_R, 0, Math.PI * 2);
      cx.fill();
    }
    cx.globalAlpha = 1;

    const p = s.player;
    if (p.active) {
      const mR = maxR(s.view);
      const danger = dangerOf(s);
      const wob = this.reduced ? 0 : danger * Math.sin(s.elapsed * C.WOBBLE_FREQ) * p.r * C.WOBBLE_AMP;
      this.bubble(p.x, p.y, p.r + wob, colorOf(p.color), 1);

      // the pressure ring: the burst limit, trembling as you approach it
      cx.setLineDash(C.RING_DASH);
      cx.lineWidth = 1.5 + danger * 1.5;
      cx.globalAlpha = 0.28 + danger * 0.6;
      cx.strokeStyle = danger > C.RING_WHITE_ABOVE ? '#ffffff' : colorOf(p.color);
      const tremble = this.reduced ? 0 : danger * Math.sin(s.elapsed * C.TREMBLE_FREQ) * C.TREMBLE_AMP;
      cx.beginPath();
      cx.arc(p.x, p.y, mR + tremble, 0, Math.PI * 2);
      cx.stroke();
      cx.setLineDash([]);
      cx.globalAlpha = 1;

      if (p.pending > 0) {
        cx.font = '700 20px ui-rounded,system-ui,sans-serif';
        cx.textAlign = 'center';
        cx.fillStyle = '#dceef2';
        cx.fillText(`+${p.pending}`, p.x, p.y - p.r - 16);
        cx.font = '600 11px ui-rounded,system-ui,sans-serif';
        cx.fillStyle = 'rgba(220,238,242,.6)';
        cx.fillText(`×${p.combo} combo`, p.x, p.y - p.r - 38);
      }
    }

    if (s.flash > 0) {
      cx.globalAlpha = s.flash * C.FLASH_ALPHA;
      cx.fillStyle = '#fff';
      cx.fillRect(-20, -20, this.w + 40, this.h + 40);
      cx.globalAlpha = 1;
    }
    cx.restore();
  }
}
