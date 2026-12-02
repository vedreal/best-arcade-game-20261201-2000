// Waves: the spawn director. Each wave is a queue of enemy kinds built from
// the wave number, trickled into the arena a few at a time so the pressure
// ramps readably. Every fifth wave is a Warden surge: one elite with a health
// bar and a small escort. Wave 1 is deliberately gentle so the one rule —
// shoot them, grab their light — is learned in ten seconds.

import { pickFrom, randomEdgePoint } from './random.js';

export function waveComposition(wave) {
  const queue = [];
  const shards = 4 + wave * 2;
  const darters = wave >= 2 ? 1 + Math.floor(wave / 2) : 0;
  const splitters = wave >= 3 ? Math.floor(wave / 3) : 0;
  const weavers = wave >= 4 ? Math.floor((wave - 2) / 2) : 0;
  for (let i = 0; i < shards; i++) queue.push('shard');
  for (let i = 0; i < darters; i++) queue.push('darter');
  for (let i = 0; i < splitters; i++) queue.push('splitter');
  for (let i = 0; i < weavers; i++) queue.push('weaver');
  if (wave % 5 === 0) queue.unshift('warden');
  // Shuffle the queue but keep the Warden first so the surge reads at once.
  for (let i = queue.length - 1; i > 1; i--) {
    const j = 1 + Math.floor(Math.random() * i);
    [queue[i], queue[j]] = [queue[j], queue[i]];
  }
  return queue;
}

export function waveTitle(wave) {
  if (wave % 5 === 0) return `WAVE ${wave} — THE WARDEN SURGES`;
  if (wave === 1) return 'WAVE 1 — HARVEST THE LIGHT';
  if (wave === 2) return 'WAVE 2 — DARTERS INBOUND';
  if (wave === 3) return 'WAVE 3 — SPLITTERS APPROACH';
  if (wave === 4) return 'WAVE 4 — WEAVERS OPEN FIRE';
  return `WAVE ${wave}`;
}

export class SpawnDirector {
  constructor(rng, width, height) {
    this.rng = rng;
    this.width = width;
    this.height = height;
    this.queue = [];
    this.timer = 0;
    this.interval = 0.9;
  }

  startWave(wave) {
    this.queue = waveComposition(wave);
    this.timer = 0.4;
    this.interval = Math.max(0.35, 0.95 - wave * 0.04);
  }

  get pending() {
    return this.queue.length;
  }

  get done() {
    return this.queue.length === 0;
  }

  // Returns the next kind to spawn, or null when the director is waiting.
  tick(dt, liveEnemies) {
    if (this.queue.length === 0) return null;
    if (liveEnemies >= 14) return null;
    this.timer -= dt;
    if (this.timer > 0) return null;
    this.timer = this.interval;
    return this.queue.shift();
  }

  spawnPoint() {
    return randomEdgePoint(this.rng, this.width, this.height, 46);
  }
}

export function pickDropKind(rng, wave) {
  const roll = rng();
  if (roll < 0.06) return 'shield';
  if (roll < 0.13) return 'spread';
  if (roll < 0.19) return 'overdrive';
  return 'core';
}

export function pickEnemyKindForSurge(rng) {
  return pickFrom(rng, ['shard', 'shard', 'darter', 'splitter']);
}
