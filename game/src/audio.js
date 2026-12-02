// SoundEngine: every sound in Lumen Harvest is synthesized live with the
// Web Audio API. No audio files, no network. The engine starts on the first
// player gesture (browsers block audio before that) and stays silent in
// headless screenshot runs. M toggles music, N toggles all sound.

export class SoundEngine {
  constructor() {
    this.context = null;
    this.master = null;
    this.musicGain = null;
    this.soundOn = true;
    this.musicOn = true;
    this.musicTimer = null;
    this.musicStep = 0;
  }

  unlock() {
    if (this.context) {
      if (this.context.state === 'suspended') void this.context.resume();
      return;
    }
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    this.context = new AudioContext();
    this.master = this.context.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(this.context.destination);
    this.musicGain = this.context.createGain();
    this.musicGain.gain.value = 0.16;
    this.musicGain.connect(this.master);
    this.startMusicLoop();
  }

  toggleSound() {
    this.soundOn = !this.soundOn;
    return this.soundOn;
  }

  toggleMusic() {
    this.musicOn = !this.musicOn;
    if (this.musicGain) this.musicGain.gain.value = this.musicOn ? 0.16 : 0;
    return this.musicOn;
  }

  blip(frequency, duration, type, volume, slideTo) {
    if (!this.context || !this.soundOn) return;
    const now = this.context.currentTime;
    const osc = this.context.createOscillator();
    const gain = this.context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(frequency, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(1, slideTo), now + duration);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  noiseBurst(duration, volume, lowpass) {
    if (!this.context || !this.soundOn) return;
    const now = this.context.currentTime;
    const length = Math.floor(this.context.sampleRate * duration);
    const buffer = this.context.createBuffer(1, length, this.context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = this.context.createBufferSource();
    source.buffer = buffer;
    const filter = this.context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const gain = this.context.createGain();
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    source.start(now);
  }

  shoot() {
    this.blip(880, 0.07, 'square', 0.08, 320);
  }

  enemyPop() {
    this.noiseBurst(0.18, 0.22, 900);
    this.blip(220, 0.16, 'triangle', 0.14, 55);
  }

  splitterPop() {
    this.noiseBurst(0.25, 0.25, 700);
    this.blip(160, 0.22, 'sawtooth', 0.12, 40);
  }

  corePickup(comboStep) {
    const base = 523 * Math.pow(1.059463, Math.min(comboStep, 12));
    this.blip(base, 0.1, 'sine', 0.16);
    this.blip(base * 1.5, 0.12, 'sine', 0.12);
  }

  grazeTick() {
    this.blip(1560, 0.04, 'sine', 0.07);
  }

  playerHit() {
    this.noiseBurst(0.4, 0.4, 500);
    this.blip(180, 0.5, 'sawtooth', 0.2, 45);
  }

  shieldBreak() {
    this.blip(1200, 0.12, 'triangle', 0.18, 300);
    this.noiseBurst(0.15, 0.15, 2400);
  }

  powerUp() {
    [523, 659, 784, 1047].forEach((freq, i) => {
      window.setTimeout(() => this.blip(freq, 0.12, 'sine', 0.14), i * 55);
    });
  }

  waveHorn() {
    this.blip(392, 0.18, 'triangle', 0.16);
    window.setTimeout(() => this.blip(523, 0.28, 'triangle', 0.16), 160);
  }

  wardenAlarm() {
    this.blip(110, 0.3, 'sawtooth', 0.2, 220);
    window.setTimeout(() => this.blip(110, 0.3, 'sawtooth', 0.2, 220), 320);
  }

  gameOver() {
    [392, 330, 262, 196].forEach((freq, i) => {
      window.setTimeout(() => this.blip(freq, 0.35, 'triangle', 0.16), i * 220);
    });
  }

  // A slow two-bar loop: a pulsing bass under a sparse pentatonic sparkle.
  // Scheduled one eighth-note at a time so it survives tab throttling.
  startMusicLoop() {
    if (this.musicTimer !== null) return;
    const bassLine = [55, 0, 55, 0, 65.41, 0, 49, 0, 55, 0, 55, 0, 82.41, 0, 73.42, 0];
    const sparkle = [880, 0, 0, 1047, 0, 0, 1175, 0, 0, 880, 0, 0, 1319, 0, 0, 0];
    this.musicTimer = window.setInterval(() => {
      if (!this.context || !this.musicOn) return;
      const step = this.musicStep % 16;
      const bass = bassLine[step];
      if (bass) this.blip(bass, 0.22, 'triangle', 0.5);
      const note = sparkle[step];
      if (note) this.blip(note, 0.3, 'sine', 0.1);
      this.musicStep++;
    }, 190);
  }
}
