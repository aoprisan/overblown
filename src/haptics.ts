// Vibration, driven by sim events. Design pillar 2: the tension is physical —
// this is not decoration, it is how danger is communicated.

import * as C from './config.js';
import type { SimEvent } from './sim/index.js';

export class Haptics {
  enabled = true;

  private buzz(pattern: number | number[]): void {
    if (!this.enabled) return;
    try {
      navigator.vibrate?.(pattern);
    } catch {
      // unsupported, or blocked without a gesture — never worth failing over
    }
  }

  handle(events: readonly SimEvent[]): void {
    for (const e of events) {
      switch (e.type) {
        case 'absorb': this.buzz(C.VIB_ABSORB); break;
        case 'pop': this.buzz(C.VIB_POP); break;
        case 'danger': this.buzz(C.VIB_DANGER); break;
        case 'bank':
          if (e.closeness > C.BANK_BIG) this.buzz([...C.VIB_BANK_BIG]);
          break;
        default: break;
      }
    }
  }
}
