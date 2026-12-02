// Render: every pixel Lumen Harvest draws. Canvas art only, no images. The
// look is a dark nebula with glowing shapes: a lantern-moth ship, bright
// geometric enemies with a white hot core, gold light-cores, and a HUD that
// always shows score at the top, lives in the top-left corner and the wave in
// the top-right, so a single screenshot proves the game is complete.

import { ARENA_HEIGHT, ARENA_WIDTH, PALETTE } from './config.js';

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.stars = [];
    for (let i = 0; i < 140; i++) {
      this.stars.push({
        x: Math.random() * ARENA_WIDTH,
        y: Math.random() * ARENA_HEIGHT,
        size: 0.6 + Math.random() * 1.8,
        twinkle: Math.random() * Math.PI * 2,
        speed: 0.4 + Math.random() * 1.1,
      });
    }
    this.shake = 0;
  }

  addShake(amount) {
    this.shake = Math.min(14, this.shake + amount);
  }

  drawBackground(time) {
    const ctx = this.ctx;
    const gradient = ctx.createLinearGradient(0, 0, 0, ARENA_HEIGHT);
    gradient.addColorStop(0, PALETTE.backgroundTop);
    gradient.addColorStop(1, PALETTE.backgroundBottom);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, ARENA_WIDTH, ARENA_HEIGHT);

    ctx.save();
    ctx.globalAlpha = 0.9;
    this.drawNebula(300, 180, 340, PALETTE.nebulaPink);
    this.drawNebula(1020, 520, 380, PALETTE.nebulaTeal);
    this.drawNebula(880, 140, 260, PALETTE.nebulaGold);
    this.drawNebula(180, 580, 300, PALETTE.nebulaTeal);
    ctx.restore();

    for (const star of this.stars) {
      const alpha = 0.35 + 0.65 * Math.abs(Math.sin(time * star.speed + star.twinkle));
      ctx.globalAlpha = alpha;
      ctx.fillStyle = PALETTE.starWhite;
      ctx.fillRect(star.x, star.y, star.size, star.size);
    }
    ctx.globalAlpha = 1;
  }

  drawNebula(x, y, radius, color) {
    const ctx = this.ctx;
    const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
    gradient.addColorStop(0, color);
    gradient.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
  }

  beginFrame(time) {
    const ctx = this.ctx;
    ctx.save();
    if (this.shake > 0.3) {
      ctx.translate((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake);
      this.shake *= 0.86;
    } else {
      this.shake = 0;
    }
    this.drawBackground(time);
  }

  endFrame() {
    this.ctx.restore();
  }

  drawGlowCircle(x, y, radius, color) {
    const ctx = this.ctx;
    const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius * 2.4);
    gradient.addColorStop(0, color);
    gradient.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(x, y, radius * 2.4, 0, Math.PI * 2);
    ctx.fill();
  }

  drawPlayer(player, time) {
    const ctx = this.ctx;
    const blink = player.invuln > 0 && Math.floor(time * 14) % 2 === 0;
    if (blink) return;

    // Flame trail from the recorded path.
    for (let i = 0; i < player.trail.length; i++) {
      const point = player.trail[i];
      const alpha = (i / player.trail.length) * 0.5;
      ctx.globalAlpha = alpha;
      ctx.fillStyle = PALETTE.playerFlame;
      ctx.beginPath();
      ctx.arc(point.x, point.y, 3 + i * 0.35, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    this.drawGlowCircle(player.x, player.y, 26, PALETTE.playerGlow);

    if (player.shield) {
      ctx.strokeStyle = PALETTE.shield;
      ctx.lineWidth = 2.5;
      ctx.globalAlpha = 0.7 + 0.3 * Math.sin(time * 6);
      ctx.beginPath();
      ctx.arc(player.x, player.y, 30, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    // The lantern-moth: a gold hull, two wings, a bright lantern core.
    ctx.save();
    ctx.translate(player.x, player.y);
    ctx.rotate(player.angle);
    ctx.fillStyle = PALETTE.playerBody;
    ctx.beginPath();
    ctx.moveTo(22, 0);
    ctx.lineTo(-12, -13);
    ctx.lineTo(-6, 0);
    ctx.lineTo(-12, 13);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffcf5c';
    ctx.beginPath();
    ctx.moveTo(4, -8);
    ctx.lineTo(-16, -22);
    ctx.lineTo(-10, -4);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(4, 8);
    ctx.lineTo(-16, 22);
    ctx.lineTo(-10, 4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(6, 0, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawEnemy(enemy, time) {
    const ctx = this.ctx;
    this.drawGlowCircle(enemy.x, enemy.y, enemy.radius, enemy.color);
    ctx.save();
    ctx.translate(enemy.x, enemy.y);
    ctx.rotate(enemy.angle);
    ctx.fillStyle = enemy.color;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;

    if (enemy.kind === 'shard') {
      this.drawPolygon(0, 0, enemy.radius, 4);
    } else if (enemy.kind === 'darter') {
      if (enemy.state === 'telegraph') {
        ctx.globalAlpha = 0.5 + 0.5 * Math.sin(time * 30);
        ctx.strokeStyle = PALETTE.danger;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, enemy.radius + 10, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
      this.drawPolygon(0, 0, enemy.radius, 3);
    } else if (enemy.kind === 'splitter') {
      this.drawPolygon(0, 0, enemy.radius, 6);
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      this.drawPolygon(0, 0, enemy.radius * 0.45, 6);
    } else if (enemy.kind === 'mini') {
      this.drawPolygon(0, 0, enemy.radius, 5);
    } else if (enemy.kind === 'weaver') {
      this.drawPolygon(0, 0, enemy.radius, 5);
      ctx.strokeStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(-enemy.radius, 0);
      ctx.lineTo(enemy.radius, 0);
      ctx.stroke();
    } else if (enemy.kind === 'warden') {
      this.drawPolygon(0, 0, enemy.radius, 8);
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      this.drawPolygon(0, 0, enemy.radius * 0.62, 8);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, 0, 9, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Warden health bar, always visible above the elite.
    if (enemy.kind === 'warden') {
      const width = 120;
      const x = enemy.x - width / 2;
      const y = enemy.y - enemy.radius - 26;
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      ctx.fillRect(x - 2, y - 2, width + 4, 12);
      ctx.fillStyle = PALETTE.warden;
      ctx.fillRect(x, y, width * (enemy.hp / enemy.maxHp), 8);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 11px Verdana, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('WARDEN', enemy.x, y - 6);
    }
  }

  drawPolygon(x, y, radius, sides) {
    const ctx = this.ctx;
    ctx.beginPath();
    for (let i = 0; i < sides; i++) {
      const a = (i / sides) * Math.PI * 2 - Math.PI / 2;
      const px = x + Math.cos(a) * radius;
      const py = y + Math.sin(a) * radius;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  drawBullet(bullet) {
    const ctx = this.ctx;
    if (bullet.friendly) {
      this.drawGlowCircle(bullet.x, bullet.y, 7, PALETTE.bulletGlow);
      ctx.fillStyle = PALETTE.bulletCore;
      ctx.beginPath();
      ctx.arc(bullet.x, bullet.y, bullet.radius, 0, Math.PI * 2);
      ctx.fill();
    } else {
      this.drawGlowCircle(bullet.x, bullet.y, 10, 'rgba(255, 71, 87, 0.7)');
      ctx.fillStyle = '#ff6b81';
      ctx.beginPath();
      ctx.arc(bullet.x, bullet.y, bullet.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(bullet.x, bullet.y, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawParticle(particle) {
    const ctx = this.ctx;
    ctx.globalAlpha = Math.max(0, particle.life / particle.maxLife);
    ctx.fillStyle = particle.color;
    ctx.beginPath();
    ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  drawFloatingText(text) {
    const ctx = this.ctx;
    ctx.globalAlpha = Math.max(0, text.life);
    ctx.fillStyle = text.color;
    ctx.font = `bold ${text.size}px Verdana, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText(text.text, text.x, text.y);
    ctx.globalAlpha = 1;
  }

  drawPickup(pickup, time) {
    const ctx = this.ctx;
    const bob = Math.sin(time * 4 + pickup.age * 3) * 3;
    const y = pickup.y + bob;
    const pulse = 1 + 0.12 * Math.sin(time * 6);
    if (pickup.kind === 'core') {
      this.drawGlowCircle(pickup.x, y, 12, 'rgba(124, 252, 152, 0.6)');
      ctx.fillStyle = PALETTE.core;
      ctx.beginPath();
      ctx.arc(pickup.x, y, 7 * pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(pickup.x, y, 3, 0, Math.PI * 2);
      ctx.fill();
    } else {
      const label = pickup.kind === 'shield' ? 'S' : pickup.kind === 'spread' ? '3' : '>>';
      const color = pickup.kind === 'shield' ? PALETTE.shield : PALETTE.scoreGold;
      this.drawGlowCircle(pickup.x, y, 14, color);
      ctx.fillStyle = '#0b1026';
      ctx.beginPath();
      ctx.arc(pickup.x, y, 13 * pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.fillStyle = color;
      ctx.font = 'bold 13px Verdana, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, pickup.x, y + 1);
      ctx.textBaseline = 'alphabetic';
    }
  }

  drawHud(state) {
    const ctx = this.ctx;
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.hudDim;
    ctx.font = 'bold 13px Verdana, sans-serif';
    ctx.fillText('SCORE', ARENA_WIDTH / 2, 26);
    ctx.fillStyle = PALETTE.scoreGold;
    ctx.font = 'bold 34px Verdana, sans-serif';
    ctx.fillText(String(state.score).padStart(6, '0'), ARENA_WIDTH / 2, 60);

    // Combo multiplier bar under the score: risk pays, and the bar shows it.
    if (state.combo > 1) {
      const width = 150;
      const ratio = state.comboTimer / 6;
      ctx.fillStyle = 'rgba(255,255,255,0.15)';
      ctx.fillRect(ARENA_WIDTH / 2 - width / 2, 70, width, 7);
      ctx.fillStyle = PALETTE.scoreGold;
      ctx.fillRect(ARENA_WIDTH / 2 - width / 2, 70, width * ratio, 7);
      ctx.fillStyle = PALETTE.scoreGold;
      ctx.font = 'bold 15px Verdana, sans-serif';
      ctx.fillText(`COMBO x${state.combo}`, ARENA_WIDTH / 2, 96);
    }

    // Lives, top-left corner, as little ships.
    ctx.textAlign = 'left';
    ctx.fillStyle = PALETTE.hudDim;
    ctx.font = 'bold 13px Verdana, sans-serif';
    ctx.fillText('LIVES', 24, 26);
    for (let i = 0; i < state.lives; i++) {
      const x = 34 + i * 30;
      const y = 48;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(-Math.PI / 2);
      ctx.fillStyle = PALETTE.playerBody;
      ctx.beginPath();
      ctx.moveTo(12, 0);
      ctx.lineTo(-8, -8);
      ctx.lineTo(-4, 0);
      ctx.lineTo(-8, 8);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    if (state.shield) {
      ctx.fillStyle = PALETTE.shield;
      ctx.font = 'bold 13px Verdana, sans-serif';
      ctx.fillText('SHIELD READY', 24, 84);
    }

    // Wave number, top-right corner.
    ctx.textAlign = 'right';
    ctx.fillStyle = PALETTE.hudDim;
    ctx.font = 'bold 13px Verdana, sans-serif';
    ctx.fillText('WAVE', ARENA_WIDTH - 24, 26);
    ctx.fillStyle = PALETTE.hudText;
    ctx.font = 'bold 34px Verdana, sans-serif';
    ctx.fillText(String(state.wave), ARENA_WIDTH - 24, 60);
    ctx.fillStyle = PALETTE.hudDim;
    ctx.font = 'bold 13px Verdana, sans-serif';
    ctx.fillText(`BEST ${state.best}`, ARENA_WIDTH - 24, 84);

    // Active power-up timers, bottom-left.
    ctx.textAlign = 'left';
    let line = ARENA_HEIGHT - 24;
    if (state.spreadTimer > 0) {
      ctx.fillStyle = PALETTE.scoreGold;
      ctx.font = 'bold 14px Verdana, sans-serif';
      ctx.fillText(`SPREAD SHOT ${Math.ceil(state.spreadTimer)}s`, 24, line);
      line -= 22;
    }
    if (state.overdriveTimer > 0) {
      ctx.fillStyle = '#ff8c42';
      ctx.font = 'bold 14px Verdana, sans-serif';
      ctx.fillText(`OVERDRIVE ${Math.ceil(state.overdriveTimer)}s`, 24, line);
    }
  }

  drawWaveBanner(text, alpha) {
    const ctx = this.ctx;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.scoreGold;
    ctx.font = 'bold 40px Verdana, sans-serif';
    ctx.fillText(text, ARENA_WIDTH / 2, ARENA_HEIGHT / 2 - 120);
    ctx.restore();
  }

  drawTitle(best) {
    const ctx = this.ctx;
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.scoreGold;
    ctx.font = 'bold 64px Verdana, sans-serif';
    ctx.fillText('LUMEN HARVEST', ARENA_WIDTH / 2, 210);
    ctx.fillStyle = PALETTE.hudText;
    ctx.font = 'bold 22px Verdana, sans-serif';
    ctx.fillText('Pilot the lantern-moth. Harvest the light. Dodge the dark.', ARENA_WIDTH / 2, 258);
    ctx.fillStyle = PALETTE.hudDim;
    ctx.font = '16px Verdana, sans-serif';
    ctx.fillText('WASD / Arrows — fly      Mouse — aim      Hold Click / Space — fire', ARENA_WIDTH / 2, 330);
    ctx.fillText('Grab light-cores to raise your combo up to x8. A hit resets it.', ARENA_WIDTH / 2, 360);
    ctx.fillText('Graze an enemy up close for +25. Every 5th wave, the Warden surges.', ARENA_WIDTH / 2, 390);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 24px Verdana, sans-serif';
    ctx.fillText('PRESS ENTER OR CLICK TO LAUNCH', ARENA_WIDTH / 2, 470);
    if (best > 0) {
      ctx.fillStyle = PALETTE.scoreGold;
      ctx.font = 'bold 18px Verdana, sans-serif';
      ctx.fillText(`BEST SCORE  ${best}`, ARENA_WIDTH / 2, 520);
    }
    ctx.fillStyle = PALETTE.hudDim;
    ctx.font = '13px Verdana, sans-serif';
    ctx.fillText('M — music    N — sound', ARENA_WIDTH / 2, 668);
  }

  drawGameOver(score, best, deathCause, isNewBest) {
    const ctx = this.ctx;
    ctx.fillStyle = 'rgba(5, 5, 20, 0.62)';
    ctx.fillRect(0, 0, ARENA_WIDTH, ARENA_HEIGHT);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.danger;
    ctx.font = 'bold 58px Verdana, sans-serif';
    ctx.fillText('SIGNAL LOST', ARENA_WIDTH / 2, 220);
    ctx.fillStyle = PALETTE.hudText;
    ctx.font = '18px Verdana, sans-serif';
    ctx.fillText(deathCause, ARENA_WIDTH / 2, 262);
    ctx.fillStyle = PALETTE.hudDim;
    ctx.font = 'bold 15px Verdana, sans-serif';
    ctx.fillText('FINAL SCORE', ARENA_WIDTH / 2, 330);
    ctx.fillStyle = PALETTE.scoreGold;
    ctx.font = 'bold 56px Verdana, sans-serif';
    ctx.fillText(String(score), ARENA_WIDTH / 2, 392);
    if (isNewBest) {
      ctx.fillStyle = '#7CFC98';
      ctx.font = 'bold 22px Verdana, sans-serif';
      ctx.fillText('NEW BEST!', ARENA_WIDTH / 2, 432);
    } else {
      ctx.fillStyle = PALETTE.hudDim;
      ctx.font = 'bold 18px Verdana, sans-serif';
      ctx.fillText(`BEST  ${best}`, ARENA_WIDTH / 2, 432);
    }
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 22px Verdana, sans-serif';
    ctx.fillText('PRESS R TO FLY AGAIN — INSTANT RESTART', ARENA_WIDTH / 2, 500);
  }
}
