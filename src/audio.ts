// WebAudio, driven entirely by sim events. Silent until the first gesture,
// because browsers refuse to start an AudioContext before one.

import * as C from './config.js';
import type { SimEvent } from './sim/index.js';

export class Audio {
  private ac: AudioContext | null = null;
  private inflateOsc: OscillatorNode | null = null;
  private inflateGain: GainNode | null = null;
  enabled = true;

  /** Call from a user gesture handler. */
  init(): void {
    if (this.ac || !this.enabled) return;
    try {
      const Ctor = window.AudioContext ?? (window as unknown as {
        webkitAudioContext?: typeof AudioContext;
      }).webkitAudioContext;
      if (!Ctor) return;
      const ac = new Ctor();
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      const lp = ac.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = C.INFLATE_LOWPASS;
      osc.type = 'triangle';
      osc.frequency.value = C.INFLATE_FREQ_BASE;
      gain.gain.value = 0;
      osc.connect(lp).connect(gain).connect(ac.destination);
      osc.start();
      this.ac = ac;
      this.inflateOsc = osc;
      this.inflateGain = gain;
    } catch {
      this.ac = null;
    }
  }

  resume(): void {
    if (this.ac?.state === 'suspended') void this.ac.resume();
  }

  private blip(freq: number, dur: number, vol: number, type: OscillatorType): void {
    const ac = this.ac;
    if (!ac) return;
    const o = ac.createOscillator();
    const g = ac.createGain();
    const t = ac.currentTime;
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    o.frequency.exponentialRampToValueAtTime(freq * 1.5, t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(ac.destination);
    o.start(t);
    o.stop(t + dur);
  }

  private pop(big: boolean): void {
    const ac = this.ac;
    if (!ac) return;
    const t = ac.currentTime;
    const len = big ? C.POP_LEN_BIG : C.POP_LEN_SMALL;
    const buf = ac.createBuffer(1, Math.floor(ac.sampleRate * len), ac.sampleRate);
    const d = buf.getChannelData(0);
    // cosmetic noise — deliberately not from the sim's RNG streams
    for (let i = 0; i < d.length; i++) {
      d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 2);
    }
    const src = ac.createBufferSource();
    const g = ac.createGain();
    const f = ac.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = big ? C.POP_LOWPASS_BIG : C.POP_LOWPASS_SMALL;
    src.buffer = buf;
    g.gain.value = big ? C.POP_GAIN_BIG : C.POP_GAIN_SMALL;
    src.connect(f).connect(g).connect(ac.destination);
    src.start(t);
  }

  /** The inflate drone rises in pitch with the bubble — the danger cue. */
  setInflate(on: boolean, frac: number): void {
    const ac = this.ac;
    if (!ac || !this.inflateGain || !this.inflateOsc) return;
    this.inflateGain.gain.setTargetAtTime(
      on ? C.INFLATE_GAIN : 0,
      ac.currentTime,
      on ? C.INFLATE_ATTACK : C.INFLATE_RELEASE
    );
    if (on) {
      this.inflateOsc.frequency.setTargetAtTime(
        C.INFLATE_FREQ_BASE + frac * C.INFLATE_FREQ_RANGE,
        ac.currentTime,
        C.INFLATE_ATTACK
      );
    }
  }

  handle(events: readonly SimEvent[]): void {
    if (!this.ac) return;
    for (const e of events) {
      switch (e.type) {
        case 'absorb':
          this.blip(
            C.COMBO_BASE_FREQ * Math.pow(C.COMBO_STEP, Math.min(e.combo, C.COMBO_CAP)),
            C.COMBO_DUR, C.COMBO_VOL, 'sine'
          );
          break;
        case 'pop':
          this.pop(true);
          break;
        case 'bank':
          this.blip(
            C.BANK_FREQ_BASE + e.closeness * C.BANK_FREQ_RANGE,
            C.BANK_DUR, C.BANK_VOL, 'triangle'
          );
          break;
        default:
          break;
      }
    }
  }
}
