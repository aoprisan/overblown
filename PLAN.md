# Overblown — build plan

Each phase ends playable. Don't start a phase until the previous one passes its checks.

## Phase 1 — Port the prototype into the TS structure
- Extract all constants from docs/prototype/overblown.html into src/config.ts
- src/sim/: state types, mulberry32 RNG, bubble field, player bubble, collisions,
  scoring, timer. Pure functions, fixed dt.
- src/render.ts (canvas), src/audio.ts, src/haptics.ts, src/input.ts, src/main.ts
  (loop with accumulator + interpolation), src/hud.ts (DOM overlays)
- Check: plays identically to the prototype on mobile; `just check` clean.

## Phase 2 — PWA shell
- manifest.webmanifest (name, icons, standalone, portrait, theme #03141c)
- Generate icon set from a single SVG source (script in tools/)
- sw.js: cache-first, versioned cache, offline-complete
- Check: installable on Android + iOS, fully offline after first load, Lighthouse PWA pass.

## Phase 3 — Feel pass
- Tune: growth acceleration, danger threshold, spawn ramp, bank multiplier curve
- Juice: banking celebration scaled by multiplier, absorb squash/stretch,
  screen-edge glow at high combo, better pop particles
- Sound: layered inflate loop, combo pitch ladder, bank chord
- Check: a 90s run feels tense by second 60; document tuning changes in TUNING.md.

## Phase 4 — Retention loop
- Daily board (already seeded by date) + "share score" (canvas screenshot + Web Share API)
- Local stats: best, streak, runs played
- Ghost replay of your own best run on the daily board (input log in localStorage)
- Check: replay is bit-identical (assert final score matches recorded score).

## Phase 5 — Onboarding & polish
- First-run: 20-second guided hold (no timer) teaching absorb -> danger -> bank
- Settings drawer: sound, haptics, reduced motion, reset
- Pause on visibilitychange, safe-area handling, landscape lock message

## Parked (do not build yet)
- Multiplayer shared boards (lockstep — sim is already deterministic for this)
- Power-up bubbles, alternate modes, meta-progression
