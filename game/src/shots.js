// Shots: deterministic staged states for the screenshots. ?shot=title shows
// the title screen, ?shot=play a busy mid-wave fight, ?shot=surge the Warden
// elite fight, and ?shot=gameover the game-over screen with a final score.
// Every staged state seeds the same fixed RNG and places its actors by hand,
// so the same URL always renders the same frame. These are real renders of
// the game's own code, never edited images.

import { ARENA_HEIGHT, ARENA_WIDTH } from './config.js';
import { Bullet, Enemy, FloatingText, Particle, Pickup } from './entities.js';

export function stageShot(game, shot, rng) {
  if (shot === 'title') {
    game.state = 'title';
    return;
  }
  if (shot === 'play') {
    stagePlay(game, rng);
    return;
  }
  if (shot === 'surge') {
    stageSurge(game, rng);
    return;
  }
  if (shot === 'gameover') {
    stageGameOver(game, rng);
    return;
  }
}

function stagePlay(game, rng) {
  game.state = 'playing';
  game.score = 2450;
  game.best = 12850;
  game.lives = 3;
  game.wave = 3;
  game.combo = 4;
  game.comboTimer = 4.2;
  game.player.x = ARENA_WIDTH / 2 - 60;
  game.player.y = ARENA_HEIGHT / 2 + 80;
  game.player.angle = -0.6;
  game.player.shield = true;
  game.player.spreadTimer = 7;
  game.bannerText = '';
  game.bannerTimer = 0;
  const kinds = ['shard', 'shard', 'darter', 'splitter', 'weaver', 'shard', 'mini', 'darter', 'shard'];
  const spots = [
    [900, 160], [1050, 300], [760, 120], [1120, 470], [420, 150], [980, 580], [300, 480],
    [1080, 200], [700, 560],
  ];
  kinds.forEach((kind, i) => {
    const enemy = new Enemy(kind, spots[i][0], spots[i][1], 3);
    enemy.angle = rng() * Math.PI * 2;
    game.enemies.push(enemy);
  });
  for (let i = 0; i < 5; i++) {
    const a = -0.6 + (i - 2) * 0.04;
    game.bullets.push(new Bullet(game.player.x + 60 + i * 34, game.player.y - 24 - i * 6, Math.cos(a) * 760, Math.sin(a) * 760, true));
  }
  game.enemyBullets.push(new Bullet(700, 260, -120, 130, false));
  game.enemyBullets.push(new Bullet(880, 380, -140, -60, false));
  game.pickups.push(new Pickup('core', 620, 300));
  game.pickups.push(new Pickup('core', 560, 420));
  game.pickups.push(new Pickup('spread', 760, 500));
  // A shard bursting mid-kill near the top-right, so the cover reads as
  // action in progress rather than a static diorama.
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    game.particles.push(new Particle(950 + Math.cos(a) * 14, 170 + Math.sin(a) * 14, Math.cos(a) * 160, Math.sin(a) * 160, '#ff5ca8', 3, 0.7));
  }
  game.texts.push(new FloatingText(900, 140, '+400', '#ffd166', 16));
  game.texts.push(new FloatingText(420, 180, 'GRAZE +25', '#40e0d0', 15));
}

function stageSurge(game, rng) {
  game.state = 'playing';
  game.score = 9810;
  game.best = 12850;
  game.lives = 2;
  game.wave = 5;
  game.combo = 6;
  game.comboTimer = 3.1;
  game.player.x = 300;
  game.player.y = 520;
  game.player.angle = 0.5;
  game.player.overdriveTimer = 5;
  game.bannerText = 'WAVE 5 — THE WARDEN SURGES';
  game.bannerTimer = 1.6;
  const warden = new Enemy('warden', 920, 430, 5);
  warden.hp = 22;
  game.enemies.push(warden);
  const escort = [[1100, 300], [1080, 580], [720, 170]];
  escort.forEach(([x, y], i) => {
    const enemy = new Enemy(i === 2 ? 'weaver' : 'darter', x, y, 5);
    game.enemies.push(enemy);
  });
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + 0.4;
    game.enemyBullets.push(new Bullet(920 + Math.cos(a) * 90, 430 + Math.sin(a) * 90, Math.cos(a) * 150, Math.sin(a) * 150, false));
  }
  for (let i = 0; i < 5; i++) {
    game.bullets.push(new Bullet(360 + i * 60, 500 - i * 12, 760, -60, true));
  }
  game.pickups.push(new Pickup('core', 520, 300));
  game.pickups.push(new Pickup('shield', 240, 380));
}

function stageGameOver(game, rng) {
  game.state = 'gameover';
  game.score = 12850;
  game.best = 12850;
  game.lives = 0;
  game.wave = 7;
  game.combo = 1;
  game.isNewBest = true;
  game.deathCause = 'The Warden claimed your light.';
  game.player.x = ARENA_WIDTH / 2;
  game.player.y = ARENA_HEIGHT / 2;
  const spots = [[1150, 130], [120, 620], [1150, 620]];
  spots.forEach(([x, y], i) => {
    game.enemies.push(new Enemy(i === 0 ? 'warden' : 'shard', x, y, 7));
  });
  game.pickups.push(new Pickup('core', 180, 300));
}
