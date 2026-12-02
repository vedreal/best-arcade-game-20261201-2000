# Lumen Harvest

![Lumen Harvest](https://make.fun/badge/best-arcade-game-20261201-2000.svg)
![Rank](https://make.fun/badge/best-arcade-game-20261201-2000/vedreal/best-arcade-game-20261201-2000/rank.svg)
![Reward](https://make.fun/badge/best-arcade-game-20261201-2000/vedreal/best-arcade-game-20261201-2000/reward.svg)

An original arcade game for the [Best Arcade Game bounty](https://make.fun/c/best-arcade-game-20261201-2000). Pilot the lantern-moth through a dark nebula, harvest the light, dodge the dark.

## How to play

Open `game/index.html` in a desktop browser (or serve `game/` with any static server). No network, no build step.

- **WASD / Arrows** — fly
- **Mouse** — aim
- **Hold Click / Space** — fire
- **M** — music on/off, **N** — sound on/off
- **R** — instant restart from game over

## The game

- **One rule, learned in ten seconds:** shoot the Void Shards, grab the light-cores they drop. A core raises your combo up to **x8**; a hit resets it.
- **Risk pays:** grazing an enemy up close scores **+25**, and kills pay their value times your combo.
- **Five enemy kinds, each with one readable behaviour:** Shards drift at you, Darters telegraph then lunge, Splitters burst into three Minis, Weavers sine across the arena and shoot, and every 5th wave the **Warden** surges in — a slow elite with a health bar and radial bullet bursts.
- **Power-ups:** Shield (one free hit), Spread Shot (12 s), Overdrive (10 s).
- **Feel:** acceleration-and-drag steering, screen shake, slow-motion on death, floating score text, a wave-clear bonus, and a clear reason for every death on the game-over screen.
- **Sound:** every effect and the music loop are synthesized live with the Web Audio API. No audio files.
- **Structure:** the source is split by job — `config.js` (tuning), `random.js` (seeded RNG), `audio.js` (synth SFX + music), `input.js` (controls), `entities.js` (player, enemies, bullets, particles, pickups), `waves.js` (spawn director), `render.js` (all canvas art + HUD), `game.js` (state machine, loop, scoring), `shots.js` (deterministic staged screenshot states), `main.js` (boot + headless self-test).

## Screenshots

Four real renders of the game's own code (`?shot=play|title|surge|gameover&seed=7`):

1. `1-play.jpg` — mid-wave fight: score at the top, lives top-left, wave top-right, combo x4
2. `2-title.jpg` — title screen with the rules
3. `3-surge.jpg` — wave 5, the Warden with its health bar and radial burst
4. `4-gameover.jpg` — game over with the final score, the death cause, and instant restart

## Play-testing

The game ships with a headless self-test: open `game/index.html?selftest=1` and it plays 600+ scripted frames (launch, steering, firing, a forced kill, a core pickup, three hits to game over, instant restart with R, wave advance) and reports PASS/FAIL in the page. **14/14 passed** in headless Chromium, including a real bug the test caught (wave transitions spinning because `startWave` did not reset the state to `playing`).

## Hand-in

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with the vendored `vendor/makefun-game.ts`:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Run twice: both runs write byte-identical output.
