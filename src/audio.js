/**
 * Sintetizador de audio procedural Web Audio API para NIGHT HAWK // VERTICAL OPS.
 * Cero dependencias externas, estética táctico-arcade.
 */
export class SoundFX {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  ensureContext() {
    if (this.muted) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  playTone({ type = 'square', freqStart = 220, freqEnd = 440, duration = 0.12, gain = 0.12, delay = 0 }) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);
    }

    amp.gain.setValueAtTime(0.0001, now);
    amp.gain.linearRampToValueAtTime(gain, now + 0.01);
    amp.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(amp);
    amp.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playNoise({ duration = 0.12, gain = 0.12, filterFreq = 800 }) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const bufferSize = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;

    const amp = ctx.createGain();
    const now = ctx.currentTime;
    amp.gain.setValueAtTime(gain, now);
    amp.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    noise.connect(filter);
    filter.connect(amp);
    amp.connect(ctx.destination);

    noise.start(now);
    noise.stop(now + duration);
  }

  jump() {
    this.playTone({ type: 'triangle', freqStart: 220, freqEnd: 540, duration: 0.13, gain: 0.16 });
    this.playTone({ type: 'square', freqStart: 300, freqEnd: 620, duration: 0.08, gain: 0.05 });
  }

  wallJump() {
    this.playTone({ type: 'square', freqStart: 340, freqEnd: 740, duration: 0.11, gain: 0.1 });
  }

  bounce() {
    this.playTone({ type: 'sawtooth', freqStart: 160, freqEnd: 880, duration: 0.22, gain: 0.14 });
    this.playTone({ type: 'triangle', freqStart: 320, freqEnd: 1080, duration: 0.18, gain: 0.1, delay: 0.03 });
  }

  stomp() {
    this.playTone({ type: 'square', freqStart: 180, freqEnd: 640, duration: 0.14, gain: 0.13 });
    this.playNoise({ duration: 0.08, gain: 0.12, filterFreq: 1200 });
  }

  cannon() {
    this.playTone({ type: 'sine', freqStart: 190, freqEnd: 62, duration: 0.15, gain: 0.11 });
    this.playNoise({ duration: 0.09, gain: 0.08, filterFreq: 520 });
  }

  bumper() {
    this.playTone({ type: 'triangle', freqStart: 380, freqEnd: 920, duration: 0.14, gain: 0.16 });
    this.playTone({ type: 'sine', freqStart: 760, freqEnd: 1240, duration: 0.12, gain: 0.1, delay: 0.03 });
  }

  crouch() {
    this.playTone({ type: 'triangle', freqStart: 240, freqEnd: 130, duration: 0.08, gain: 0.08 });
  }

  lightning() {
    // Crujido eléctrico + trueno corto estilo arcade
    this.playNoise({ duration: 0.24, gain: 0.14, filterFreq: 1900 });
    this.playTone({ type: 'sawtooth', freqStart: 920, freqEnd: 140, duration: 0.2, gain: 0.09 });
    this.playTone({ type: 'square', freqStart: 640, freqEnd: 95, duration: 0.14, gain: 0.06, delay: 0.04 });
  }

  fireball() {
    // Rugido grave + chisporroteo de bola de fuego cayendo
    this.playNoise({ duration: 0.28, gain: 0.13, filterFreq: 680 });
    this.playTone({ type: 'sawtooth', freqStart: 240, freqEnd: 82, duration: 0.26, gain: 0.11 });
  }

  land(heavy = false) {
    if (heavy) {
      this.playNoise({ duration: 0.22, gain: 0.2, filterFreq: 420 });
      this.playTone({ type: 'sine', freqStart: 120, freqEnd: 42, duration: 0.2, gain: 0.22 });
    } else {
      this.playNoise({ duration: 0.05, gain: 0.06, filterFreq: 600 });
    }
  }

  crumble() {
    this.playNoise({ duration: 0.16, gain: 0.11, filterFreq: 900 });
    this.playTone({ type: 'sawtooth', freqStart: 160, freqEnd: 80, duration: 0.14, gain: 0.07 });
  }

  hit() {
    this.playTone({ type: 'sawtooth', freqStart: 360, freqEnd: 95, duration: 0.24, gain: 0.18 });
    this.playNoise({ duration: 0.18, gain: 0.16, filterFreq: 1100 });
  }

  freeze() {
    this.playTone({ type: 'sine', freqStart: 1320, freqEnd: 1860, duration: 0.14, gain: 0.13 });
    this.playTone({ type: 'triangle', freqStart: 980, freqEnd: 1480, duration: 0.18, gain: 0.10, delay: 0.05 });
  }

  sticky() {
    this.playTone({ type: 'sine', freqStart: 220, freqEnd: 115, duration: 0.18, gain: 0.16 });
    this.playTone({ type: 'triangle', freqStart: 310, freqEnd: 165, duration: 0.12, gain: 0.11, delay: 0.06 });
  }

  bubblePop() {
    this.playTone({ type: 'sine', freqStart: 420, freqEnd: 920, duration: 0.09, gain: 0.15 });
  }

  confuse() {
    this.playTone({ type: 'triangle', freqStart: 540, freqEnd: 340, duration: 0.12, gain: 0.13 });
    this.playTone({ type: 'triangle', freqStart: 360, freqEnd: 620, duration: 0.14, gain: 0.12, delay: 0.09 });
  }

  thwomp() {
    this.playTone({ type: 'sawtooth', freqStart: 120, freqEnd: 38, duration: 0.22, gain: 0.20 });
    this.playNoise({ duration: 0.20, gain: 0.18, filterFreq: 420 });
  }

  explode() {
    this.playTone({ type: 'sawtooth', freqStart: 180, freqEnd: 35, duration: 0.30, gain: 0.22 });
    this.playNoise({ duration: 0.28, gain: 0.22, filterFreq: 680 });
  }

  zap() {
    this.playTone({ type: 'sawtooth', freqStart: 980, freqEnd: 280, duration: 0.14, gain: 0.14 });
    this.playNoise({ duration: 0.12, gain: 0.12, filterFreq: 2600 });
  }

  pickup() {
    // Campanilla alegre al recoger una estrella
    this.playTone({ type: 'sine', freqStart: 987.77, freqEnd: 987.77, duration: 0.08, gain: 0.14 });
    this.playTone({ type: 'triangle', freqStart: 1318.5, freqEnd: 1318.5, duration: 0.18, gain: 0.14, delay: 0.065 });
  }

  sectorUp() {
    // Arpegio alegre al entrar a una nueva zona
    [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
      this.playTone({ type: 'triangle', freqStart: f, freqEnd: f * 1.01, duration: 0.16, gain: 0.13, delay: idx * 0.07 });
    });
  }

  milestone() {
    // Fanfarria triunfal de récord cada 100 metros
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    const delays = [0, 0.075, 0.15, 0.23, 0.34];
    notes.forEach((n, i) => {
      this.playTone({
        type: 'triangle',
        freqStart: n,
        freqEnd: n * 1.01,
        duration: i === notes.length - 1 ? 0.42 : 0.16,
        gain: 0.17,
        delay: delays[i]
      });
      this.playTone({
        type: 'sine',
        freqStart: n * 0.5,
        freqEnd: n * 0.5,
        duration: 0.18,
        gain: 0.09,
        delay: delays[i]
      });
    });
  }

  victory() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5];
    const times = [0, 0.1, 0.2, 0.32, 0.48, 0.58];
    notes.forEach((n, i) => {
      this.playTone({ type: 'triangle', freqStart: n, freqEnd: n, duration: i === 5 ? 0.45 : 0.14, gain: 0.16, delay: times[i] });
    });
  }

  heal() {
    // Arpegio cristalino de curación (corazón / botiquín)
    [587.33, 783.99, 1046.5, 1318.5].forEach((f, idx) => {
      this.playTone({ type: 'sine', freqStart: f, freqEnd: f * 1.02, duration: 0.14, gain: 0.13, delay: idx * 0.055 });
    });
  }

  checkpoint() {
    // Fanfarria alegre de bandera checkpoint activada
    const notes = [440, 554.37, 659.25, 880];
    notes.forEach((f, idx) => {
      this.playTone({ type: 'triangle', freqStart: f, freqEnd: f, duration: idx === 3 ? 0.32 : 0.12, gain: 0.16, delay: idx * 0.07 });
    });
  }

  ko() {
    // Descenso arcade al quedarse sin vida antes de reaparecer en el checkpoint
    [392, 330, 261.63, 174.61].forEach((f, idx) => {
      this.playTone({ type: 'sawtooth', freqStart: f, freqEnd: f * 0.88, duration: 0.14, gain: 0.12, delay: idx * 0.08 });
    });
  }

  lavaBurn() {
    // Chisporroteo + brinco ardiente al tocar la lava ascendente!
    this.playNoise({ duration: 0.18, gain: 0.16, filterFreq: 1600 });
    this.playTone({ type: 'sawtooth', freqStart: 240, freqEnd: 760, duration: 0.16, gain: 0.14 });
    this.playTone({ type: 'triangle', freqStart: 420, freqEnd: 920, duration: 0.14, gain: 0.1, delay: 0.04 });
  }

  countdownTick(urgent = false) {
    this.playTone({
      type: urgent ? 'square' : 'triangle',
      freqStart: urgent ? 880 : 620,
      freqEnd: urgent ? 840 : 600,
      duration: 0.09,
      gain: urgent ? 0.12 : 0.08
    });
  }

  warp() {
    this.playTone({ type: 'sine', freqStart: 320, freqEnd: 1180, duration: 0.16, gain: 0.15 });
    this.playTone({ type: 'triangle', freqStart: 1180, freqEnd: 460, duration: 0.18, gain: 0.13, delay: 0.11 });
  }

  mudSplat() {
    this.playNoise({ duration: 0.18, gain: 0.16, filterFreq: 460 });
    this.playTone({ type: 'sine', freqStart: 195, freqEnd: 78, duration: 0.19, gain: 0.16 });
  }

  windBlast() {
    this.playNoise({ duration: 0.22, gain: 0.17, filterFreq: 1850 });
    this.playTone({ type: 'triangle', freqStart: 420, freqEnd: 150, duration: 0.18, gain: 0.11 });
  }

  splash() {
    this.playNoise({ duration: 0.2, gain: 0.13, filterFreq: 950 });
    this.playTone({ type: 'sine', freqStart: 280, freqEnd: 520, duration: 0.14, gain: 0.1 });
  }

  bubbleAir() {
    this.playTone({ type: 'sine', freqStart: 540, freqEnd: 1120, duration: 0.11, gain: 0.14 });
    this.playTone({ type: 'triangle', freqStart: 880, freqEnd: 1420, duration: 0.12, gain: 0.11, delay: 0.06 });
  }

  bossRoar() {
    this.playNoise({ duration: 0.42, gain: 0.18, filterFreq: 520 });
    this.playTone({ type: 'sawtooth', freqStart: 135, freqEnd: 48, duration: 0.44, gain: 0.17 });
    this.playTone({ type: 'square', freqStart: 92, freqEnd: 38, duration: 0.36, gain: 0.1, delay: 0.05 });
  }
}
