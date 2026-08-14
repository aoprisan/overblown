# Tuning log

PLAN.md Phase 3 is a feel pass. It has two halves, and only one of them has
been done.

## What changed

All of it is **render- and audio-side**, fed by sim events and advanced with
real frame time. None of it touches `src/sim/`, so runs stay deterministic and
recorded replays still reproduce exactly — verified after every change.

### Juice (`src/fx.ts`)
- **Absorb squash/stretch.** Each absorb thumps the player bubble into an
  ellipse that springs back (cosine decay, ~0.13s). The impulse eases off as
  the combo climbs, so a long chain reads as rhythm rather than strobing.
  Drawn as an ellipse, so the collision radius the sim uses is unchanged.
- **Screen-edge glow at high combo.** A radial vignette in the player's colour,
  fully lit at a combo of 10, decaying over ~0.6s and cleared on bank or pop.
  The room warms up as the run gets hot.
- **Banking celebration scaled by multiplier.** An expanding ring, eased out,
  whose radius, width, opacity and colour all scale with closeness. A 1×
  release is a faint nudge; past 0.75 closeness it goes white and large. This
  is the payoff cue for the risk the player just took.
- **Better pop particles.** Radius now varies per particle, derived from that
  particle's own lifetime and shrinking as it ages, so a burst reads as debris
  rather than a ring of identical dots. Derived at draw time — the sim still
  stores no per-particle size.

### Sound (`src/audio.ts`)
- **Layered inflate loop.** A sawtooth an octave above the drone, silent until
  the danger threshold and fading in past it. The drone thickens as well as
  rises, so danger is audible even at a glance-free distance.
- **Bank chord.** Banking plays a major triad instead of one note, adding
  voices as closeness rises. A big bank sounds like an event rather than a
  louder small one.
- The combo pitch ladder was already in the prototype and is unchanged.

### Reduced motion
Squash and wobble are disabled and the edge glow is halved under
`prefers-reduced-motion`. The pressure ring, the audio and the haptics all
still work, so danger is never communicated by motion alone.

## What deliberately did NOT change

**The tuning constants in `src/config.ts` are still the prototype's, verbatim**
— growth acceleration, danger threshold (0.72), spawn ramp and the bank
multiplier curve.

CLAUDE.md names the prototype the authoritative spec for feel, and Phase 3's
acceptance check is "a 90s run feels tense by second 60". That is a judgement
that has to be made by a person holding a phone; it cannot be made from a
headless browser. Changing these numbers without that judgement would be
guessing, and would throw away the one reference point the project has.

So they are untouched and waiting on a play session. Two observations from
automated play that are worth checking against real hands, neither yet acted
on:

- A bot that beelines at the nearest matching bubble died to a wrong-colour
  collision every single time, at radii between 0.16 and 0.72 of the limit —
  never once to overinflation. The pressure ring is the headline mechanic, but
  collision death may be firing first for aggressive play. A bot is not a
  player, so this is a hint, not a verdict.
- Reaching the burst limit from a fresh press takes about 3.5s of pure holding,
  and the bank multiplier only starts paying at 0.55 of the limit (~2.4s). The
  window where holding is both profitable and survivable is roughly one second
  wide.

When these get tuned, record what changed and why here.
