/* script.js */
/* ═════════════════════════════════════════════
   A NEW YEAR, A NEW CHAPTER ✨ (Cousins Edition)
   Memory Rainfall — JS-driven falling photos
   ═════════════════════════════════════════════ */
const CONFIG = {
  targetDateISO: '2027-01-01T00:00:00+05:30',

  // 32 photos — i1.jpeg ... i32.jpeg
  photoCount: 32,
  photoPrefix: 'i',
  photoExtension: 'jpeg',

  // Rain tuning
  rainMaxConcurrent: 9,        // how many photos fall at once
  rainFallDurationMin: 7.5,    // seconds for a photo to cross the stage
  rainFallDurationMax: 12.5,
  rainSpawnMinMs: 380,         // gap between new photos
  rainSpawnMaxMs: 850,
  rainPhotoWidthMin: 88,       // px on small screens
  rainPhotoWidthMax: 160,
  rainInitialBurst: 5          // photos that appear immediately on entry
};

/* ═════════════════════════════════════════════
   SOUND ENGINE (unchanged)
   ═════════════════════════════════════════════ */
class SoundEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.sfxGain = null;
    this.musicGain = null;
    this.audioEl = null;
    this.fireworksAudioEl = null;
    this.fireworksRecordingFailed = false;
    this.isMusicPlaying = false;
    this.usingSynth = false;
    this.synthTimer = null;
    this.synthStep = 0;
    this.musicRequested = false;
    this.mp3Failed = false;
    this.initialized = false;
    this.toggleBtn = null;
    this.musicLabel = null;
  }

  initUI() {
    this.toggleBtn = document.getElementById('music-toggle');
    this.musicLabel = this.toggleBtn?.querySelector('.music-label');
    this.toggleBtn?.addEventListener('click', () => {
      this.ensureContext();
      if (this.isMusicPlaying) this.stopMusic(true);
      else this.startMusic();
    });
  }

  ensureContext() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return this.ctx;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    this.ctx = new AudioCtx();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = 0.9;
    this.masterGain.connect(this.ctx.destination);
    this.sfxGain = this.ctx.createGain();
    this.sfxGain.gain.value = 0.55;
    this.sfxGain.connect(this.masterGain);
    this.musicGain = this.ctx.createGain();
    this.musicGain.gain.value = 0.28;
    this.musicGain.connect(this.masterGain);
    this.initialized = true;

    if (!this.fireworksAudioEl && !this.fireworksRecordingFailed) {
      this.fireworksAudioEl = new Audio('assets/fireworks.mp3');
      this.fireworksAudioEl.loop = true;
      this.fireworksAudioEl.preload = 'auto';
      this.fireworksAudioEl.volume = 0.78;
      this.fireworksAudioEl.addEventListener('error', () => { this.fireworksRecordingFailed = true; });
    }

    if (!this.audioEl && !this.mp3Failed) {
      this.audioEl = new Audio('background-music.mp3');
      this.audioEl.loop = true;
      this.audioEl.preload = 'auto';
      this.audioEl.volume = 0.5;
      this.audioEl.addEventListener('error', () => {
        this.mp3Failed = true;
        if (this.musicRequested) this.startSynthMusic();
      });
    }
    return this.ctx;
  }

  playTone(freq, duration, type = 'sine', gainValue = 0.14, delay = 0, slideTo = null) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainValue, now + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + duration + 0.03);
  }

  playChime() {
    if (!this.ctx) return;
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      this.playTone(f, 0.65, 'sine', 0.12, i * 0.085);
      this.playTone(f / 2, 0.75, 'triangle', 0.055, i * 0.085);
    });
  }

  playPageTurn() {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const bufferSize = Math.floor(ctx.sampleRate * 0.32);
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.sin((i / bufferSize) * Math.PI);
    }
    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(420, now);
    filter.frequency.exponentialRampToValueAtTime(1400, now + 0.22);
    filter.Q.value = 1.1;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.13, now + 0.06);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    noise.start(now);
    noise.stop(now + 0.34);
    this.playTone(170, 0.16, 'sine', 0.08, 0.05, 110);
  }

  playPop() {
    if (!this.ctx) return;
    this.playTone(560, 0.14, 'sine', 0.12, 0, 840);
  }

  playSparkle() {
    if (!this.ctx) return;
    [880, 1108.7, 1318.5, 1760, 2217.5].forEach((f, i) => {
      this.playTone(f, 0.5, 'sine', 0.09, i * 0.06);
    });
  }

  playFireworkBurst() {
    if (!this.ctx || !this.sfxGain) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const duration = 1.35 + Math.random() * 0.55;
    const base = 0.72 + Math.random() * 0.48;

    const rocket = ctx.createOscillator();
    const rocketGain = ctx.createGain();
    const rocketFilter = ctx.createBiquadFilter();
    rocket.type = 'sawtooth';
    rocket.frequency.setValueAtTime(360 + Math.random() * 180, now);
    rocket.frequency.exponentialRampToValueAtTime(1250 + Math.random() * 500, now + 0.42);
    rocketFilter.type = 'bandpass';
    rocketFilter.frequency.value = 1250;
    rocketFilter.Q.value = 1.8;
    rocketGain.gain.setValueAtTime(0.0001, now);
    rocketGain.gain.exponentialRampToValueAtTime(0.045 * base, now + 0.12);
    rocketGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.48);
    rocket.connect(rocketFilter);
    rocketFilter.connect(rocketGain);
    rocketGain.connect(this.sfxGain);
    rocket.start(now);
    rocket.stop(now + 0.5);

    const boom = ctx.createOscillator();
    const boomGain = ctx.createGain();
    boom.type = 'sine';
    boom.frequency.setValueAtTime(95 + Math.random() * 35, now + 0.36);
    boom.frequency.exponentialRampToValueAtTime(34, now + 1.0);
    boomGain.gain.setValueAtTime(0.0001, now + 0.34);
    boomGain.gain.exponentialRampToValueAtTime(0.24 * base, now + 0.39);
    boomGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.25);
    boom.connect(boomGain);
    boomGain.connect(this.sfxGain);
    boom.start(now + 0.34);
    boom.stop(now + 1.28);

    const length = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const channel = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      const t = i / length;
      const envelope = Math.pow(1 - t, 2.2) * (Math.random() > 0.12 ? 1 : 0.22);
      channel[i] = (Math.random() * 2 - 1) * envelope;
    }
    const noise = ctx.createBufferSource();
    const highPass = ctx.createBiquadFilter();
    const crackleGain = ctx.createGain();
    noise.buffer = buffer;
    highPass.type = 'highpass';
    highPass.frequency.value = 850 + Math.random() * 500;
    crackleGain.gain.setValueAtTime(0.0001, now + 0.37);
    crackleGain.gain.exponentialRampToValueAtTime(0.20 * base, now + 0.43);
    crackleGain.gain.exponentialRampToValueAtTime(0.0001, now + duration + 0.38);
    noise.connect(highPass);
    highPass.connect(crackleGain);
    crackleGain.connect(this.sfxGain);
    noise.start(now + 0.37);
    noise.stop(now + duration + 0.4);
  }

  playFireworks() {
    [0, 0.32, 0.68].forEach((delay) => setTimeout(() => this.playFireworkBurst(), delay * 1000));
  }

  startMusic() {
    this.musicRequested = true;
    this.ensureContext();
    if (this.isMusicPlaying) return;
    if (this.audioEl && !this.mp3Failed) {
      const playPromise = this.audioEl.play();
      if (playPromise && typeof playPromise.then === 'function') {
        playPromise.then(() => {
          this.isMusicPlaying = true;
          this.usingSynth = false;
          this.updateUI(true);
        }).catch(() => {
          this.mp3Failed = true;
          this.startSynthMusic();
        });
      } else {
        this.isMusicPlaying = true;
        this.usingSynth = false;
        this.updateUI(true);
      }
    } else {
      this.startSynthMusic();
    }
  }

  startSynthMusic() {
    if (!this.ctx) return;
    if (this.isMusicPlaying && this.usingSynth) return;
    this.isMusicPlaying = true;
    this.usingSynth = true;
    this.updateUI(true);

    const chords = [
      { bass: 130.81, notes: [261.63, 329.63, 392.00, 493.88] },
      { bass: 110.00, notes: [220.00, 261.63, 329.63, 392.00] },
      { bass: 87.31, notes: [174.61, 220.00, 261.63, 329.63] },
      { bass: 98.00, notes: [196.00, 246.94, 293.66, 329.63] }
    ];
    const pattern = [0, 2, 1, 3, 2, 1, 0, 2, 1, 3, 2, 0];
    const stepMs = 290;

    const playSynthStep = () => {
      if (!this.isMusicPlaying || !this.usingSynth || !this.ctx) return;
      const chordIdx = Math.floor(this.synthStep / pattern.length) % chords.length;
      const chord = chords[chordIdx];
      const noteIdx = pattern[this.synthStep % pattern.length];
      const freq = chord.notes[noteIdx];
      const now = this.ctx.currentTime;

      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const filter = this.ctx.createBiquadFilter();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      filter.type = 'lowpass';
      filter.frequency.value = 1700;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.085, now + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.15);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.musicGain);
      osc.start(now);
      osc.stop(now + 1.2);

      if (this.synthStep % pattern.length === 0) {
        const bassOsc = this.ctx.createOscillator();
        const bassGain = this.ctx.createGain();
        bassOsc.type = 'triangle';
        bassOsc.frequency.setValueAtTime(chord.bass, now);
        bassGain.gain.setValueAtTime(0.0001, now);
        bassGain.gain.exponentialRampToValueAtTime(0.075, now + 0.08);
        bassGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.6);
        bassOsc.connect(bassGain);
        bassGain.connect(this.musicGain);
        bassOsc.start(now);
        bassOsc.stop(now + 1.65);
      }
      this.synthStep++;
    };

    if (this.synthTimer) clearInterval(this.synthTimer);
    playSynthStep();
    this.synthTimer = setInterval(playSynthStep, stepMs);
  }

  stopMusic(manual = false) {
    this.isMusicPlaying = false;
    if (manual) this.musicRequested = false;
    if (this.audioEl) this.audioEl.pause();
    if (this.synthTimer) { clearInterval(this.synthTimer); this.synthTimer = null; }
    this.updateUI(false);
  }

  updateUI(playing) {
    this.isMusicPlaying = playing;
    if (!this.toggleBtn) return;
    if (playing) {
      this.toggleBtn.classList.add('playing');
      if (this.musicLabel) this.musicLabel.textContent = 'Music On';
    } else {
      this.toggleBtn.classList.remove('playing');
      if (this.musicLabel) this.musicLabel.textContent = 'Music Off';
    }
  }
}

/* ═════════════════════════════════════════════
   APPLICATION STATE
   ═════════════════════════════════════════════ */
const app = {
  sound: new SoundEngine(),
  targetTime: 0,
  countdownTimer: null,
  isPastTarget: false,
  currentPage: 'countdown',

  // Rain state (JS-driven)
  rainRunning: false,
  rainPaused: false,
  rainSpawnTimer: null,
  rainSpawnedCount: 0,
  rainQueue: [],
  rainPhotos: [],          // active photo objects { el, x, y, vy, sway, ... }
  rainRaf: null,
  rainLastTime: 0,
  rainResizeTimeout: null,

  // Canvas
  canvas: null,
  ctx: null,
  stars: [],
  hearts: [],
  particles: [],
  fireworks: [],
  fireworksTimer: null,
  fireworksStopTimer: null,
  fireworksSoundTimer: null,
  fireworksUntil: 0,
  fireworksActive: false,
  canvasRaf: null,
  canvasActive: false
};

/* ═════════════════════════════════════════════
   UTILITIES
   ═════════════════════════════════════════════ */
function pad(n) { return String(Math.max(0, n)).padStart(2, '0'); }

function showToast(message, duration = 3600) {
  const toast = document.getElementById('toast');
  if (!toast) return;
  toast.textContent = message;
  toast.classList.remove('hidden');
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => toast.classList.add('hidden'), duration);
}

function photoSrc(index) {
  return `${CONFIG.photoPrefix}${index + 1}.${CONFIG.photoExtension}`;
}

function rand(min, max) { return Math.random() * (max - min) + min; }

function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/* ═════════════════════════════════════════════
   CANVAS PARTICLES & FIREWORKS (unchanged)
   ═════════════════════════════════════════════ */
function initCanvas() {
  app.canvas = document.getElementById('stars-canvas');
  if (!app.canvas) return;
  app.ctx = app.canvas.getContext('2d');
  resizeCanvas();
  window.addEventListener('resize', resizeCanvas);
  seedCanvasParticles();
  startCanvasLoop();
}

function resizeCanvas() {
  if (!app.canvas) return;
  const dpr = Math.min(window.devicePixelRatio || 1, window.innerWidth < 600 ? 1.5 : 2);
  const width = window.innerWidth;
  const height = window.innerHeight;
  app.canvas.width = Math.floor(width * dpr);
  app.canvas.height = Math.floor(height * dpr);
  app.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  app._canvasW = width;
  app._canvasH = height;
}

function seedCanvasParticles() {
  const w = app._canvasW || window.innerWidth;
  const h = app._canvasH || window.innerHeight;
  app.stars = [];
  app.particles = [];
  app.hearts = [];
  app.fireworks = [];

  const starCount = Math.min(75, Math.floor((w * h) / 13000));
  for (let i = 0; i < starCount; i++) {
    app.stars.push({
      x: Math.random() * w, y: Math.random() * h,
      r: Math.random() * 1.4 + 0.35,
      baseAlpha: Math.random() * 0.65 + 0.2,
      phase: Math.random() * Math.PI * 2,
      speed: Math.random() * 0.02 + 0.008,
      gold: Math.random() > 0.55,
      vx: (Math.random() - 0.5) * 0.06,
      vy: (Math.random() - 0.5) * 0.06
    });
  }

  const particleCount = Math.min(30, Math.floor(w / 30));
  for (let i = 0; i < particleCount; i++) {
    app.particles.push({
      x: Math.random() * w, y: Math.random() * h,
      r: Math.random() * 1.6 + 0.6,
      vy: -(Math.random() * 0.22 + 0.06),
      vx: (Math.random() - 0.5) * 0.15,
      alpha: Math.random() * 0.45 + 0.12,
      pulse: Math.random() * Math.PI * 2
    });
  }

  const heartCount = Math.min(8, Math.floor(w / 100));
  for (let i = 0; i < heartCount; i++) {
    app.hearts.push({
      x: Math.random() * w, y: h + Math.random() * h * 0.5,
      size: Math.random() * 7 + 4.5,
      vy: -(Math.random() * 0.32 + 0.14),
      vx: (Math.random() - 0.5) * 0.22,
      alpha: Math.random() * 0.28 + 0.14,
      swayPhase: Math.random() * Math.PI * 2,
      swaySpeed: Math.random() * 0.012 + 0.006
    });
  }
}

function spawnFireworksBurst(count = 60, originX = null, originY = null) {
  const w = app._canvasW || window.innerWidth;
  const h = app._canvasH || window.innerHeight;
  const cx = originX ?? (w * (0.22 + Math.random() * 0.56));
  const cy = originY ?? (h * (0.18 + Math.random() * 0.38));
  const colors = ['#fff3d1', '#f3c976', '#e8b3b8', '#d48c94', '#ffe9a8', '#f7d695'];

  for (let i = 0; i < count; i++) {
    const angle = (Math.PI * 2 * i) / count + Math.random() * 0.3;
    const speed = Math.random() * 5.2 + 1.4;
    app.fireworks.push({
      x: cx + (Math.random() - 0.5) * 40,
      y: cy + (Math.random() - 0.5) * 30,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 1,
      decay: Math.random() * 0.016 + 0.01,
      size: Math.random() * 2.4 + 1,
      color: colors[Math.floor(Math.random() * colors.length)],
      gravity: 0.035
    });
  }
}

function startCanvasLoop() {
  if (app.canvasActive) return;
  app.canvasActive = true;
  app.lastFrameTime = performance.now();
  const loop = (now) => {
    if (!app.canvasActive) { app.canvasRaf = null; return; }
    const dt = Math.min((now - app.lastFrameTime) / 16.6667, 2.5);
    app.lastFrameTime = now;
    drawCanvas(dt);
    app.canvasRaf = requestAnimationFrame(loop);
  };
  app.canvasRaf = requestAnimationFrame(loop);
}

function stopCanvasLoop() {
  app.canvasActive = false;
  if (app.canvasRaf) { cancelAnimationFrame(app.canvasRaf); app.canvasRaf = null; }
}

function drawCanvas(dt) {
  if (!app.ctx || !app._canvasW || !app._canvasH) return;
  const ctx = app.ctx;
  const w = app._canvasW;
  const h = app._canvasH;
  ctx.clearRect(0, 0, w, h);

  for (const s of app.stars) {
    s.phase += s.speed * dt;
    s.x += s.vx * dt; s.y += s.vy * dt;
    if (s.x < -4) s.x = w + 4; if (s.x > w + 4) s.x = -4;
    if (s.y < -4) s.y = h + 4; if (s.y > h + 4) s.y = -4;
    const alpha = s.baseAlpha * (0.55 + 0.45 * Math.sin(s.phase));
    const color = s.gold ? '241, 204, 136' : '230, 238, 255';
    ctx.beginPath();
    ctx.fillStyle = `rgba(${color}, ${alpha})`;
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
    if (s.r > 1.05) {
      ctx.beginPath();
      ctx.fillStyle = `rgba(${color}, ${alpha * 0.16})`;
      ctx.arc(s.x, s.y, s.r * 3.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  for (const p of app.particles) {
    p.y += p.vy * dt; p.x += p.vx * dt;
    p.pulse += 0.025 * dt;
    if (p.y < -10) { p.y = h + 10; p.x = Math.random() * w; }
    const a = p.alpha * (0.55 + 0.45 * Math.sin(p.pulse));
    ctx.beginPath();
    ctx.fillStyle = `rgba(246, 215, 155, ${a})`;
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
  }

  for (const ht of app.hearts) {
    ht.y += ht.vy * dt;
    ht.swayPhase += ht.swaySpeed * dt;
    ht.x += (ht.vx + Math.sin(ht.swayPhase) * 0.22) * dt;
    if (ht.y < -25) { ht.y = h + 25; ht.x = Math.random() * w; }
    if (ht.x < -25) ht.x = w + 25;
    if (ht.x > w + 25) ht.x = -25;
    drawHeart(ctx, ht.x, ht.y, ht.size, `rgba(235, 150, 160, ${ht.alpha})`);
  }

  if (app.fireworks.length > 0) {
    for (let i = app.fireworks.length - 1; i >= 0; i--) {
      const f = app.fireworks[i];
      f.x += f.vx * dt; f.y += f.vy * dt;
      f.vy += f.gravity * dt;
      f.vx *= 0.985; f.vy *= 0.985;
      f.life -= f.decay * dt;
      if (f.life <= 0) { app.fireworks.splice(i, 1); continue; }
      ctx.beginPath();
      ctx.globalAlpha = Math.max(0, f.life);
      ctx.fillStyle = f.color;
      ctx.arc(f.x, f.y, f.size * f.life + 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
}

function drawHeart(ctx, x, y, size, fillStyle) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 16, size / 16);
  ctx.beginPath();
  ctx.moveTo(0, 5);
  ctx.bezierCurveTo(-12, -5, -8, -14, 0, -8);
  ctx.bezierCurveTo(8, -14, 12, -5, 0, 5);
  ctx.closePath();
  ctx.fillStyle = fillStyle;
  ctx.fill();
  ctx.restore();
}

/* ═════════════════════════════════════════════
   COUNTDOWN LOGIC (unchanged)
   ═════════════════════════════════════════════ */
function startCountdown() {
  app.targetTime = new Date(CONFIG.targetDateISO).getTime();
  const now = Date.now();
  if (now >= app.targetTime) {
    app.isPastTarget = true;
    showCountdownCompletedState();
    return;
  }
  app.isPastTarget = false;
  updateCountdownTick();
  clearInterval(app.countdownTimer);
  app.countdownTimer = setInterval(() => {
    const remaining = app.targetTime - Date.now();
    if (remaining <= 0) {
      clearInterval(app.countdownTimer);
      handleCountdownReachedZero();
    } else {
      updateCountdownTick();
    }
  }, 1000);
}

function updateCountdownTick() {
  const now = Date.now();
  const diff = Math.max(0, app.targetTime - now);
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((diff / (1000 * 60)) % 60);
  const seconds = Math.floor((diff / 1000) % 60);
  const dEl = document.getElementById('days');
  const hEl = document.getElementById('hours');
  const mEl = document.getElementById('minutes');
  const sEl = document.getElementById('seconds');
  if (dEl) dEl.textContent = pad(days);
  if (hEl) hEl.textContent = pad(hours);
  if (mEl) mEl.textContent = pad(minutes);
  if (sEl) sEl.textContent = pad(seconds);
}

function showCountdownCompletedState() {
  const clockWrap = document.getElementById('clock-wrap');
  const completeBox = document.getElementById('countdown-complete');
  ['days', 'hours', 'minutes', 'seconds'].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.textContent = '00';
  });
  clockWrap?.classList.add('completed');
  completeBox?.classList.remove('hidden');
}

function startFireworksAudioLoop() {
  if (!app.fireworksActive || !app.sound.ctx) return;
  if (app.sound.ctx.state === 'suspended') {
    app.sound.ctx.resume().then(() => startFireworksAudioLoop()).catch(() => {});
    return;
  }
  if (app.sound.ctx.state !== 'running') return;

  const recording = app.sound.fireworksAudioEl;
  if (recording && !app.sound.fireworksRecordingFailed) {
    if (!app.fireworksAudioAttempted) {
      app.fireworksAudioAttempted = true;
      const playPromise = recording.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {
          app.sound.fireworksRecordingFailed = true;
          startFireworksSynthFallback();
        });
      }
    }
    return;
  }
  startFireworksSynthFallback();
}

function startFireworksSynthFallback() {
  if (!app.fireworksActive || !app.sound.ctx || app.sound.ctx.state !== 'running' || app.fireworksSoundTimer) return;
  app.sound.playFireworkBurst();
  app.fireworksSoundTimer = setInterval(() => {
    if (app.fireworksActive && app.sound.ctx?.state === 'running') {
      app.sound.playFireworkBurst();
    }
  }, 1550);
}

function launchFireworksCelebration(durationMs = 20000) {
  if (app.fireworksActive) {
    app.fireworksUntil = Math.max(app.fireworksUntil, Date.now() + durationMs);
    startFireworksAudioLoop();
    return;
  }
  app.fireworksActive = true;
  app.fireworksAudioAttempted = false;
  app.fireworksUntil = Date.now() + durationMs;
  startCanvasLoop();

  const burstSize = 42;
  const launchBurst = () => {
    if (!app.fireworksActive || Date.now() >= app.fireworksUntil) return;
    const w = app._canvasW || window.innerWidth;
    const h = app._canvasH || window.innerHeight;
    const positions = [
      [w * (0.16 + Math.random() * 0.12), h * (0.20 + Math.random() * 0.24)],
      [w * (0.42 + Math.random() * 0.16), h * (0.12 + Math.random() * 0.25)],
      [w * (0.70 + Math.random() * 0.12), h * (0.18 + Math.random() * 0.25)]
    ];
    const count = 1 + (Math.random() > 0.72 ? 1 : 0);
    for (let i = 0; i < count; i++) {
      const [x, y] = positions[Math.floor(Math.random() * positions.length)];
      spawnFireworksBurst(burstSize + Math.floor(Math.random() * 18), x, y);
    }
  };

  launchBurst();
  app.fireworksTimer = setInterval(launchBurst, 900);
  startFireworksAudioLoop();

  app.fireworksStopTimer = setTimeout(() => {
    app.fireworksActive = false;
    clearInterval(app.fireworksTimer);
    clearInterval(app.fireworksSoundTimer);
    if (app.sound.fireworksAudioEl) {
      app.sound.fireworksAudioEl.pause();
      app.sound.fireworksAudioEl.currentTime = 0;
    }
    app.fireworksAudioAttempted = false;
    app.fireworksTimer = null;
    app.fireworksSoundTimer = null;
    app.fireworksStopTimer = null;
    app.fireworksUntil = 0;
    setTimeout(() => {
      if (app.currentPage !== 'countdown') stopCanvasLoop();
    }, 2200);
  }, durationMs);
}

function handleCountdownReachedZero() {
  showCountdownCompletedState();
  launchFireworksCelebration(20000);
  setTimeout(() => {
    if (app.currentPage === 'countdown') {
      goToPage('wish', { fromComplete: true });
    }
  }, 2400);
}

/* ═════════════════════════════════════════════
   PAGE NAVIGATION
   ═════════════════════════════════════════════ */
function goToPage(pageName, options = {}) {
  const pageMap = {
    countdown: document.getElementById('page-countdown'),
    wish: document.getElementById('page-wish'),
    slideshow: document.getElementById('page-slideshow')
  };

  Object.keys(pageMap).forEach((key) => {
    const el = pageMap[key];
    if (!el) return;
    el.classList.toggle('active', key === pageName);
  });

  app.currentPage = pageName;

  if (pageName === 'countdown' || app.fireworksActive) {
    startCanvasLoop();
  } else {
    stopCanvasLoop();
  }

  const toggle = document.getElementById('music-toggle');
  if (toggle) toggle.classList.toggle('on-light', pageName !== 'countdown');

  if (pageName === 'wish') {
    const wishPage = document.getElementById('page-wish');
    if (wishPage) wishPage.scrollTop = 0;
  }

  if (pageName === 'slideshow') {
    // Wait a tick so layout has dimensions before we start spawning
    requestAnimationFrame(() => startRainfall());
  } else {
    stopRainfall();
  }
}

/* ═════════════════════════════════════════════
   WISH PAGE INTERACTIONS
   ═════════════════════════════════════════════ */
function setupWishInteractions() {
  const waxSeal = document.getElementById('wax-seal');
  if (waxSeal) {
    const showSecret = () => {
      app.sound.ensureContext();
      app.sound.playSparkle();
      showToast('You are all my favourite people, always ✨', 3200);
    };
    waxSeal.addEventListener('click', showSecret);
    waxSeal.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); showSecret(); }
    });
  }
}

/* ═════════════════════════════════════════════
   MEMORY RAINFALL — JS-DRIVEN (RAF)
   ═════════════════════════════════════════════ */
function rainLayerEl() { return document.getElementById('rain-layer'); }
function rainStageEl() { return document.getElementById('rain-stage'); }

function getRainPhotoWidth() {
  const stage = rainStageEl();
  const stageW = stage ? stage.clientWidth : window.innerWidth;
  const based = stageW * 0.15;
  const max = stageW < 600 ? CONFIG.rainPhotoWidthMax * 0.72 : CONFIG.rainPhotoWidthMax;
  return Math.max(CONFIG.rainPhotoWidthMin, Math.min(max, based));
}

function buildRainQueue() {
  app.rainQueue = shuffle([...Array(CONFIG.photoCount).keys()]);
}

function startRainfall() {
  stopRainfall();
  const layer = rainLayerEl();
  const stage = rainStageEl();
  if (!layer || !stage) return;

  layer.innerHTML = '';
  app.rainSpawnedCount = 0;
  app.rainRunning = true;
  app.rainPaused = false;
  buildRainQueue();

  // Preload a handful so first drops are instant
  for (let i = 0; i < Math.min(6, CONFIG.photoCount); i++) {
    const img = new Image();
    img.src = photoSrc(app.rainQueue[i]);
  }

  // Initial burst so the stage is immediately lively
  for (let i = 0; i < CONFIG.rainInitialBurst; i++) {
    const p = spawnRainPhoto();
    if (p) {
      // Distribute the burst vertically so they aren't all at the very top
      const stageH = stage.clientHeight;
      p.y = -p.h - rand(0, stageH * 0.9);
      p.el.style.transform = `translate3d(${p.x}px, ${p.y}px, 0) rotate(${p.rotation}deg)`;
    }
  }

  scheduleNextSpawn();
  startRainLoop();
  updateRainToggleLabel();
}

function scheduleNextSpawn() {
  if (!app.rainRunning) return;
  clearTimeout(app.rainSpawnTimer);
  const delay = rand(CONFIG.rainSpawnMinMs, CONFIG.rainSpawnMaxMs);
  app.rainSpawnTimer = setTimeout(() => {
    if (!app.rainRunning || app.rainPaused) { scheduleNextSpawn(); return; }
    if (app.rainPhotos.length < CONFIG.rainMaxConcurrent) {
      spawnRainPhoto();
    }
    scheduleNextSpawn();
  }, delay);
}

function spawnRainPhoto() {
  const layer = rainLayerEl();
  const stage = rainStageEl();
  if (!layer || !stage) return null;

  const stageW = stage.clientWidth;
  const stageH = stage.clientHeight;
  if (stageW === 0 || stageH === 0) return null;

  // Recycle the queue when we've dropped all 32
  if (app.rainSpawnedCount >= CONFIG.photoCount) {
    app.rainSpawnedCount = 0;
    buildRainQueue();
  }

  const photoIndex = app.rainQueue[app.rainSpawnedCount % app.rainQueue.length];
  app.rainSpawnedCount++;

  const w = getRainPhotoWidth() * rand(0.82, 1.18);
  const aspect = rand(0.72, 1.35);
  const h = w / aspect;

  const margin = Math.max(10, stageW * 0.04);
  const maxLeft = Math.max(margin, stageW - w - margin);
  const x = rand(margin, maxLeft);
  const startY = -(h + rand(10, 60));

  // Duration → velocity in px per second
  const durationSec = rand(CONFIG.rainFallDurationMin, CONFIG.rainFallDurationMax);
  const totalDistance = stageH + h + 120;
  const vy = totalDistance / durationSec; // px/sec

  const el = document.createElement('button');
  el.type = 'button';
  el.className = 'rain-photo';
  el.dataset.photoIndex = String(photoIndex);
  el.setAttribute('aria-label', `Open memory ${photoIndex + 1}`);
  el.style.width = `${w}px`;
  el.style.height = `${h}px`;
  el.style.left = '0px';
  el.style.top = '0px';
  // Disable the CSS keyframe animation — JS drives the transform
  el.style.animation = 'none';
  el.style.transform = `translate3d(${x}px, ${startY}px, 0) rotate(0deg)`;
  el.style.opacity = '0';

  const img = document.createElement('img');
  img.src = photoSrc(photoIndex);
  img.alt = `Memory ${photoIndex + 1}`;
  img.decoding = 'async';
  img.loading = 'eager';

  img.addEventListener('error', () => {
    img.style.display = 'none';
    el.style.background = 'linear-gradient(145deg, #3a2418, #1a0f0a)';
    el.style.display = 'flex';
    el.style.alignItems = 'center';
    el.style.justifyContent = 'center';
    el.style.color = '#f8e3b5';
    el.style.fontFamily = 'Caveat, cursive';
    el.style.fontSize = '1.1rem';
    el.textContent = `Memory ${photoIndex + 1} ✨`;
  });

  el.appendChild(img);

  el.addEventListener('click', (e) => {
    e.stopPropagation();
    openLightbox(photoIndex);
  });

  // Hover pause
  el.addEventListener('mouseenter', () => {
    const p = app.rainPhotos.find((item) => item.el === el);
    if (p) p.hoverPaused = true;
  });
  el.addEventListener('mouseleave', () => {
    const p = app.rainPhotos.find((item) => item.el === el);
    if (p) p.hoverPaused = false;
  });

  layer.appendChild(el);

  const obj = {
    el,
    img,
    w, h,
    x,
    y: startY,
    baseX: x,
    vy,
    rotation: rand(-14, 14),
    rotSpeed: rand(-8, 8),        // deg per second
    swayAmp: rand(6, 26),
    swayPhase: rand(0, Math.PI * 2),
    swaySpeed: rand(0.6, 1.4),    // radians per second
    age: 0,
    hoverPaused: false
  };

  app.rainPhotos.push(obj);
  return obj;
}

function startRainLoop() {
  if (app.rainRaf) return;
  app.rainLastTime = performance.now();

  const loop = (now) => {
    if (!app.rainRunning) {
      app.rainRaf = null;
      return;
    }
    const dtMs = Math.min(now - app.rainLastTime, 50); // clamp big jumps
    app.rainLastTime = now;
    const dt = dtMs / 1000;

    const stage = rainStageEl();
    const stageH = stage ? stage.clientHeight : window.innerHeight;

    for (let i = app.rainPhotos.length - 1; i >= 0; i--) {
      const p = app.rainPhotos[i];
      p.age += dt;

      if (!app.rainPaused && !p.hoverPaused) {
        p.y += p.vy * dt;
        p.swayPhase += p.swaySpeed * dt;
        p.rotation += p.rotSpeed * dt;
      }

      const swayX = Math.sin(p.swayPhase) * p.swayAmp;

      // Fade in over first 0.5s, fade out near the bottom
      let opacity = 1;
      if (p.age < 0.5) opacity = p.age / 0.5;
      const bottomFadeStart = stageH * 0.82;
      if (p.y > bottomFadeStart) {
        const t = (p.y - bottomFadeStart) / (stageH * 0.18 + p.h);
        opacity = Math.max(0, 1 - t);
      }

      p.el.style.opacity = String(Math.max(0, Math.min(1, opacity)));
      p.el.style.transform =
        `translate3d(${p.baseX + swayX}px, ${p.y}px, 0) rotate(${p.rotation}deg)`;

      // Remove once fully below the stage
      if (p.y - p.h > stageH + 40) {
        p.el.remove();
        app.rainPhotos.splice(i, 1);
      }
    }

    app.rainRaf = requestAnimationFrame(loop);
  };

  app.rainRaf = requestAnimationFrame(loop);
}

function stopRainfall() {
  app.rainRunning = false;
  app.rainPaused = false;
  clearTimeout(app.rainSpawnTimer);
  app.rainSpawnTimer = null;
  if (app.rainRaf) {
    cancelAnimationFrame(app.rainRaf);
    app.rainRaf = null;
  }
  const layer = rainLayerEl();
  if (layer) layer.innerHTML = '';
  app.rainPhotos = [];
  app.rainSpawnedCount = 0;
}

function toggleRainPause() {
  app.rainPaused = !app.rainPaused;
  updateRainToggleLabel();
  if (!app.rainPaused) scheduleNextSpawn();
}

function updateRainToggleLabel() {
  const btn = document.getElementById('rain-toggle');
  if (!btn) return;
  btn.textContent = app.rainPaused ? '▶ Resume Rain' : '⏸ Pause Rain';
}

function replayRainfall() {
  stopRainfall();
  app.sound.ensureContext();
  app.sound.playPageTurn();
  requestAnimationFrame(() => startRainfall());
}

/* ═════════════════════════════════════════════
   LIGHTBOX
   ═════════════════════════════════════════════ */
function openLightbox(photoIndex) {
  const lb = document.getElementById('photo-lightbox');
  const img = document.getElementById('lightbox-img');
  if (!lb || !img) return;
  img.src = photoSrc(photoIndex);
  img.alt = `Memory ${photoIndex + 1}`;
  lb.classList.remove('hidden');
  app.sound.ensureContext();
  app.sound.playPop();
}

function closeLightbox() {
  const lb = document.getElementById('photo-lightbox');
  if (!lb) return;
  lb.classList.add('hidden');
}

/* ═════════════════════════════════════════════
   TRANSITION OVERLAY
   ═════════════════════════════════════════════ */
function openSlideshowWithTransition() {
  const overlay = document.getElementById('transition-overlay');
  if (!overlay) { goToPage('slideshow'); return; }
  app.sound.ensureContext();
  app.sound.playChime();
  overlay.classList.remove('hidden', 'fade-out');
  overlay.setAttribute('aria-hidden', 'false');

  setTimeout(() => {
    goToPage('slideshow');
    app.sound.playPageTurn();
  }, 560);

  setTimeout(() => {
    overlay.classList.add('fade-out');
    setTimeout(() => {
      overlay.classList.add('hidden');
      overlay.setAttribute('aria-hidden', 'true');
    }, 450);
  }, 1300);
}

/* ═════════════════════════════════════════════
   EVENT BINDINGS
   ═════════════════════════════════════════════ */
function setupEventListeners() {
  const unlockFireworksAudio = () => {
    if (!app.sound.ctx) app.sound.ensureContext();
    if (app.sound.ctx?.state === 'suspended') app.sound.ctx.resume();
    if (app.fireworksActive) startFireworksAudioLoop();
  };
  document.addEventListener('pointerdown', unlockFireworksAudio, { passive: true });
  document.addEventListener('keydown', unlockFireworksAudio);

  const runSurprisePreview = (btn) => {
    if (btn.dataset.previewing === 'true') return;
    btn.dataset.previewing = 'true';
    btn.disabled = true;

    app.sound.ensureContext();
    app.sound.playChime();
    if (!app.sound.isMusicPlaying) app.sound.startMusic();
    if (app.sound.ctx?.state === 'suspended') app.sound.ctx.resume();

    launchFireworksCelebration(20000);
    showToast('Two minutes of fireworks, just for you ✨', 2600);

    setTimeout(() => {
      goToPage('wish');
      btn.dataset.previewing = 'false';
      btn.disabled = false;
    }, 2050);
  };

  ['preview-early-btn', 'preview-surprise-btn'].forEach((id) => {
    const btn = document.getElementById(id);
    btn?.addEventListener('click', () => runSurprisePreview(btn));
  });

  const enterComplete = document.getElementById('enter-from-complete');
  enterComplete?.addEventListener('click', () => {
    app.sound.ensureContext();
    app.sound.playChime();
    launchFireworksCelebration(20000);
    goToPage('wish');
  });

  document.getElementById('back-to-countdown')?.addEventListener('click', () => goToPage('countdown'));

  document.getElementById('open-surprise-btn')?.addEventListener('click', () => {
    app.sound.ensureContext();
    if (!app.sound.isMusicPlaying && !app.sound.musicRequested) app.sound.startMusic();
    openSlideshowWithTransition();
  });

  document.getElementById('back-to-wish')?.addEventListener('click', () => goToPage('wish'));

  document.getElementById('rain-toggle')?.addEventListener('click', toggleRainPause);
  document.getElementById('rain-replay')?.addEventListener('click', replayRainfall);

  document.getElementById('lightbox-close')?.addEventListener('click', closeLightbox);
  document.getElementById('photo-lightbox')?.addEventListener('click', (e) => {
    if (e.target.id === 'photo-lightbox') closeLightbox();
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeLightbox();
    if (app.currentPage !== 'slideshow') return;
    if (e.key === ' ') { e.preventDefault(); toggleRainPause(); }
    if (e.key.toLowerCase() === 'r') { e.preventDefault(); replayRainfall(); }
  });

  // Rebuild rain on resize so distances stay correct
  window.addEventListener('resize', () => {
    if (app.currentPage !== 'slideshow') return;
    clearTimeout(app.rainResizeTimeout);
    app.rainResizeTimeout = setTimeout(() => {
      if (app.currentPage === 'slideshow' && app.rainRunning) replayRainfall();
    }, 400);
  });
}

/* ═════════════════════════════════════════════
   INITIALIZATION
   ═════════════════════════════════════════════ */
function init() {
  app.sound.initUI();
  setupWishInteractions();
  initCanvas();
  setupEventListeners();

  app.targetTime = new Date(CONFIG.targetDateISO).getTime();
  const now = Date.now();
  if (now >= app.targetTime) {
    app.isPastTarget = true;
    showCountdownCompletedState();
    updateCountdownTick();
  } else {
    startCountdown();
  }

  setTimeout(() => {
    const loader = document.getElementById('loader');
    loader?.classList.add('fade-out');
    setTimeout(() => loader?.classList.add('hidden'), 820);
    if (app.isPastTarget) {
      goToPage('wish');
      showToast('Happy New Year, Cousins! 🎉', 4200);
    } else {
      goToPage('countdown');
    }
  }, 1250);
}

document.addEventListener('DOMContentLoaded', init);