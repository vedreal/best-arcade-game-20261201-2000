// Game: the state machine and the loop. States are title, playing, clearing
// (the short breath between waves) and gameover. The loop is a fixed-step
// accumulator so the game plays the same at any refresh rate, and the score
// pays for risk: kills are worth more the higher your combo, a combo grows
// only by collecting cores, a hit resets it, and a graze pays +25.

import {
  ARENA_HEIGHT,
  ARENA_WIDTH,
  COMBO_DECAY_SECONDS,
  COMBO_MAX,
  GRAZE_RADIUS,
  GRAZE_SCORE,
  KILL_SCORE,
  MINI_KILL_SCORE,
  PLAYER_ACCEL,
  PLAYER_BULLET_SPEED,
  PLAYER_DRAG,
  PLAYER_FIRE_INTERVAL,
  PLAYER_HIT_INVULN_SECONDS,
  PLAYER_MAX_SPEED,
  PLAYER_START_LIVES,
  POWERUP_OVERDRIVE_SECONDS,
  POWERUP_SPREAD_SECONDS,
  WAVE_CLEAR_BONUS_PER_WAVE,
  WARDEN_KILL_SCORE,
} from './config.js';
import { Bullet, Enemy, FloatingText, Pickup, Player, burstParticles } from './entities.js';
import { SpawnDirector, pickDropKind, waveTitle } from './waves.js';
import { makeRng } from './random.js';

const DEATH_CAUSES = {
  shard: 'A Void Shard tore through your lantern.',
  darter: 'A Darter clipped your wing at full lunge.',
  splitter: 'A Splitter burst apart on top of you.',
  mini: 'A Shardling slipped past your guard.',
  weaver: 'A Weaver shot you out of the dark.',
  warden: 'The Warden claimed your light.',
  bullet: 'An enemy orb found your hull.',
};

export class Game {
  constructor(canvas, input, sound, renderer, seed) {
    this.canvas = canvas;
    this.input = input;
    this.sound = sound;
    this.renderer = renderer;
    this.rng = makeRng(seed ?? (Date.now() % 2147483647));
    this.state = 'title';
    this.score = 0;
    this.best = 0;
    this.lives = PLAYER_START_LIVES;
    this.wave = 1;
    this.combo = 1;
    this.comboTimer = 0;
    this.player = new Player(ARENA_WIDTH / 2, ARENA_HEIGHT / 2);
    this.enemies = [];
    this.bullets = [];
    this.enemyBullets = [];
    this.particles = [];
    this.texts = [];
    this.pickups = [];
    this.director = new SpawnDirector(this.rng, ARENA_WIDTH, ARENA_HEIGHT);
    this.bannerText = '';
    this.bannerTimer = 0;
    this.clearTimer = 0;
    this.deathCause = '';
    this.isNewBest = false;
    this.time = 0;
    this.slowmo = 0;
    this.accumulator = 0;
    this.lastTimestamp = 0;
    this.raf = 0;
    try {
      this.best = Number(window.localStorage.getItem('lumen-harvest-best') ?? 0) || 0;
    } catch {
      this.best = 0;
    }
  }

  start() {
    const loop = (timestamp) => {
      this.raf = requestAnimationFrame(loop);
      const dt = Math.min(0.05, (timestamp - this.lastTimestamp) / 1000 || 0.016);
      this.lastTimestamp = timestamp;
      const scaled = this.slowmo > 0 ? dt * 0.35 : dt;
      if (this.slowmo > 0) this.slowmo -= dt;
      this.accumulator += scaled;
      const step = 1 / 120;
      let guard = 0;
      while (this.accumulator >= step && guard < 12) {
        this.update(step);
        this.accumulator -= step;
        guard++;
      }
      this.render();
      this.input.endFrame();
    };
    this.raf = requestAnimationFrame(loop);
  }

  startWave(wave) {
    this.wave = wave;
    this.state = 'playing';
    this.director.startWave(wave);
    this.bannerText = waveTitle(wave);
    this.bannerTimer = 2.4;
    if (wave % 5 === 0) this.sound.wardenAlarm();
    else this.sound.waveHorn();
  }

  launch() {
    this.score = 0;
    this.lives = PLAYER_START_LIVES;
    this.combo = 1;
    this.comboTimer = 0;
    this.player = new Player(ARENA_WIDTH / 2, ARENA_HEIGHT / 2);
    this.enemies = [];
    this.bullets = [];
    this.enemyBullets = [];
    this.particles = [];
    this.texts = [];
    this.pickups = [];
    this.isNewBest = false;
    this.state = 'playing';
    this.startWave(1);
  }

  update(dt) {
    this.time += dt;
    if (this.bannerTimer > 0) this.bannerTimer -= dt;
    this.updateParticles(dt);
    this.updateTexts(dt);

    if (this.state === 'title') {
      if (this.input.wasPressed('enter') || this.input.mouseDown) {
        this.sound.unlock();
        this.launch();
      }
      return;
    }
    if (this.state === 'gameover') {
      if (this.input.wasPressed('r') || this.input.wasPressed('enter')) {
        this.launch();
      }
      return;
    }
    if (this.state === 'clearing') {
      this.clearTimer -= dt;
      this.updatePickups(dt);
      if (this.clearTimer <= 0) this.startWave(this.wave + 1);
      return;
    }

    // Playing.
    if (this.input.wasPressed('m')) this.sound.toggleMusic();
    if (this.input.wasPressed('n')) this.sound.toggleSound();
    this.player.aimAt(this.input.aimX || this.player.x, this.input.aimY || this.player.y);
    this.player.steer(this.input.moveVector(), PLAYER_ACCEL, PLAYER_MAX_SPEED, PLAYER_DRAG, dt);
    this.player.x = Math.max(20, Math.min(ARENA_WIDTH - 20, this.player.x));
    this.player.y = Math.max(20, Math.min(ARENA_HEIGHT - 20, this.player.y));
    this.player.recordTrail();
    if (this.player.invuln > 0) this.player.invuln -= dt;
    if (this.player.spreadTimer > 0) this.player.spreadTimer -= dt;
    if (this.player.overdriveTimer > 0) this.player.overdriveTimer -= dt;

    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.combo = 1;
    }

    this.firePlayerBullets(dt);
    this.updateBullets(dt);
    this.updateEnemies(dt);
    this.updatePickups(dt);
    this.spawnDirectorTick(dt);
    this.checkCollisions();
    this.checkGraze();

    if (this.director.done && this.enemies.length === 0) {
      const bonus = WAVE_CLEAR_BONUS_PER_WAVE * this.wave;
      this.score += bonus;
      this.texts.push(new FloatingText(ARENA_WIDTH / 2, ARENA_HEIGHT / 2 - 60, `WAVE CLEAR  +${bonus}`, '#ffd166', 26));
      this.state = 'clearing';
      this.clearTimer = 2.2;
    }
  }

  firePlayerBullets(dt) {
    this.player.fireCooldown -= dt;
    if (!this.input.firing || this.player.fireCooldown > 0) return;
    const interval = this.player.overdriveActive ? PLAYER_FIRE_INTERVAL * 0.55 : PLAYER_FIRE_INTERVAL;
    this.player.fireCooldown = interval;
    const angle = this.player.angle;
    const speed = PLAYER_BULLET_SPEED;
    const noseX = this.player.x + Math.cos(angle) * 24;
    const noseY = this.player.y + Math.sin(angle) * 24;
    const shots = this.player.spreadActive ? [-0.16, 0, 0.16] : [0];
    for (const offset of shots) {
      const a = angle + offset;
      this.bullets.push(new Bullet(noseX, noseY, Math.cos(a) * speed, Math.sin(a) * speed, true));
    }
    this.sound.shoot();
  }

  spawnDirectorTick(dt) {
    const kind = this.director.tick(dt, this.enemies.length);
    if (!kind) return;
    const point = this.director.spawnPoint();
    this.enemies.push(new Enemy(kind, point.x, point.y, this.wave));
  }

  spawnEnemyBullet(x, y, nx, ny, speed) {
    this.enemyBullets.push(new Bullet(x, y, nx * speed, ny * speed, false));
  }

  updateEnemies(dt) {
    for (const enemy of this.enemies) {
      enemy.update(dt, this.player, this.rng, (x, y, nx, ny, speed) => this.spawnEnemyBullet(x, y, nx, ny, speed));
    }
  }

  updateBullets(dt) {
    for (const bullet of this.bullets) bullet.update(dt);
    for (const bullet of this.enemyBullets) bullet.update(dt);
    this.bullets = this.bullets.filter((b) => !b.outOfArena);
    this.enemyBullets = this.enemyBullets.filter((b) => !b.outOfArena);
  }

  updateParticles(dt) {
    for (const particle of this.particles) particle.update(dt);
    this.particles = this.particles.filter((p) => p.alive);
  }

  updateTexts(dt) {
    for (const text of this.texts) text.update(dt);
    this.texts = this.texts.filter((t) => t.alive);
  }

  updatePickups(dt) {
    for (const pickup of this.pickups) pickup.update(dt);
    this.pickups = this.pickups.filter((p) => p.alive);
  }

  checkCollisions() {
    // Player bullets against enemies.
    for (let i = this.bullets.length - 1; i >= 0; i--) {
      const bullet = this.bullets[i];
      for (let j = this.enemies.length - 1; j >= 0; j--) {
        const enemy = this.enemies[j];
        const dx = bullet.x - enemy.x;
        const dy = bullet.y - enemy.y;
        const hit = enemy.radius + bullet.radius;
        if (dx * dx + dy * dy < hit * hit) {
          this.bullets.splice(i, 1);
          this.damageEnemy(enemy, j, 1);
          break;
        }
      }
    }

    // Enemies and enemy bullets against the player.
    if (this.player.invuln <= 0) {
      for (const enemy of this.enemies) {
        const dx = enemy.x - this.player.x;
        const dy = enemy.y - this.player.y;
        const hit = enemy.radius + this.player.radius - 4;
        if (dx * dx + dy * dy < hit * hit) {
          this.hurtPlayer(enemy.kind);
          return;
        }
      }
      for (let i = this.enemyBullets.length - 1; i >= 0; i--) {
        const bullet = this.enemyBullets[i];
        const dx = bullet.x - this.player.x;
        const dy = bullet.y - this.player.y;
        const hit = bullet.radius + this.player.radius - 4;
        if (dx * dx + dy * dy < hit * hit) {
          this.enemyBullets.splice(i, 1);
          this.hurtPlayer('bullet');
          return;
        }
      }
    }

    // Pickups against the player.
    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const pickup = this.pickups[i];
      const dx = pickup.x - this.player.x;
      const dy = pickup.y - this.player.y;
      const hit = pickup.radius + this.player.radius + 6;
      if (dx * dx + dy * dy < hit * hit) {
        this.collectPickup(pickup);
        this.pickups.splice(i, 1);
      }
    }
  }

  checkGraze() {
    if (this.player.invuln > 0) return;
    for (const enemy of this.enemies) {
      if (enemy.grazed) continue;
      const dx = enemy.x - this.player.x;
      const dy = enemy.y - this.player.y;
      const dist = Math.hypot(dx, dy);
      if (dist < enemy.radius + GRAZE_RADIUS && dist > enemy.radius + this.player.radius) {
        enemy.grazed = true;
        this.score += GRAZE_SCORE;
        this.texts.push(new FloatingText(this.player.x, this.player.y - 30, `GRAZE +${GRAZE_SCORE}`, '#40e0d0', 15));
        this.sound.grazeTick();
      }
    }
  }

  damageEnemy(enemy, index, amount) {
    enemy.hp -= amount;
    burstParticles(this.particles, enemy.x, enemy.y, enemy.color, 3, 120, this.rng);
    if (enemy.hp > 0) return;
    this.enemies.splice(index, 1);
    const gained = enemy.score * this.combo;
    this.score += gained;
    this.texts.push(new FloatingText(enemy.x, enemy.y, `+${gained}`, '#ffd166', 16));
    burstParticles(this.particles, enemy.x, enemy.y, enemy.color, 16, 260, this.rng);
    if (enemy.kind === 'splitter') {
      this.sound.splitterPop();
      for (let i = 0; i < 3; i++) {
        const mini = new Enemy('mini', enemy.x, enemy.y, this.wave);
        mini.vx = Math.cos((i / 3) * Math.PI * 2) * 200;
        mini.vy = Math.sin((i / 3) * Math.PI * 2) * 200;
        this.enemies.push(mini);
      }
    } else {
      this.sound.enemyPop();
    }
    if (enemy.kind === 'warden') {
      this.renderer.addShake(12);
      this.texts.push(new FloatingText(enemy.x, enemy.y - 50, 'WARDEN DOWN!', '#ff4757', 24));
    }
    const drop = pickDropKind(this.rng, this.wave);
    this.pickups.push(new Pickup(drop, enemy.x, enemy.y));
    // A splitter's minis still count: they drop cores of their own.
    if (enemy.kind === 'mini') {
      this.pickups.push(new Pickup('core', enemy.x + 14, enemy.y));
    }
  }

  collectPickup(pickup) {
    if (pickup.kind === 'core') {
      this.combo = Math.min(COMBO_MAX, this.combo + 1);
      this.comboTimer = COMBO_DECAY_SECONDS;
      this.score += 10 * this.combo;
      this.sound.corePickup(this.combo);
      burstParticles(this.particles, pickup.x, pickup.y, '#7CFC98', 6, 140, this.rng);
    } else if (pickup.kind === 'shield') {
      this.player.shield = true;
      this.sound.powerUp();
      this.texts.push(new FloatingText(this.player.x, this.player.y - 34, 'SHIELD!', '#6ec6ff', 18));
    } else if (pickup.kind === 'spread') {
      this.player.spreadTimer = POWERUP_SPREAD_SECONDS;
      this.sound.powerUp();
      this.texts.push(new FloatingText(this.player.x, this.player.y - 34, 'SPREAD SHOT!', '#ffd166', 18));
    } else {
      this.player.overdriveTimer = POWERUP_OVERDRIVE_SECONDS;
      this.sound.powerUp();
      this.texts.push(new FloatingText(this.player.x, this.player.y - 34, 'OVERDRIVE!', '#ff8c42', 18));
    }
  }

  hurtPlayer(causeKind) {
    if (this.player.shield) {
      this.player.shield = false;
      this.player.invuln = PLAYER_HIT_INVULN_SECONDS;
      this.sound.shieldBreak();
      burstParticles(this.particles, this.player.x, this.player.y, '#6ec6ff', 18, 260, this.rng);
      this.texts.push(new FloatingText(this.player.x, this.player.y - 34, 'SHIELD DOWN', '#6ec6ff', 16));
      return;
    }
    this.lives -= 1;
    this.combo = 1;
    this.comboTimer = 0;
    this.player.invuln = PLAYER_HIT_INVULN_SECONDS;
    this.renderer.addShake(10);
    this.slowmo = 0.4;
    this.sound.playerHit();
    burstParticles(this.particles, this.player.x, this.player.y, '#ff9f43', 24, 320, this.rng);
    if (this.lives <= 0) {
      this.deathCause = DEATH_CAUSES[causeKind] ?? DEATH_CAUSES.shard;
      this.endGame();
    }
  }

  endGame() {
    this.state = 'gameover';
    this.isNewBest = this.score > this.best;
    if (this.isNewBest) {
      this.best = this.score;
      try {
        window.localStorage.setItem('lumen-harvest-best', String(this.best));
      } catch {
        // Storage unavailable (private mode): the best score just lives in memory.
      }
    }
    this.sound.gameOver();
    burstParticles(this.particles, this.player.x, this.player.y, '#ffe9a8', 40, 380, this.rng);
  }

  render() {
    this.renderer.beginFrame(this.time);
    for (const pickup of this.pickups) this.renderer.drawPickup(pickup, this.time);
    for (const enemy of this.enemies) this.renderer.drawEnemy(enemy, this.time);
    for (const bullet of this.bullets) this.renderer.drawBullet(bullet);
    for (const bullet of this.enemyBullets) this.renderer.drawBullet(bullet);
    if (this.state === 'playing' || this.state === 'clearing') this.renderer.drawPlayer(this.player, this.time);
    for (const particle of this.particles) this.renderer.drawParticle(particle);
    for (const text of this.texts) this.renderer.drawFloatingText(text);

    if (this.state === 'title') {
      this.renderer.drawTitle(this.best);
    } else {
      this.renderer.drawHud({
        score: this.score,
        lives: Math.max(0, this.lives),
        wave: this.wave,
        best: this.best,
        combo: this.combo,
        comboTimer: this.comboTimer,
        shield: this.player.shield,
        spreadTimer: this.player.spreadTimer,
        overdriveTimer: this.player.overdriveTimer,
      });
      if (this.bannerTimer > 0) {
        this.renderer.drawWaveBanner(this.bannerText, Math.min(1, this.bannerTimer));
      }
      if (this.state === 'gameover') {
        this.renderer.drawGameOver(this.score, this.best, this.deathCause, this.isNewBest);
      }
    }
    this.renderer.endFrame();
  }
}
