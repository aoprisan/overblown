# Overblown

One-gesture risk/reward bubble game. Mobile-first browser PWA, deployed to GitHub Pages.

## The game in one paragraph

Press and hold anywhere: a bubble grows under your finger, taking the color of the
nearest ambient bubble. Drag to hunt same-colored bubbles — absorbing them builds a
combo and pending points. Touch a wrong color or grow past the pressure ring and it
bursts, wiping pending. Release to bank: the closer to the burst limit you release,
the bigger the multiplier (1x–3x). 90-second runs on a daily-seeded board.

## Design pillars (do not violate)

1. **One gesture.** Press, drag, release. No buttons during play, ever.
2. **The tension is physical.** Haptics, wobble, and rising pitch communicate danger —
   not UI text or warning banners.
3. **Skill, not RNG.** The pop is always the player's fault. No random burst points —
   we are explicitly NOT a crash-gambling game. No multiplier-style casino aesthetics.
4. **Deterministic sim.** `(state, inputs) -> state`, seeded PRNG (mulberry32), fixed
   60 Hz timestep. Replays are input logs. This is load-bearing for daily boards,
   ghost replays, and future lockstep multiplayer.

## Reference prototype

`docs/prototype/overblown.html` is a working single-file prototype of the full loop.
Treat it as the authoritative spec for feel and mechanics. Port it, don't reinvent it.
All tuning constants live there (growth curve, danger threshold 0.72, spawn ramp,
bank multiplier curve) — extract them into `src/config.ts` verbatim first, tune later.

## Stack & conventions

- TypeScript, strict mode. No framework. Canvas2D (WebGL only if profiling demands it).
- esbuild bundles `src/main.ts` -> `dist/`. `public/` is copied as-is.
- Sim code is pure and side-effect free: no DOM, no Date.now, no Math.random inside
  `src/sim/`. All randomness through the injected seeded RNG; all time through dt.
- Rendering, audio, haptics, and input live outside `src/sim/` and consume its state.
- Pointer Events only (no touch/mouse duplication). `touch-action: none` on canvas.
- localStorage for scores/settings. No backend, no analytics, no network calls.
- PWA: `public/manifest.webmanifest` + `public/sw.js`, cache-first with versioned
  cache name bumped on every deploy.

## Commands

- `just dev` — build + serve locally with watch
- `just check` — typecheck + build (run before considering any task done)
- `just build` — production bundle into dist/
- `just preview` — serve the production build locally
- `just icons` — regenerate the PWA icon set into public/
- `just deploy` — push main; GitHub Actions publishes dist/ to Pages

Every recipe just calls the matching `npm run` script, so the project also
works without `just` installed. Deploys are CI-only: pushing to `main` runs
`.github/workflows/deploy.yml`, which gates on `npm run check` before
publishing. The site is served from a subdirectory (`/overblown/`), so every
asset path in `public/` must stay relative.

## Definition of done for any task

- `just check` passes clean
- Works with touch on a narrow viewport (test at 390x844)
- Sim purity preserved (grep for Math.random/Date.now in src/sim/ must be empty)
- No new dependencies without asking

## Roadmap

See PLAN.md. Work through phases in order; each phase must be playable before the next.
