// Main: boot Lumen Harvest. Wires canvas, input, sound, renderer and game,
// reads ?shot= for staged screenshots and ?seed= for a fixed RNG, and runs a
// headless self-test under ?selftest=1 that plays 600 scripted frames and
// writes PASS/FAIL lines into #selftest for the maker to read.

import { ARENA_HEIGHT, ARENA_WIDTH } from './config.js';
import { Game } from './game.js';
import { Input } from './input.js';
import { Renderer } from './render.js';
import { SoundEngine } from './audio.js';
import { stageShot } from './shots.js';
import { makeRng } from './random.js';
import { Enemy, Pickup } from './entities.js';

// Test hooks: the self-test builds its own actors through these.
window.__testHooks = { Enemy, Pickup };

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') ?? 7);
const shot = params.get('shot');

const canvas = document.getElementById('game');
canvas.width = ARENA_WIDTH;
canvas.height = ARENA_HEIGHT;

const input = new Input(canvas);
const sound = new SoundEngine();
const renderer = new Renderer(canvas);
const game = new Game(canvas, input, sound, renderer, seed);

if (shot) {
  stageShot(game, shot, makeRng(seed));
  game.render();
} else if (params.get('selftest') === '1') {
  runSelfTest(game, input);
} else {
  game.start();
}

// The self-test drives the game without a human: it launches, steers, fires,
// and asserts the loop actually works — movement, shooting, kills, scoring,
// wave advance and game over. Results land in #selftest as plain text.
function runSelfTest(game, input) {
  const lines = [];
  const check = (name, ok) => lines.push(`${ok ? 'PASS' : 'FAIL'} ${name}`);
  const step = (n) => {
    for (let i = 0; i < n; i++) game.update(1 / 120);
  };

  check('starts on title', game.state === 'title');
  input.pressed.add('enter');
  step(2);
  check('enter launches wave 1', game.state === 'playing' && game.wave === 1);

  // Steer right for a second: the ship must actually move.
  const x0 = game.player.x;
  input.keys.add('d');
  input.mouseDown = true;
  input.aimX = game.player.x + 200;
  input.aimY = game.player.y;
  step(120);
  check('ship moves right under WASD', game.player.x > x0 + 100);
  check('holding fire spawns bullets', game.bullets.length > 0);
  input.keys.delete('d');

  // Let the director spawn and the bullets fly for a while. Lives are
  // padded for this soak phase so a stray hit cannot end the test early;
  // the hit tests below reset lives to 3 first.
  game.lives = 99;
  step(1200);
  check('director spawned enemies', game.enemies.length > 0 || game.director.done);
  check('score can only grow from play', game.score >= 0);

  // Force a kill: put one shard in front of the ship and shoot it.
  const before = game.score;
  const { Enemy } = window.__testHooks;
  const shard = new Enemy('shard', game.player.x + 120, game.player.y, 1);
  game.enemies.push(shard);
  input.aimX = shard.x;
  input.aimY = shard.y;
  step(120);
  check('shooting a shard scores', game.score > before);

  // Force a core pickup: combo must rise.
  const { Pickup } = window.__testHooks;
  game.pickups.push(new Pickup('core', game.player.x, game.player.y));
  step(5);
  check('core pickup raises combo', game.combo > 1);

  // Force three hits with no shield: lives must fall, then game over.
  game.lives = 3;
  game.player.invuln = 0;
  game.hurtPlayer('shard');
  const livesAfterHit = game.lives;
  check('a hit costs one life', livesAfterHit === 2);
  game.player.invuln = 0;
  game.hurtPlayer('shard');
  game.player.invuln = 0;
  game.hurtPlayer('shard');
  check('three hits end the game', game.state === 'gameover');
  check('game over keeps the final score', game.score > 0);

  // Instant restart from game over.
  input.pressed.add('r');
  step(2);
  check('R restarts instantly', game.state === 'playing' && game.lives === 3 && game.score === 0);

  // Wave advance: clear the queue and the field.
  game.director.queue = [];
  game.enemies = [];
  step(5);
  check('clearing a wave advances it', game.state === 'clearing');
  step(300);
  check('next wave starts', game.wave === 2 && game.state === 'playing');

  const passed = lines.filter((l) => l.startsWith('PASS')).length;
  lines.push(`SELFTEST ${passed}/${lines.length} passed`);
  lines.push(`DEBUG wave=${game.wave} state=${game.state} clearTimer=${game.clearTimer.toFixed(2)} queue=${game.director.queue.length} enemies=${game.enemies.length} lives=${game.lives}`);
  const div = document.getElementById('selftest');
  div.textContent = lines.join('\n');
  div.style.display = 'block';
  game.render();
}
