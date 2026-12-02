// The renderer: everything the player sees, drawn from the world's state and nothing else.
// Neon on deep space — bold shapes, glow on the threats, and a HUD that reads at a glance:
// lives top-left, score top-centre, wave top-right, the multiplier burning under the score.

import { COLORS, FIELD, HUSK, PLAYER, SHARD } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './world.js';

const FONT = '"Segoe UI", system-ui, sans-serif';

function text(ctx, value, x, y, size, color, align = 'center', weight = 700) {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(value, x, y);
}

function drawSky(ctx, state) {
  const gradient = ctx.createLinearGradient(0, 0, 0, FIELD.height);
  gradient.addColorStop(0, COLORS.spaceTop);
  gradient.addColorStop(1, COLORS.spaceBottom);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  // Two slow nebula washes, magenta and teal, far behind everything.
  const nebula = (x, y, r, color) => {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  };
  nebula(180 + Math.sin(state.time * 0.05) * 30, 150, 300, 'rgba(120, 40, 160, 0.16)');
  nebula(790, 420 + Math.cos(state.time * 0.04) * 24, 320, 'rgba(20, 110, 140, 0.15)');
  for (const star of state.stars) {
    const alpha = 0.35 + 0.3 * Math.sin(state.time * 2 + star.twinkle);
    ctx.globalAlpha = Math.max(0.08, alpha);
    ctx.fillStyle = '#cfe9ff';
    ctx.fillRect(star.x, star.y, star.size, star.size);
  }
  ctx.globalAlpha = 1;
  // The Lumen line the warden defends.
  const pulse = 0.55 + 0.25 * Math.sin(state.time * 3);
  ctx.strokeStyle = `rgba(64, 224, 255, ${pulse})`;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, FIELD.height - 6);
  ctx.lineTo(FIELD.width, FIELD.height - 6);
  ctx.stroke();
}

function drawShard(ctx, shard) {
  ctx.save();
  ctx.translate(shard.x, shard.y);
  ctx.rotate(shard.spin);
  ctx.shadowColor = COLORS.shard;
  ctx.shadowBlur = 12;
  ctx.fillStyle = COLORS.shard;
  const r = SHARD.radius;
  ctx.beginPath();
  ctx.moveTo(0, -r);
  ctx.lineTo(r * 0.62, 0);
  ctx.lineTo(0, r);
  ctx.lineTo(-r * 0.62, 0);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawHusk(ctx, husk) {
  const spec = HUSK[husk.kind];
  ctx.save();
  ctx.translate(husk.x, husk.y);
  ctx.shadowColor = spec.color;
  ctx.shadowBlur = 14;
  ctx.fillStyle = spec.color;
  const r = husk.radius;
  ctx.beginPath();
  if (husk.kind === 'mote') {
    ctx.arc(0, 0, r, 0, Math.PI * 2);
  } else if (husk.kind === 'weaver') {
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2 + husk.phase * 0.6;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
  } else if (husk.kind === 'diver') {
    ctx.moveTo(0, r + 3);
    ctx.lineTo(r * 0.85, -r * 0.7);
    ctx.lineTo(0, -r * 0.3);
    ctx.lineTo(-r * 0.85, -r * 0.7);
    ctx.closePath();
  } else {
    // carrier: a heavy ringed hull
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(6, 20, 12, 0.85)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.58, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#eafff2';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.24, 0, Math.PI * 2);
  }
  ctx.fill();
  ctx.restore();
  if (husk.hp > 1) {
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.fillRect(husk.x - r, husk.y - r - 9, (husk.hp / HUSK[husk.kind].hp) * r * 2, 3);
  }
  // A burning eye at the heart of every husk.
  ctx.fillStyle = '#0b0b18';
  ctx.beginPath();
  ctx.arc(husk.x, husk.y, Math.max(2.4, husk.radius * 0.26), 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(husk.x, husk.y, Math.max(1.2, husk.radius * 0.12), 0, Math.PI * 2);
  ctx.fill();
}

function drawWarden(ctx, state) {
  const { x, y } = state.player;
  if (state.player.invulnerable > 0 && Math.floor(state.time * 14) % 2 === 0 && state.overTimer <= 0) return;
  ctx.save();
  ctx.translate(x, y);
  // Engine flame, flickering with time.
  const flame = 10 + Math.sin(state.time * 34) * 3.4;
  ctx.fillStyle = 'rgba(255, 170, 60, 0.9)';
  ctx.beginPath();
  ctx.moveTo(-5, 12);
  ctx.lineTo(0, 12 + flame);
  ctx.lineTo(5, 12);
  ctx.closePath();
  ctx.fill();
  ctx.shadowColor = COLORS.warden;
  ctx.shadowBlur = 16;
  ctx.fillStyle = COLORS.warden;
  ctx.beginPath();
  ctx.moveTo(0, -16);
  ctx.lineTo(12, 10);
  ctx.lineTo(4, 6);
  ctx.lineTo(-4, 6);
  ctx.lineTo(-12, 10);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = COLORS.wardenCore;
  ctx.beginPath();
  ctx.arc(0, -2, 3.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawHud(ctx, state) {
  // Lives, top-left corner: one warden mark per remaining life.
  text(ctx, 'LIVES', 26, 24, 13, COLORS.dim, 'left', 600);
  for (let i = 0; i < state.lives; i += 1) {
    const x = 34 + i * 26;
    const y = 48;
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = COLORS.warden;
    ctx.beginPath();
    ctx.moveTo(0, -9);
    ctx.lineTo(8, 7);
    ctx.lineTo(0, 3);
    ctx.lineTo(-8, 7);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  // Score, top-centre, with the multiplier burning beneath it.
  text(ctx, 'SCORE', FIELD.width / 2, 22, 13, COLORS.dim, 'center', 600);
  text(ctx, String(state.score).padStart(6, '0'), FIELD.width / 2, 48, 30, COLORS.text);
  if (state.multiplier > 1) {
    text(ctx, `×${state.multiplier} MULTIPLIER`, FIELD.width / 2, 76, 15, COLORS.shard);
  }
  // Wave, top-right corner.
  text(ctx, 'WAVE', FIELD.width - 26, 24, 13, COLORS.dim, 'right', 600);
  text(ctx, String(Math.max(1, state.wave)).padStart(2, '0'), FIELD.width - 26, 48, 30, COLORS.text, 'right');
  if (state.best > 0) text(ctx, `BEST ${state.best}`, FIELD.width - 26, 76, 12, COLORS.dim, 'right', 600);
}

function drawTitle(ctx, state) {
  ctx.fillStyle = 'rgba(4, 5, 16, 0.45)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.save();
  ctx.shadowColor = COLORS.warden;
  ctx.shadowBlur = 30;
  text(ctx, 'LUMENFALL', FIELD.width / 2, 168, 84, COLORS.text);
  ctx.restore();
  text(ctx, 'The husks are falling. Hold the Lumen line.', FIELD.width / 2, 224, 20, COLORS.shard, 'center', 600);
  text(ctx, 'STEER  ← → ↑ ↓  or  WASD  or  MOUSE', FIELD.width / 2, 300, 17, COLORS.text, 'center', 600);
  text(ctx, 'FIRE  SPACE  or  HOLD MOUSE BUTTON', FIELD.width / 2, 330, 17, COLORS.text, 'center', 600);
  text(ctx, 'Catch lumen shards to raise your multiplier — graze husks for risk pay.', FIELD.width / 2, 372, 15, COLORS.dim, 'center', 500);
  text(ctx, 'A husk that crosses the line breaks your multiplier. One that touches you costs a life.', FIELD.width / 2, 396, 15, COLORS.dim, 'center', 500);
  const blink = Math.floor(state.time * 1.6) % 2 === 0;
  if (blink) text(ctx, 'PRESS ENTER OR CLICK TO PLAY', FIELD.width / 2, 462, 22, COLORS.warden);
  text(ctx, 'P pause · M mute · R instant restart', FIELD.width / 2, 540, 13, COLORS.dim, 'center', 500);
}

function drawOver(ctx, state) {
  ctx.fillStyle = 'rgba(10, 3, 10, 0.62)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.save();
  ctx.shadowColor = COLORS.danger;
  ctx.shadowBlur = 26;
  text(ctx, 'GAME OVER', FIELD.width / 2, 190, 64, '#ffd7de');
  ctx.restore();
  text(ctx, 'The line went dark on wave ' + Math.max(1, state.wave) + '.', FIELD.width / 2, 244, 17, COLORS.dim, 'center', 500);
  text(ctx, 'FINAL SCORE', FIELD.width / 2, 308, 14, COLORS.dim, 'center', 600);
  text(ctx, String(state.finalScore).padStart(6, '0'), FIELD.width / 2, 344, 44, COLORS.text);
  text(ctx, `BEST ${Math.max(state.best, state.finalScore)}`, FIELD.width / 2, 386, 16, COLORS.shard, 'center', 600);
  const blink = Math.floor(state.time * 1.6) % 2 === 0;
  if (blink) text(ctx, 'PRESS R OR CLICK — INSTANT RESTART', FIELD.width / 2, 452, 20, COLORS.warden);
}

/** Draw one frame of the world: sky, shards, husks, warden, fire, words, then the screen's face. */
export function drawFrame(ctx, state) {
  ctx.save();
  if (state.shake > 0.2) {
    ctx.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
  }
  drawSky(ctx, state);
  for (const shard of state.shards) drawShard(ctx, shard);
  for (const husk of state.husks) drawHusk(ctx, husk);
  if (state.screen !== SCREEN_TITLE) drawWarden(ctx, state);
  ctx.fillStyle = COLORS.bullet;
  for (const bullet of state.bullets) {
    ctx.save();
    ctx.shadowColor = COLORS.bullet;
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.ellipse(bullet.x, bullet.y, 3, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  for (const p of state.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
  }
  ctx.globalAlpha = 1;
  for (const f of state.floaters) {
    ctx.globalAlpha = Math.min(1, f.life * 1.6);
    text(ctx, f.text, f.x, f.y, 14, f.color);
  }
  ctx.globalAlpha = 1;
  if (state.flash > 0) {
    ctx.fillStyle = `rgba(255, 60, 90, ${state.flash * 0.35})`;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  }
  ctx.restore();

  if (state.screen === SCREEN_PLAY || state.screen === SCREEN_OVER) drawHud(ctx, state);
  if (state.screen === SCREEN_PLAY && state.banner > 0 && state.overTimer <= 0) {
    ctx.globalAlpha = Math.min(1, state.banner);
    text(ctx, state.bannerText, FIELD.width / 2, 150, 40, COLORS.text);
    ctx.globalAlpha = 1;
  }
  if (state.screen === SCREEN_TITLE) drawTitle(ctx, state);
  if (state.screen === SCREEN_OVER) drawOver(ctx, state);
}

export { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE };
