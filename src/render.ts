// Canvas2D renderer. Reads sim state, never writes it.

import * as C from './config.js';
import { Fx, particleRadius } from './fx.js';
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

  private bubble(
    x: number, y: number, r: number, color: string, alpha: number,
    sx = 1, sy = 1
  ): void {
    const cx = this.cx;
    cx.globalAlpha = alpha;
    // squash/stretch is drawn as an ellipse rather than baked into r, so the
    // collision radius the sim uses stays exactly what the player sees averaged
    cx.beginPath();
    cx.ellipse(x, y, r * sx, r * sy, 0, 0, Math.PI * 2);
    cx.fillStyle = color + C.BUBBLE_FILL_ALPHA;
    cx.fill();
    cx.lineWidth = Math.max(C.BUBBLE_LINE_MIN, r * C.BUBBLE_LINE_FACTOR);
    cx.strokeStyle = color;
    cx.stroke();
    cx.beginPath();
    cx.arc(
      x + r * sx * C.SPECULAR_X, y + r * sy * C.SPECULAR_Y,
      r * C.SPECULAR_R, 0, Math.PI * 2
    );
    cx.fillStyle = `rgba(255,255,255,${C.SPECULAR_ALPHA})`;
    cx.fill();
    cx.globalAlpha = 1;
  }

  /** Screen-edge glow at high combo: the room lights up as the run gets hot. */
  private edges(amount: number, color: string): void {
    if (amount <= 0.01) return;
    const cx = this.cx;
    const g = cx.createRadialGradient(
      this.w / 2, this.h / 2, Math.min(this.w, this.h) * 0.35,
      this.w / 2, this.h / 2, Math.max(this.w, this.h) * 0.75
    );
    const a = Math.round(amount * 54).toString(16).padStart(2, '0');
    g.addColorStop(0, `${color}00`);
    g.addColorStop(1, color + a);
    cx.fillStyle = g;
    cx.fillRect(0, 0, this.w, this.h);
  }

  /** Banking celebration: a ring that expands and fades, scaled by multiplier. */
  private bankRings(fx: Fx, color: string): void {
    const cx = this.cx;
    for (const b of fx.banks) {
      const ease = 1 - Math.pow(1 - b.t, 3);
      const r = b.r + ease * (60 + b.strength * 190);
      cx.globalAlpha = (1 - b.t) * (0.35 + b.strength * 0.5);
      cx.lineWidth = 2 + b.strength * 4 * (1 - b.t);
      cx.strokeStyle = b.strength > 0.75 ? '#ffffff' : color;
      cx.beginPath();
      cx.arc(b.x, b.y, r, 0, Math.PI * 2);
      cx.stroke();
    }
    cx.globalAlpha = 1;
  }

  draw(s: State, fx: Fx): void {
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
      const age = q.t / q.life;
      cx.globalAlpha = 1 - age;
      cx.fillStyle = colorOf(q.color);
      cx.beginPath();
      cx.arc(q.x, q.y, particleRadius(q.life, age), 0, Math.PI * 2);
      cx.fill();
    }
    cx.globalAlpha = 1;

    const p = s.player;
    this.edges(fx.edgeGlow(), colorOf(p.color));
    this.bankRings(fx, colorOf(p.color));

    if (p.active) {
      const mR = maxR(s.view);
      const danger = dangerOf(s);
      const wob = this.reduced ? 0 : danger * Math.sin(s.elapsed * C.WOBBLE_FREQ) * p.r * C.WOBBLE_AMP;
      const [sx, sy] = fx.scale();
      this.bubble(p.x, p.y, p.r + wob, colorOf(p.color), 1, sx, sy);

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
