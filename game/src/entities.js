// Entities: every moving thing in Lumen Harvest. The Player flies with
// acceleration and drag so steering feels weighty but responsive. Enemies each
// have one readable behaviour: Shards drift at you, Darters telegraph then
// lunge, Splitters burst into Minis, Weavers sine across the arena and shoot,
// and the Warden is a slow elite with a health bar and radial bursts.

import { ENEMY_STATS, PLAYER_RADIUS } from './config.js';

export class Player {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.radius = PLAYER_RADIUS;
    this.angle = -Math.PI / 2;
    this.fireCooldown = 0;
    this.invuln = 0;
    this.shield = false;
    this.spreadTimer = 0;
    this.overdriveTimer = 0;
    this.trail = [];
  }

  steer(move, accel, maxSpeed, drag, dt) {
    this.vx += move.x * accel * dt;
    this.vy += move.y * accel * dt;
    const damp = Math.exp(-drag * dt);
    this.vx *= damp;
    this.vy *= damp;
    const speed = Math.hypot(this.vx, this.vy);
    if (speed > maxSpeed) {
      this.vx = (this.vx / speed) * maxSpeed;
      this.vy = (this.vy / speed) * maxSpeed;
    }
    this.x += this.vx * dt;
    this.y += this.vy * dt;
  }

  aimAt(x, y) {
    this.angle = Math.atan2(y - this.y, x - this.x);
  }

  recordTrail() {
    this.trail.push({ x: this.x, y: this.y });
    if (this.trail.length > 14) this.trail.shift();
  }

  get spreadActive() {
    return this.spreadTimer > 0;
  }

  get overdriveActive() {
    return this.overdriveTimer > 0;
  }
}

export class Enemy {
  constructor(kind, x, y, wave) {
    const stats = ENEMY_STATS[kind];
    this.kind = kind;
    this.x = x;
    this.y = y;
    this.radius = stats.radius;
    this.hp = stats.hp + (kind === 'warden' ? Math.floor(wave / 5) * 8 : 0);
    this.maxHp = this.hp;
    this.speed = stats.speed * (1 + Math.min(0.6, wave * 0.03));
    this.score = stats.score;
    this.color = stats.color;
    this.angle = 0;
    this.age = 0;
    this.phase = Math.random() * Math.PI * 2;
    this.state = 'chase';
    this.stateTimer = 0;
    this.shootTimer = 2 + Math.random() * 2;
    this.grazed = false;
    this.vx = 0;
    this.vy = 0;
    this.burstTimer = 3;
  }

  update(dt, player, rng, spawnBullet) {
    this.age += dt;
    const dx = player.x - this.x;
    const dy = player.y - this.y;
    const dist = Math.hypot(dx, dy) || 1;
    const nx = dx / dist;
    const ny = dy / dist;

    if (this.kind === 'shard' || this.kind === 'mini') {
      this.vx = nx * this.speed;
      this.vy = ny * this.speed;
      this.angle += dt * 1.5;
    } else if (this.kind === 'darter') {
      this.updateDarter(dt, nx, ny, dist);
    } else if (this.kind === 'splitter') {
      this.vx = nx * this.speed;
      this.vy = ny * this.speed;
      this.angle += dt * 0.8;
    } else if (this.kind === 'weaver') {
      const strafe = Math.sin(this.age * 2.4 + this.phase);
      this.vx = nx * this.speed + -ny * strafe * 140;
      this.vy = ny * this.speed + nx * strafe * 140;
      this.angle = Math.atan2(this.vy, this.vx);
      this.shootTimer -= dt;
      if (this.shootTimer <= 0 && dist < 520) {
        this.shootTimer = 2.4;
        spawnBullet(this.x, this.y, nx, ny, 170);
      }
    } else if (this.kind === 'warden') {
      this.vx = nx * this.speed;
      this.vy = ny * this.speed;
      this.angle += dt * 0.5;
      this.burstTimer -= dt;
      if (this.burstTimer <= 0) {
        this.burstTimer = 3.2;
        for (let i = 0; i < 10; i++) {
          const a = (i / 10) * Math.PI * 2 + this.age;
          spawnBullet(this.x, this.y, Math.cos(a), Math.sin(a), 150);
        }
      }
    }
    this.x += this.vx * dt;
    this.y += this.vy * dt;
  }

  updateDarter(dt, nx, ny, dist) {
    this.stateTimer -= dt;
    if (this.state === 'chase') {
      this.vx = nx * this.speed;
      this.vy = ny * this.speed;
      this.angle = Math.atan2(ny, nx);
      if (dist < 260 && this.stateTimer <= 0) {
        this.state = 'telegraph';
        this.stateTimer = 0.45;
        this.vx = 0;
        this.vy = 0;
      }
    } else if (this.state === 'telegraph') {
      this.vx = 0;
      this.vy = 0;
      this.angle = Math.atan2(ny, nx);
      if (this.stateTimer <= 0) {
        this.state = 'lunge';
        this.stateTimer = 0.5;
        this.vx = nx * 640;
        this.vy = ny * 640;
      }
    } else {
      if (this.stateTimer <= 0) {
        this.state = 'chase';
        this.stateTimer = 1.2;
      }
    }
  }
}

export class Bullet {
  constructor(x, y, vx, vy, friendly) {
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.vy = vy;
    this.radius = friendly ? 5 : 7;
    this.friendly = friendly;
    this.age = 0;
  }

  update(dt) {
    this.age += dt;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
  }

  get outOfArena() {
    return this.x < -40 || this.x > 1320 || this.y < -40 || this.y > 760;
  }
}

export class Particle {
  constructor(x, y, vx, vy, color, size, life) {
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.vy = vy;
    this.color = color;
    this.size = size;
    this.life = life;
    this.maxLife = life;
  }

  update(dt) {
    this.life -= dt;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.vx *= Math.exp(-2.5 * dt);
    this.vy *= Math.exp(-2.5 * dt);
  }

  get alive() {
    return this.life > 0;
  }
}

export class FloatingText {
  constructor(x, y, text, color, size) {
    this.x = x;
    this.y = y;
    this.text = text;
    this.color = color;
    this.size = size;
    this.life = 1.1;
  }

  update(dt) {
    this.life -= dt;
    this.y -= 42 * dt;
  }

  get alive() {
    return this.life > 0;
  }
}

export class Pickup {
  constructor(kind, x, y) {
    this.kind = kind;
    this.x = x;
    this.y = y;
    this.radius = 13;
    this.age = 0;
    this.vx = (Math.random() - 0.5) * 40;
    this.vy = (Math.random() - 0.5) * 40;
    this.life = 9;
  }

  update(dt) {
    this.age += dt;
    this.life -= dt;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.vx *= Math.exp(-1.5 * dt);
    this.vy *= Math.exp(-1.5 * dt);
  }

  get alive() {
    return this.life > 0;
  }
}

export function burstParticles(list, x, y, color, count, speed, rng) {
  for (let i = 0; i < count; i++) {
    const a = rng() * Math.PI * 2;
    const s = speed * (0.3 + rng() * 0.7);
    list.push(new Particle(x, y, Math.cos(a) * s, Math.sin(a) * s, color, 2 + rng() * 4, 0.4 + rng() * 0.5));
  }
}
