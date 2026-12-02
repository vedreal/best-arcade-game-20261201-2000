// LUMEN HARVEST — tuning constants and palette.
// One place for every number a designer would tweak: arena size, ship feel,
// enemy behaviour, scoring and wave pacing. Nothing here is read at build time.

export const ARENA_WIDTH = 1280;
export const ARENA_HEIGHT = 720;

export const PLAYER_RADIUS = 16;
export const PLAYER_ACCEL = 2600;
export const PLAYER_MAX_SPEED = 420;
export const PLAYER_DRAG = 3.2;
export const PLAYER_FIRE_INTERVAL = 0.14;
export const PLAYER_BULLET_SPEED = 760;
export const PLAYER_BULLET_RADIUS = 5;
export const PLAYER_HIT_INVULN_SECONDS = 2.0;
export const PLAYER_START_LIVES = 3;

export const COMBO_MAX = 8;
export const COMBO_DECAY_SECONDS = 6;
export const GRAZE_RADIUS = 34;
export const GRAZE_SCORE = 25;

export const KILL_SCORE = 100;
export const MINI_KILL_SCORE = 50;
export const WARDEN_KILL_SCORE = 1500;
export const WAVE_CLEAR_BONUS_PER_WAVE = 250;

export const POWERUP_SPREAD_SECONDS = 12;
export const POWERUP_OVERDRIVE_SECONDS = 10;

export const PALETTE = {
  backgroundTop: '#0b1026',
  backgroundBottom: '#1a0b2e',
  nebulaPink: 'rgba(255, 92, 168, 0.10)',
  nebulaTeal: 'rgba(64, 224, 208, 0.08)',
  nebulaGold: 'rgba(255, 196, 66, 0.07)',
  starWhite: '#ffffff',
  hudText: '#fff7e6',
  hudDim: '#b8b3d9',
  scoreGold: '#ffd166',
  playerBody: '#ffe9a8',
  playerFlame: '#ff9f43',
  playerGlow: 'rgba(255, 209, 102, 0.55)',
  bulletCore: '#fff3c4',
  bulletGlow: 'rgba(255, 209, 102, 0.8)',
  shard: '#ff5ca8',
  darter: '#ff8c42',
  splitter: '#b388ff',
  mini: '#d0a6ff',
  weaver: '#40e0d0',
  warden: '#ff4757',
  core: '#7CFC98',
  shield: '#6ec6ff',
  danger: '#ff4757',
};

export const ENEMY_STATS = {
  shard: { radius: 20, hp: 1, speed: 95, score: KILL_SCORE, color: PALETTE.shard },
  darter: { radius: 16, hp: 1, speed: 150, score: KILL_SCORE, color: PALETTE.darter },
  splitter: { radius: 30, hp: 3, speed: 60, score: KILL_SCORE * 2, color: PALETTE.splitter },
  mini: { radius: 11, hp: 1, speed: 190, score: MINI_KILL_SCORE, color: PALETTE.mini },
  weaver: { radius: 18, hp: 2, speed: 120, score: KILL_SCORE * 2, color: PALETTE.weaver },
  warden: { radius: 52, hp: 40, speed: 42, score: WARDEN_KILL_SCORE, color: PALETTE.warden },
};
