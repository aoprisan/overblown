// Every tuning constant in the game, lifted verbatim from
// docs/prototype/overblown.html.
//
// CLAUDE.md is explicit: extract the prototype's numbers first, tune later.
// Nothing here has been "improved" — if a value looks arbitrary, it is the
// prototype's arbitrary value and it is load-bearing for feel. Phase 3 changes
// these and documents why in TUNING.md.

export const COLORS = ['#46e8d6', '#ffb648', '#ff5f9e'] as const;
export const COLOR_COUNT = 3;

/* ---------- run ---------- */
export const RUN_TIME = 90;
export const DT = 1 / 60;
/** longest frame the accumulator will swallow, so a backgrounded tab doesn't spiral */
export const MAX_FRAME = 0.1;

/* ---------- playfield ---------- */
/** burst radius as a fraction of min(view.w, view.h) */
export const MAX_R_FACTOR = 0.27;

/* ---------- ambient bubbles ---------- */
export const INITIAL_BUBBLES = 14;
export const BUBBLE_R_MIN = 11;
export const BUBBLE_R_MAX = 22;
export const BUBBLE_RISE_MIN = 14;
export const BUBBLE_RISE_MAX = 30;
export const BUBBLE_SWAY_MIN = 8;
export const BUBBLE_SWAY_MAX = 20;
export const BUBBLE_SWAY_SPEED_MIN = 0.5;
export const BUBBLE_SWAY_SPEED_MAX = 1.2;
/** spawned this far below the bottom edge, culled this far above the top */
export const SPAWN_MARGIN = 10;
export const CULL_MARGIN = 14;

/** spawn interval ramps from START to END across the run */
export const SPAWN_INTERVAL_START = 1.0;
export const SPAWN_INTERVAL_END = 0.34;

/* ---------- player bubble ---------- */
export const PLAYER_START_R = 10;
/** wrong-colour collisions are ignored for this long after pressing */
export const GRACE = 0.18;
/** exponential follow base: pos = lerp(pos, target, 1 - FOLLOW^dt) */
export const FOLLOW = 0.001;
export const GROW_MIN = 18;
export const GROW_MAX = 44;
/** seconds of holding before growth reaches GROW_MAX */
export const GROW_RAMP = 5;
/** fraction of the burst radius where danger starts (the pressure ring) */
export const DANGER_THRESHOLD = 0.72;
/** absorbing adds this fraction of the eaten bubble's radius */
export const ABSORB_GROWTH = 0.16;
export const POINTS_PER_ABSORB = 10;

/* ---------- banking ---------- */
/** closeness = clamp((r/maxR - BANK_FLOOR) / BANK_SPAN, 0, 1); mult = 1 + BANK_BONUS*closeness */
export const BANK_FLOOR = 0.55;
export const BANK_SPAN = 0.45;
export const BANK_BONUS = 2;
/** above this closeness, banking gets the celebratory triple-tap */
export const BANK_BIG = 0.75;

/* ---------- particles ---------- */
export const BURST_N_SMALL = 12;
export const BURST_N_BIG = 26;
export const BURST_SPEED_MIN = 40;
export const BURST_SPEED_SMALL = 140;
export const BURST_SPEED_BIG = 260;
export const BURST_LIFE_MIN = 0.3;
export const BURST_LIFE_MAX = 0.7;
/** particles start this fraction of the way out from the centre */
export const BURST_SPREAD = 0.6;
export const PARTICLE_DRAG = 0.96;
export const PARTICLE_R = 3;

/* ---------- screen feedback ---------- */
export const SHAKE_DECAY = 2.4;
export const SHAKE_AMP = 9;
export const FLASH_ON_POP = 0.6;
export const FLASH_DECAY = 2;
export const FLASH_ALPHA = 0.35;

/* ---------- haptics ---------- */
export const VIB_ABSORB = 8;
export const VIB_POP = 90;
export const VIB_DANGER = 12;
export const VIB_BANK_BIG = [20, 40, 20];
/** danger heartbeat interval, slow (danger 0) to fast (danger 1) */
export const PULSE_SLOW = 0.5;
export const PULSE_FAST = 0.12;

/* ---------- render ---------- */
export const MAX_DPR = 2;
export const BUBBLE_ALPHA = 0.92;
/** hex suffix for the translucent bubble interior */
export const BUBBLE_FILL_ALPHA = '22';
export const BUBBLE_LINE_FACTOR = 0.08;
export const BUBBLE_LINE_MIN = 1.5;
export const SPECULAR_X = -0.35;
export const SPECULAR_Y = -0.4;
export const SPECULAR_R = 0.16;
export const SPECULAR_ALPHA = 0.55;
export const WOBBLE_FREQ = 46;
export const WOBBLE_AMP = 0.05;
export const TREMBLE_FREQ = 60;
export const TREMBLE_AMP = 4;
export const RING_DASH = [6, 10];
export const RING_WHITE_ABOVE = 0.6;
export const BG_STOPS = [
  [0, '#0a2733'],
  [0.55, '#062029'],
  [1, '#03141c'],
] as const;
export const BG_CENTER_Y = 0.72;
export const BG_RADIUS = 0.95;

/* ---------- audio ---------- */
export const INFLATE_FREQ_BASE = 70;
export const INFLATE_FREQ_RANGE = 260;
export const INFLATE_LOWPASS = 900;
export const INFLATE_GAIN = 0.08;
export const INFLATE_ATTACK = 0.05;
export const INFLATE_RELEASE = 0.04;
export const COMBO_BASE_FREQ = 320;
export const COMBO_STEP = 1.06;
export const COMBO_CAP = 24;
export const COMBO_DUR = 0.08;
export const COMBO_VOL = 0.14;
export const BANK_FREQ_BASE = 300;
export const BANK_FREQ_RANGE = 500;
export const BANK_DUR = 0.18;
export const BANK_VOL = 0.22;
export const POP_LEN_SMALL = 0.12;
export const POP_LEN_BIG = 0.28;
export const POP_LOWPASS_SMALL = 3200;
export const POP_LOWPASS_BIG = 1400;
export const POP_GAIN_SMALL = 0.3;
export const POP_GAIN_BIG = 0.5;

/* ---------- storage ---------- */
export const BEST_KEY = 'ob-best';
