// The world: LUMENFALL's rules and nothing else — no drawing, no sound, no clock of its own.
// Husks fall from the dark toward the Lumen line; the warden shoots them down, catches the
// lumen shards they drop to raise its multiplier, and grazes them for risk pay. A husk that
// touches the warden costs a life; one that crosses the line breaks the multiplier.

import { FIELD, GRAZE, HUSK, PLAYER, SHARD, WAVE } from './config.js';
import { createRandom, range } from './random.js';
import { firingOf, steerOf } from './input.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

/** Event names the shell turns into sound: the world reports, it never plays. */
export const EV = {
  SHOOT: 'shoot', HIT: 'hit', EXPLODE: 'explode', BIG_EXPLODE: 'bigExplode',
  PICKUP: 'pickup', STEP_UP: 'stepUp', GRAZE: 'graze', HURT: 'hurt',
  BREACH: 'breach', WAVE: 'wave', OVER: 'over',
};

/** Which husks a wave is made of: divers join at wave 2, carriers at wave 3, shares shifting up. */
function kindForWave(next, wave) {
  const roll = next();
  const carrierShare = wave >= 3 ? 0.07 + wave * 0.004 : 0;
  const diverShare = wave >= 2 ? 0.16 + wave * 0.008 : 0;
  const weaverShare = 0.3 + wave * 0.01;
  if (roll < carrierShare) return 'carrier';
  if (roll < carrierShare + diverShare) return 'diver';
  if (roll < carrierShare + diverShare + weaverShare) return 'weaver';
  return 'mote';
}

function makeStars(next) {
  const stars = [];
  for (let i = 0; i < 110; i += 1) {
    stars.push({ x: next() * FIELD.width, y: next() * FIELD.height, size: next() * 1.8 + 0.4, speed: 12 + next() * 30, twinkle: next() * Math.PI * 2 });
  }
  return stars;
}

/** A fresh world on the title screen, its sky already dealt from the seed. */
export function createWorld(seed) {
  const next = createRandom(seed);
  return {
    screen: SCREEN_TITLE,
    next,
    stars: makeStars(next),
    time: 0,
    score: 0,
    best: 0,
    wave: 0,
    lives: PLAYER.lives,
    multiplier: 1,
    shardStreak: 0,
    player: { x: FIELD.width / 2, y: FIELD.height - 64, cooldown: 0, invulnerable: 0 },
    bullets: [],
    husks: [],
    shards: [],
    particles: [],
    floaters: [],
    events: [],
    shake: 0,
    flash: 0,
    spawnLeft: 0,
    spawnTimer: 0,
    banner: 0,
    bannerText: '',
    overTimer: 0,
    finalScore: 0,
  };
}

/** Begin a run: score zeroed, lives full, wave one announced. */
export function startRun(state) {
  state.screen = SCREEN_PLAY;
  state.score = 0;
  state.wave = 0;
  state.lives = PLAYER.lives;
  state.multiplier = 1;
  state.shardStreak = 0;
  state.bullets = [];
  state.husks = [];
  state.shards = [];
  state.floaters = [];
  state.player.x = FIELD.width / 2;
  state.player.y = FIELD.height - 64;
  state.player.invulnerable = 0;
  beginWave(state);
}

function beginWave(state) {
  state.wave += 1;
  state.spawnLeft = WAVE.baseCount + state.wave * WAVE.countPerWave;
  state.spawnTimer = 0.4;
  state.banner = WAVE.bannerSeconds;
  state.bannerText = `WAVE ${state.wave}`;
  state.events.push(EV.WAVE);
}

function spawnHusk(state) {
  const kind = kindForWave(state.next, state.wave);
  const spec = HUSK[kind];
  const speedScale = 1 + (state.wave - 1) * WAVE.speedPerWave;
  state.husks.push({
    kind,
    x: range(state.next, 30, FIELD.width - 30),
    y: -spec.radius - 4,
    vx: 0,
    vy: spec.speed * speedScale * range(state.next, 0.85, 1.2),
    hp: spec.hp,
    radius: spec.radius,
    score: spec.score,
    phase: state.next() * Math.PI * 2,
    weave: kind === 'weaver' ? range(state.next, 52, 84) : range(state.next, 10, 26),
    grazed: false,
    diving: false,
  });
}

function burst(state, x, y, color, count, speed) {
  for (let i = 0; i < count; i += 1) {
    const angle = state.next() * Math.PI * 2;
    const v = range(state.next, speed * 0.25, speed);
    state.particles.push({
      x, y,
      vx: Math.cos(angle) * v,
      vy: Math.sin(angle) * v,
      life: range(state.next, 0.25, 0.7),
      maxLife: 0.7,
      size: range(state.next, 1.5, 3.6),
      color,
    });
  }
}

function floater(state, x, y, text, color) {
  state.floaters.push({ x, y, text, color, life: 0.9 });
}

function dropShard(state, x, y) {
  state.shards.push({ x, y, vy: SHARD.fallSpeed * range(state.next, 0.85, 1.15), spin: state.next() * Math.PI * 2 });
}

function killHusk(state, husk) {
  const gained = husk.score * state.multiplier;
  state.score += gained;
  floater(state, husk.x, husk.y, `+${gained}`, '#e8fbff');
  burst(state, husk.x, husk.y, HUSK[husk.kind].color, husk.kind === 'carrier' ? 30 : 13, husk.kind === 'carrier' ? 240 : 170);
  state.events.push(husk.kind === 'carrier' ? EV.BIG_EXPLODE : EV.EXPLODE);
  if (husk.kind === 'carrier') {
    state.shake = Math.max(state.shake, 7);
    for (let i = 0; i < 3; i += 1) dropShard(state, husk.x + range(state.next, -18, 18), husk.y + range(state.next, -8, 8));
  } else if (state.next() < SHARD.dropChance) {
    dropShard(state, husk.x, husk.y);
  }
}

function hurtPlayer(state) {
  state.lives -= 1;
  state.events.push(EV.HURT);
  state.shake = 12;
  state.flash = 0.5;
  burst(state, state.player.x, state.player.y, '#40e0ff', 26, 230);
  state.multiplier = 1;
  state.shardStreak = 0;
  if (state.lives <= 0) {
    state.finalScore = state.score;
    state.best = Math.max(state.best, state.score);
    state.overTimer = 1.1;
  } else {
    state.player.invulnerable = PLAYER.invulnerableSeconds;
  }
}

function stepPlayer(state, input, dt) {
  const player = state.player;
  const steer = steerOf(input);
  let dx = steer.x;
  let dy = steer.y;
  if (input.mouseX !== null && input.mouseX !== undefined) {
    const mx = input.mouseX - player.x;
    const my = input.mouseY - player.y;
    if (Math.abs(mx) > 4 || Math.abs(my) > 4) {
      dx = Math.max(-1, Math.min(1, mx / 26));
      dy = Math.max(-1, Math.min(1, my / 26));
    }
  }
  const length = Math.hypot(dx, dy) || 1;
  player.x = Math.max(PLAYER.radius, Math.min(FIELD.width - PLAYER.radius, player.x + (dx / length) * PLAYER.speed * dt * Math.min(1, Math.hypot(dx, dy))));
  player.y = Math.max(FIELD.height * 0.45, Math.min(FIELD.height - PLAYER.radius - 8, player.y + (dy / length) * PLAYER.speed * dt * Math.min(1, Math.hypot(dx, dy))));
  player.cooldown -= dt;
  player.invulnerable = Math.max(0, player.invulnerable - dt);
  if (firingOf(input) && player.cooldown <= 0 && state.overTimer <= 0) {
    player.cooldown = PLAYER.fireCooldown;
    state.bullets.push({ x: player.x, y: player.y - PLAYER.radius - 4, vy: -PLAYER.bulletSpeed, radius: PLAYER.bulletRadius });
    state.events.push(EV.SHOOT);
  }
}

function stepBullets(state, dt) {
  for (const bullet of state.bullets) bullet.y += bullet.vy * dt;
  state.bullets = state.bullets.filter((b) => b.y > -12);
  for (const bullet of [...state.bullets]) {
    for (const husk of [...state.husks]) {
      const d = Math.hypot(bullet.x - husk.x, bullet.y - husk.y);
      if (d < bullet.radius + husk.radius) {
        state.bullets.splice(state.bullets.indexOf(bullet), 1);
        husk.hp -= 1;
        state.events.push(EV.HIT);
        burst(state, bullet.x, bullet.y, '#aef4ff', 3, 90);
        if (husk.hp <= 0) {
          state.husks.splice(state.husks.indexOf(husk), 1);
          killHusk(state, husk);
        }
        break;
      }
    }
  }
}

function stepHusks(state, dt) {
  const player = state.player;
  for (const husk of [...state.husks]) {
    husk.phase += dt * 2.2;
    if (husk.kind === 'diver' && !husk.diving && husk.y > FIELD.height * 0.3) husk.diving = true;
    const sway = Math.cos(husk.phase) * husk.weave * (husk.kind === 'weaver' ? 1 : 0.45);
    husk.vx = sway;
    husk.x += husk.vx * dt;
    husk.y += husk.vy * (husk.diving ? 2.5 : 1) * dt;
    husk.x = Math.max(husk.radius, Math.min(FIELD.width - husk.radius, husk.x));

    const dist = Math.hypot(husk.x - player.x, husk.y - player.y);
    if (!husk.grazed && dist < GRAZE.radius && dist >= husk.radius + PLAYER.radius) {
      husk.grazed = true;
      const gained = GRAZE.score * state.multiplier;
      state.score += gained;
      floater(state, player.x, player.y - 26, `GRAZE +${gained}`, '#ffe95c');
      state.events.push(EV.GRAZE);
    }
    if (dist < husk.radius + PLAYER.radius - 2 && player.invulnerable <= 0 && state.overTimer <= 0) {
      state.husks.splice(state.husks.indexOf(husk), 1);
      burst(state, husk.x, husk.y, HUSK[husk.kind].color, 16, 190);
      hurtPlayer(state);
      continue;
    }
    if (husk.y - husk.radius > FIELD.height) {
      state.husks.splice(state.husks.indexOf(husk), 1);
      if (state.multiplier > 1) floater(state, husk.x, FIELD.height - 30, 'LINE BREACHED — MULTIPLIER LOST', '#ff5c7a');
      state.multiplier = 1;
      state.shardStreak = 0;
      state.flash = Math.max(state.flash, 0.3);
      state.events.push(EV.BREACH);
    }
  }
}

function stepShards(state, dt) {
  const player = state.player;
  for (const shard of [...state.shards]) {
    shard.spin += dt * 4;
    const d = Math.hypot(player.x - shard.x, player.y - shard.y);
    if (d < SHARD.magnetRadius) {
      shard.x += ((player.x - shard.x) / (d || 1)) * SHARD.magnetSpeed * dt;
      shard.y += ((player.y - shard.y) / (d || 1)) * SHARD.magnetSpeed * dt;
    } else {
      shard.y += shard.vy * dt;
    }
    if (d < PLAYER.radius + SHARD.radius + 4) {
      state.shards.splice(state.shards.indexOf(shard), 1);
      state.score += SHARD.score * state.multiplier;
      state.shardStreak += 1;
      state.events.push(EV.PICKUP);
      burst(state, shard.x, shard.y, '#ffe95c', 5, 80);
      if (state.shardStreak >= SHARD.perMultiplierStep && state.multiplier < SHARD.maxMultiplier) {
        state.shardStreak = 0;
        state.multiplier += 1;
        floater(state, player.x, player.y - 30, `MULTIPLIER ×${state.multiplier}`, '#ffe95c');
        state.events.push(EV.STEP_UP);
      }
    } else if (shard.y > FIELD.height + 12) {
      state.shards.splice(state.shards.indexOf(shard), 1);
    }
  }
}

function stepAmbient(state, dt) {
  for (const star of state.stars) {
    star.y += star.speed * dt;
    if (star.y > FIELD.height) { star.y = -2; star.x = state.next() * FIELD.width; }
  }
  for (const p of state.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 0.96;
    p.vy *= 0.96;
    p.life -= dt;
  }
  state.particles = state.particles.filter((p) => p.life > 0);
  for (const f of state.floaters) { f.y -= 34 * dt; f.life -= dt; }
  state.floaters = state.floaters.filter((f) => f.life > 0);
  state.shake = Math.max(0, state.shake - dt * 26);
  state.flash = Math.max(0, state.flash - dt * 1.6);
  state.banner = Math.max(0, state.banner - dt);
}

/**
 * Advance the world one step. On the title and game-over screens the sky drifts and
 * ambient husks wander for the backdrop; in play the full rules run.
 */
export function stepWorld(state, input, dt) {
  state.time += dt;
  stepAmbient(state, dt);
  if (state.screen !== SCREEN_PLAY) {
    if (state.screen === SCREEN_TITLE && state.husks.length < 5 && state.next() < dt * 0.7) spawnHusk(state);
    for (const husk of state.husks) {
      husk.phase += dt * 2.2;
      husk.x += Math.cos(husk.phase) * husk.weave * 0.45 * dt;
      husk.y += husk.vy * 0.5 * dt;
    }
    state.husks = state.husks.filter((h) => h.y < FIELD.height + 30);
    return;
  }
  if (state.overTimer > 0) {
    state.overTimer -= dt;
    stepHusks(state, dt);
    stepShards(state, dt);
    if (state.overTimer <= 0) {
      state.screen = SCREEN_OVER;
      state.events.push(EV.OVER);
    }
    return;
  }
  if (state.spawnLeft > 0) {
    state.spawnTimer -= dt;
    if (state.spawnTimer <= 0) {
      spawnHusk(state);
      state.spawnLeft -= 1;
      const gap = Math.max(WAVE.minGap, WAVE.baseGap - state.wave * WAVE.gapPerWave);
      state.spawnTimer = gap * range(state.next, 0.6, 1.25);
    }
  } else if (state.husks.length === 0) {
    state.score += WAVE.clearBonus * state.wave;
    floater(state, FIELD.width / 2, FIELD.height / 2 - 40, `WAVE CLEAR +${WAVE.clearBonus * state.wave}`, '#5cff9d');
    beginWave(state);
  }
  stepPlayer(state, input, dt);
  stepBullets(state, dt);
  stepHusks(state, dt);
  stepShards(state, dt);
}
