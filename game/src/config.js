// LUMENFALL tuning: the field, the warden craft, the falling husks and the score economy.
// Every number the game balances by lives here, so the world's rules read without magic constants.

export const FIELD = { width: 960, height: 600 };

/** The player's craft: a quick, fragile warden guarding the Lumen line at the field's foot. */
export const PLAYER = {
  radius: 13,
  speed: 440,
  lives: 3,
  fireCooldown: 0.15,
  bulletSpeed: 660,
  bulletRadius: 4,
  invulnerableSeconds: 1.6,
};

/** The four husk kinds, weakest to strongest: drift, weave, dive and carry. */
export const HUSK = {
  mote:    { radius: 11, hp: 1, speed: 82,  score: 50,  color: '#ff5c7a' },
  weaver:  { radius: 13, hp: 2, speed: 92,  score: 90,  color: '#ffb84d' },
  diver:   { radius: 10, hp: 1, speed: 64,  score: 120, color: '#c792ff' },
  carrier: { radius: 23, hp: 6, speed: 44,  score: 250, color: '#5cff9d' },
};

/** How a wave grows: a base count plus a per-wave step, a spawn gap that tightens, faster falls. */
export const WAVE = {
  baseCount: 7,
  countPerWave: 3,
  baseGap: 0.95,
  gapPerWave: 0.06,
  minGap: 0.34,
  speedPerWave: 0.07,
  bannerSeconds: 1.8,
  clearBonus: 150,
};

/** Lumen shards: caught shards feed the multiplier; a husk crossing the line breaks it. */
export const SHARD = {
  radius: 8,
  fallSpeed: 128,
  magnetRadius: 96,
  magnetSpeed: 380,
  score: 40,
  perMultiplierStep: 3,
  maxMultiplier: 8,
  dropChance: 0.28,
};

/** Grazing a husk — close enough to feel it, not close enough to die — pays for the risk. */
export const GRAZE = { radius: 36, score: 25 };

/** The palette: deep space, neon cyan for the warden, hot colours for threats. */
export const COLORS = {
  spaceTop: '#070818',
  spaceBottom: '#0d1030',
  warden: '#40e0ff',
  wardenCore: '#e8fbff',
  bullet: '#aef4ff',
  shard: '#ffe95c',
  line: '#40e0ff',
  text: '#e8fbff',
  dim: '#8fa3c8',
  danger: '#ff5c7a',
};
