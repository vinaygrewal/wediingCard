/* ==========================================================================
   Kirti & Atul — Interactive Digital Wedding Invitation
   ========================================================================== */

(() => {
  'use strict';

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ------------------------------------------------------------------------
     Toast Helper
     ------------------------------------------------------------------------ */
  const toastEl = document.getElementById('toast');
  let toastTimer = null;

  function showToast(message) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.remove('is-visible');
    }, 2800);
  }

  /* ------------------------------------------------------------------------
     Background Wedding Song (assets/music.mp3) + Interactive Chime
     ------------------------------------------------------------------------ */
  class WeddingAudioPlayer {
    constructor(src) {
      this.src = src;
      this.track = null;
      this.ctx = null;
      this.isPlaying = false;
    }

    ensureTrack() {
      if (!this.track) {
        this.track = new Audio(this.src);
        this.track.loop = true;
        this.track.preload = 'auto';
      }
      return this.track;
    }

    start() {
      const track = this.ensureTrack();
      this.isPlaying = true;
      const p = track.play();
      if (p && typeof p.then === 'function') {
        p.then(() => {
          if (document.hidden) {
            track.pause();
            this.isPlaying = false;
            updateAudioButton(false);
            return;
          }
          this.isPlaying = true;
          updateAudioButton(true);
        }).catch(() => {
          this.isPlaying = false;
          updateAudioButton(false);
        });
      }
      return true;
    }

    stop() {
      this.isPlaying = false;
      if (this.track) {
        this.track.pause();
      }
    }

    playChime() {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      if (!this.ctx) this.ctx = new AudioCtx();
      if (this.ctx.state === 'suspended') this.ctx.resume();
      const now = this.ctx.currentTime;
      [523.25, 659.25, 783.99].forEach((freq, idx) => {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = freq;
        g.gain.setValueAtTime(0.0001, now + idx * 0.06);
        g.gain.exponentialRampToValueAtTime(0.045, now + idx * 0.06 + 0.04);
        g.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.06 + 1.1);
        osc.connect(g);
        g.connect(this.ctx.destination);
        osc.start(now + idx * 0.06);
        osc.stop(now + idx * 0.06 + 1.15);
      });
    }
  }

  const audio = new WeddingAudioPlayer('assets/music.mp3');
  const audioToggle = document.getElementById('audioToggle');

  function updateAudioButton(playing) {
    if (!audioToggle) return;
    audioToggle.classList.toggle('is-playing', playing);
    audioToggle.setAttribute('aria-pressed', String(playing));
    audioToggle.setAttribute('aria-label', playing ? 'Mute music' : 'Play music');
  }

  if (audioToggle) {
    audioToggle.addEventListener('click', () => {
      if (audio.isPlaying) {
        audio.stop();
        updateAudioButton(false);
      } else {
        audio.start();
        updateAudioButton(true);
      }
    });
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && audio.isPlaying) {
      audio.stop();
      updateAudioButton(false);
    }
  });

  /* ------------------------------------------------------------------------
     Intro Envelope Opening Transition + Scene 1 Palace Doors & Parallax
     ------------------------------------------------------------------------ */
  const introOverlay = document.getElementById('introOverlay');
  const openInviteBtn = document.getElementById('openInviteBtn');
  const sceneDoor = document.getElementById('scene-door');
  const replayDoorsBtn = document.getElementById('replayDoorsBtn');

  function triggerPalaceEntrance(delayMs = 320) {
    if (!sceneDoor) return;
    sceneDoor.classList.add('is-resetting');
    sceneDoor.classList.remove('is-doors-open');
    void sceneDoor.offsetWidth;
    requestAnimationFrame(() => {
      sceneDoor.classList.remove('is-resetting');
      void sceneDoor.offsetWidth;
      setTimeout(() => {
        sceneDoor.classList.add('is-doors-open');
      }, delayMs);
    });
  }

  if (replayDoorsBtn) {
    replayDoorsBtn.addEventListener('click', () => {
      triggerPalaceEntrance(260);
      audio.playChime();
    });
  }

  if (introOverlay && openInviteBtn) {
    document.body.classList.add('is-locked');

    openInviteBtn.addEventListener('click', () => {
      introOverlay.classList.add('is-opening');
      audio.start();
      updateAudioButton(true);

      setTimeout(() => {
        introOverlay.classList.add('is-hidden');
        document.body.classList.remove('is-locked');
        if (sceneDoor) {
          sceneDoor.classList.add('is-entered');
          triggerPalaceEntrance();
        }
        window.scrollTo({ top: 0, behavior: 'auto' });
      }, 950);
    });
  } else if (sceneDoor) {
    sceneDoor.classList.add('is-entered');
    triggerPalaceEntrance();
  }

  // Subtle depth parallax on Scene 1 while scrolling
  if (sceneDoor && !prefersReducedMotion) {
    let tickingParallax = false;
    window.addEventListener('scroll', () => {
      if (tickingParallax) return;
      tickingParallax = true;
      requestAnimationFrame(() => {
        const rect = sceneDoor.getBoundingClientRect();
        if (rect.bottom > 0 && rect.top < window.innerHeight) {
          const progress = Math.max(0, Math.min(1, -rect.top / Math.max(1, rect.height)));
          sceneDoor.style.setProperty('--door-parallax', `${(progress * -28).toFixed(1)}px`);
        }
        tickingParallax = false;
      });
    }, { passive: true });
  }

  /* ------------------------------------------------------------------------
     Scroll-Triggered Scene Reveals & Smooth Scroll Buttons
     ------------------------------------------------------------------------ */
  const scenes = document.querySelectorAll('.scene');
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-entered');
          }
        });
      },
      { threshold: 0.2 }
    );
    scenes.forEach((scene) => observer.observe(scene));
  } else {
    scenes.forEach((scene) => scene.classList.add('is-entered'));
  }

  document.querySelectorAll('[data-scroll-next]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = document.querySelector(btn.getAttribute('data-scroll-next'));
      if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });

  /* ------------------------------------------------------------------------
     Canvas Particle Engine (Motes, Petals, Butterflies, Water Splash)
     ------------------------------------------------------------------------ */
  function resizeCanvasToParent(canvas) {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(1, Math.round(rect.width * dpr));
    const h = Math.max(1, Math.round(rect.height * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    return { w, h, dpr };
  }

  // Scene 1: Ambient Gold Light Motes
  const motesCanvas = document.querySelector('.motes-canvas');
  if (motesCanvas && !prefersReducedMotion) {
    const ctx = motesCanvas.getContext('2d');
    const motes = Array.from({ length: 28 }, () => ({
      x: Math.random(),
      y: 0.35 + Math.random() * 0.55,
      r: 1.5 + Math.random() * 3.2,
      vy: -(0.00025 + Math.random() * 0.00045),
      vx: (Math.random() - 0.5) * 0.0002,
      phase: Math.random() * Math.PI * 2
    }));

    function drawMotes(t) {
      const { w, h, dpr } = resizeCanvasToParent(motesCanvas);
      ctx.clearRect(0, 0, w, h);
      motes.forEach((m) => {
        m.y += m.vy;
        m.x += m.vx + Math.sin(t * 0.001 + m.phase) * 0.00018;
        if (m.y < 0.15) m.y = 0.88;
        if (m.x < 0.1 || m.x > 0.9) m.x = 0.3 + Math.random() * 0.4;

        const alpha = 0.35 + 0.4 * Math.sin(t * 0.002 + m.phase);
        ctx.beginPath();
        ctx.arc(m.x * w, m.y * h, m.r * dpr, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 224, 150, ${Math.max(0.1, alpha)})`;
        ctx.fill();
      });
      requestAnimationFrame(drawMotes);
    }
    requestAnimationFrame(drawMotes);
  }

  // Reusable Burst Particle System
  function createBurstEngine(canvas) {
    if (!canvas) return () => {};
    const ctx = canvas.getContext('2d');
    const particles = [];
    let rafId = null;

    function tick() {
      const { w, h, dpr } = resizeCanvasToParent(canvas);
      ctx.clearRect(0, 0, w, h);

      for (let i = particles.length - 1; i >= 0; i -= 1) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += p.gravity;
        p.rot += p.vRot;
        p.life -= 1;

        if (p.life <= 0 || p.y > h + 40 * dpr) {
          particles.splice(i, 1);
          continue;
        }

        const alpha = Math.min(1, p.life / 35);
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.globalAlpha = alpha;

        if (p.kind === 'butterfly') {
          const wing = Math.sin(p.life * 0.45) * 0.65 + 0.65;
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.ellipse(-p.size * 0.45 * wing, 0, p.size * 0.55 * wing, p.size * 0.75, -0.3, 0, Math.PI * 2);
          ctx.ellipse(p.size * 0.45 * wing, 0, p.size * 0.55 * wing, p.size * 0.75, 0.3, 0, Math.PI * 2);
          ctx.fill();
        } else if (p.kind === 'spark') {
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(0, 0, p.size * 0.45, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // Petal / droplet
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.ellipse(0, 0, p.size, p.size * 0.58, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      if (particles.length > 0) {
        rafId = requestAnimationFrame(tick);
      } else {
        ctx.clearRect(0, 0, w, h);
        rafId = null;
      }
    }

    return function spawn({
      count = 42,
      originX = 0.5,
      originY = 0.25,
      spreadX = 0.7,
      vyMin = -4,
      vyMax = 2,
      gravity = 0.08,
      colors = ['#e58a99', '#f3b7c0', '#f7dfcf', '#d4a857'],
      kind = 'petal',
      sizeRange = [7, 14],
      lifeRange = [90, 155]
    } = {}) {
      if (prefersReducedMotion) return;
      const { w, h, dpr } = resizeCanvasToParent(canvas);
      for (let i = 0; i < count; i += 1) {
        const size = (sizeRange[0] + Math.random() * (sizeRange[1] - sizeRange[0])) * dpr;
        particles.push({
          x: (originX + (Math.random() - 0.5) * spreadX) * w,
          y: (originY + (Math.random() - 0.5) * 0.14) * h,
          vx: (Math.random() - 0.5) * 4.2 * dpr,
          vy: (vyMin + Math.random() * (vyMax - vyMin)) * dpr,
          gravity: gravity * dpr,
          rot: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 0.1,
          size,
          kind,
          color: colors[i % colors.length],
          life: lifeRange[0] + Math.random() * (lifeRange[1] - lifeRange[0])
        });
      }
      if (!rafId) rafId = requestAnimationFrame(tick);
    };
  }

  /* ------------------------------------------------------------------------
     Scene 2: Palace Gallery Painting Canvas Zoom, Crest Petals & Hashtag Copy
     ------------------------------------------------------------------------ */
  const sceneLogo = document.getElementById('scene-logo');
  const gallerySticky = sceneLogo ? sceneLogo.querySelector('.gallery-sticky') : null;
  const paintingCanvas = document.getElementById('paintingCanvas');
  let latestZoomRaw = 0;

  function updateCanvasZoom() {
    if (!sceneLogo || prefersReducedMotion) return;
    const rect = sceneLogo.getBoundingClientRect();
    const stickyH = gallerySticky ? gallerySticky.offsetHeight : window.innerHeight;
    const runway = Math.max(1, rect.height - stickyH);
    const raw = Math.max(0, Math.min(1, -rect.top / runway));
    latestZoomRaw = raw;
    const eased = 1 - Math.pow(1 - raw, 2.2);
    sceneLogo.style.setProperty('--canvas-zoom', eased.toFixed(4));
    sceneLogo.classList.toggle('is-zoomed-in', raw >= 0.92);
  }

  if (sceneLogo && !prefersReducedMotion) {
    let tickingZoom = false;
    const onScrollOrResize = () => {
      if (tickingZoom) return;
      tickingZoom = true;
      requestAnimationFrame(() => {
        updateCanvasZoom();
        tickingZoom = false;
      });
    };
    window.addEventListener('scroll', onScrollOrResize, { passive: true });
    window.addEventListener('resize', onScrollOrResize, { passive: true });
    updateCanvasZoom();

    if (paintingCanvas) {
      paintingCanvas.addEventListener('click', (e) => {
        if (e.target.closest('button')) return;
        if (latestZoomRaw >= 0.9) return;
        const rect = sceneLogo.getBoundingClientRect();
        const stickyH = gallerySticky ? gallerySticky.offsetHeight : window.innerHeight;
        const runway = Math.max(1, rect.height - stickyH);
        window.scrollTo({
          top: window.scrollY + rect.top + runway,
          behavior: 'smooth'
        });
      });
    }
  }

  const burstScene2 = createBurstEngine(document.getElementById('scene2Petals'));
  const showerCrestBtn = document.getElementById('showerCrestBtn');
  const copyHashtagBtn = document.getElementById('copyHashtagBtn');

  if (showerCrestBtn) {
    showerCrestBtn.addEventListener('click', () => {
      burstScene2({
        count: 55,
        originX: 0.5,
        originY: 0.14,
        spreadX: 0.85,
        vyMin: 1,
        vyMax: 4,
        gravity: 0.06,
        colors: ['#e5879a', '#f5bcc5', '#fae6d8', '#d7ae62']
      });
      audio.playChime();
    });
  }

  if (copyHashtagBtn) {
    copyHashtagBtn.addEventListener('click', async () => {
      const tag = '#KirtiWedsAtul';
      try {
        await navigator.clipboard.writeText(tag);
      } catch (_) {
        // Fallback when clipboard API is blocked
      }
      showToast(`Copied ${tag}`);
    });
  }

  /* ------------------------------------------------------------------------
     Scene 3: Autumn → Spring Morph, Seasonal Breeze & Shri Ganesha Blessing
     ------------------------------------------------------------------------ */
  const sceneNames = document.getElementById('scene-names');
  const seasonMorphBtn = document.getElementById('seasonMorphBtn');
  const scene3Canvas = document.getElementById('scene3SeasonCanvas');
  const ganeshaBtn = document.getElementById('ganeshaBtn');
  const ganeshaAura = document.getElementById('ganeshaAura');
  const ganeshaHint = document.getElementById('ganeshaHint');

  let isSpringState = false;
  let seasonTimer = null;
  let scene3Visible = false;
  let scene3Raf = null;
  const ganeshaBursts = [];

  function setSeasonState(toSpring, isReset = false) {
    if (!sceneNames) return;
    isSpringState = toSpring;
    sceneNames.classList.toggle('is-autumn-reset', isReset);
    sceneNames.classList.toggle('is-spring', toSpring);
    if (seasonMorphBtn) {
      seasonMorphBtn.textContent = toSpring
        ? '🍂 Replay Autumn → Spring'
        : '🌸 Bloom into Spring';
    }
  }

  function scheduleAutoBloom(delayMs = 1350) {
    clearTimeout(seasonTimer);
    if (prefersReducedMotion) {
      setSeasonState(true, false);
      return;
    }
    seasonTimer = setTimeout(() => {
      setSeasonState(true, false);
    }, delayMs);
  }

  if (sceneNames) {
    if ('IntersectionObserver' in window) {
      let hasTriggeredInitialMorph = false;
      const s3Observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            scene3Visible = entry.isIntersecting;
            if (entry.isIntersecting && !hasTriggeredInitialMorph) {
              hasTriggeredInitialMorph = true;
              scheduleAutoBloom(1350);
            }
            if (scene3Visible && !scene3Raf && !prefersReducedMotion && scene3Canvas) {
              scene3Raf = requestAnimationFrame(drawScene3Season);
            }
          });
        },
        { threshold: 0.25 }
      );
      s3Observer.observe(sceneNames);
    } else {
      setSeasonState(true, false);
    }
  }

  if (seasonMorphBtn) {
    seasonMorphBtn.addEventListener('click', () => {
      clearTimeout(seasonTimer);
      if (isSpringState) {
        setSeasonState(false, true);
        scheduleAutoBloom(1500);
      } else {
        setSeasonState(true, false);
      }
      audio.playChime();
    });
  }

  // Ambient drifting Autumn leaves / Spring petals + Ganesha blessing sparkles
  const seasonFlakes = Array.from({ length: 20 }, () => ({
    x: Math.random(),
    y: 0.64 + Math.random() * 0.34,
    size: 4 + Math.random() * 5,
    vx: 0.00025 + Math.random() * 0.00045,
    vy: 0.00035 + Math.random() * 0.00055,
    phase: Math.random() * Math.PI * 2,
    rot: Math.random() * Math.PI * 2,
    vRot: (Math.random() - 0.5) * 0.035,
    variant: Math.floor(Math.random() * 4)
  }));

  function spawnGaneshaSparkles() {
    if (prefersReducedMotion || !scene3Canvas) return;
    const { w, h, dpr } = resizeCanvasToParent(scene3Canvas);
    const colors = ['#f3c65f', '#ffe8a3', '#e99aa8', '#ffffff'];
    for (let i = 0; i < 36; i += 1) {
      const angle = (Math.PI * 2 * i) / 36 + Math.random() * 0.2;
      const speed = (1.1 + Math.random() * 2.6) * dpr;
      ganeshaBursts.push({
        x: w * 0.5,
        y: h * 0.092,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed * 0.8 + 0.4 * dpr,
        size: (3 + Math.random() * 4.5) * dpr,
        color: colors[i % colors.length],
        life: 65 + Math.random() * 45
      });
    }
    if (!scene3Raf) scene3Raf = requestAnimationFrame(drawScene3Season);
  }

  function drawScene3Season(t) {
    if (!scene3Canvas) {
      scene3Raf = null;
      return;
    }
    const { w, h, dpr } = resizeCanvasToParent(scene3Canvas);
    const ctx = scene3Canvas.getContext('2d');
    ctx.clearRect(0, 0, w, h);

    const autumnPalette = ['#d47a34', '#e3a13b', '#b85a2a', '#c9883a'];
    const springPalette = ['#f2b5c2', '#fae0e6', '#ffffff', '#e993a8'];

    seasonFlakes.forEach((f) => {
      if (isSpringState) {
        // Gentle upward/diagonal spring blossom drift across the meadow
        f.y -= f.vy * 0.72;
        f.x += f.vx * 0.85 + Math.sin(t * 0.0014 + f.phase) * 0.00028;
        if (f.y < 0.62) {
          f.y = 0.99;
          f.x = Math.random();
        }
      } else {
        // Gentle downward autumn leaf fall
        f.y += f.vy;
        f.x += f.vx + Math.sin(t * 0.0012 + f.phase) * 0.00032;
        if (f.y > 0.99) {
          f.y = 0.63;
          f.x = Math.random() * 0.9;
        }
      }
      if (f.x > 1.04) f.x = -0.03;
      if (f.x < -0.04) f.x = 1.03;
      f.rot += f.vRot;

      const palette = isSpringState ? springPalette : autumnPalette;
      const color = palette[f.variant];
      const edgeFade = Math.min(1, Math.max(0, (f.y - 0.61) * 10));

      ctx.save();
      ctx.translate(f.x * w, f.y * h);
      ctx.rotate(f.rot);
      ctx.globalAlpha = 0.75 * edgeFade;
      ctx.fillStyle = color;
      ctx.beginPath();
      if (isSpringState) {
        ctx.ellipse(0, 0, f.size * dpr, f.size * 0.62 * dpr, 0, 0, Math.PI * 2);
      } else {
        ctx.ellipse(0, 0, f.size * 1.15 * dpr, f.size * 0.45 * dpr, 0, 0, Math.PI * 2);
      }
      ctx.fill();
      ctx.restore();
    });

    for (let i = ganeshaBursts.length - 1; i >= 0; i -= 1) {
      const b = ganeshaBursts[i];
      b.x += b.vx;
      b.y += b.vy;
      b.vy += 0.035 * dpr;
      b.life -= 1;
      if (b.life <= 0) {
        ganeshaBursts.splice(i, 1);
        continue;
      }
      ctx.save();
      ctx.globalAlpha = Math.min(1, b.life / 35);
      ctx.fillStyle = b.color;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.size * 0.55, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    if ((scene3Visible || ganeshaBursts.length > 0) && !prefersReducedMotion) {
      scene3Raf = requestAnimationFrame(drawScene3Season);
    } else {
      scene3Raf = null;
    }
  }

  if (ganeshaBtn && ganeshaAura) {
    ganeshaBtn.addEventListener('click', () => {
      ganeshaAura.classList.add('is-lit');
      if (ganeshaHint) ganeshaHint.classList.add('is-dismissed');
      clearTimeout(seasonTimer);
      setSeasonState(true, false);
      spawnGaneshaSparkles();
      audio.playChime();
      showToast('|| Shri Ganeshaya Namah || — Blessings invoked');
      setTimeout(() => ganeshaAura.classList.remove('is-lit'), 3200);
    });
  }

  /* ------------------------------------------------------------------------
     Scene 4: Gold-Foil Scratch Card & Live Countdown
     ------------------------------------------------------------------------ */
  const scratchWrapper = document.getElementById('scratchWrapper');
  const scratchCanvas = document.getElementById('scratchCanvas');
  const revealDateBtn = document.getElementById('revealDateBtn');
  const burstButterflies = createBurstEngine(document.getElementById('butterflyCanvas'));
  let isScratchCleared = false;

  function revealSaveTheDate() {
    if (isScratchCleared) return;
    isScratchCleared = true;
    if (scratchWrapper) scratchWrapper.classList.add('is-cleared');
    audio.playChime();
    burstButterflies({
      count: 26,
      originX: 0.5,
      originY: 0.58,
      spreadX: 0.42,
      vyMin: -5.5,
      vyMax: -1.5,
      gravity: 0.03,
      kind: 'butterfly',
      colors: ['#e68fa2', '#f0bf6c', '#b79dd6', '#8fc1b5'],
      sizeRange: [10, 16],
      lifeRange: [95, 145]
    });
    burstButterflies({
      count: 30,
      originX: 0.5,
      originY: 0.56,
      spreadX: 0.4,
      vyMin: -4.5,
      vyMax: 1.2,
      gravity: 0.08,
      kind: 'spark',
      colors: ['#f3d088', '#e5879a', '#ffffff'],
      sizeRange: [5, 10],
      lifeRange: [80, 125]
    });
  }

  function paintGoldFoil() {
    if (!scratchCanvas || isScratchCleared) return;
    const rect = scratchCanvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    scratchCanvas.width = Math.round(rect.width * dpr);
    scratchCanvas.height = Math.round(rect.height * dpr);

    const ctx = scratchCanvas.getContext('2d');
    const w = scratchCanvas.width;
    const h = scratchCanvas.height;

    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#c89f58');
    grad.addColorStop(0.32, '#edd093');
    grad.addColorStop(0.55, '#bd9045');
    grad.addColorStop(0.8, '#e8c781');
    grad.addColorStop(1, '#b6873d');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Subtle metallic grain shimmer
    ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
    for (let i = 0; i < 180; i += 1) {
      ctx.fillRect(Math.random() * w, Math.random() * h, 2 * dpr, 2 * dpr);
    }

    // Inner hairline border
    ctx.strokeStyle = 'rgba(255, 248, 228, 0.55)';
    ctx.lineWidth = 2 * dpr;
    ctx.strokeRect(14 * dpr, 14 * dpr, w - 28 * dpr, h - 28 * dpr);

    // Foil monogram & prompt
    ctx.textAlign = 'center';
    ctx.fillStyle = '#5b4339';
    ctx.font = `600 ${Math.round(w * 0.16)}px "Cormorant Garamond", Georgia, serif`;
    ctx.fillText('K & A', w / 2, h * 0.44);

    ctx.font = `700 ${Math.round(w * 0.068)}px "Quattrocento", Georgia, serif`;
    ctx.fillText('SCRATCH TO REVEAL', w / 2, h * 0.56);
    ctx.font = `italic ${Math.round(w * 0.062)}px "Cormorant Garamond", Georgia, serif`;
    ctx.fillText('the Wedding Date', w / 2, h * 0.63);
  }

  if (scratchCanvas) {
    paintGoldFoil();
    window.addEventListener('resize', () => {
      if (!isScratchCleared) paintGoldFoil();
    });

    const ctx = scratchCanvas.getContext('2d');
    let scratching = false;
    let strokes = 0;

    function scratchAt(clientX, clientY) {
      if (isScratchCleared) return;
      const rect = scratchCanvas.getBoundingClientRect();
      const dpr = scratchCanvas.width / rect.width;
      const x = (clientX - rect.left) * dpr;
      const y = (clientY - rect.top) * dpr;

      ctx.save();
      ctx.globalCompositeOperation = 'destination-out';
      ctx.beginPath();
      ctx.arc(x, y, 28 * dpr, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      strokes += 1;
      if (strokes % 10 === 0) {
        const pixels = ctx.getImageData(0, 0, scratchCanvas.width, scratchCanvas.height).data;
        let cleared = 0;
        const step = 16;
        for (let i = 3; i < pixels.length; i += 4 * step) {
          if (pixels[i] < 128) cleared += 1;
        }
        const ratio = cleared / (pixels.length / (4 * step));
        if (ratio >= 0.4) revealSaveTheDate();
      }
    }

    scratchCanvas.addEventListener('pointerdown', (e) => {
      scratching = true;
      scratchCanvas.setPointerCapture(e.pointerId);
      scratchAt(e.clientX, e.clientY);
    });
    scratchCanvas.addEventListener('pointermove', (e) => {
      if (scratching) scratchAt(e.clientX, e.clientY);
    });
    const endScratch = () => { scratching = false; };
    scratchCanvas.addEventListener('pointerup', endScratch);
    scratchCanvas.addEventListener('pointercancel', endScratch);
  }

  if (revealDateBtn) {
    revealDateBtn.addEventListener('click', revealSaveTheDate);
  }

  // Countdown Timer (Tuesday, 9th February 2027, 12:00 PM IST)
  const countdownEl = document.getElementById('countdown');
  const cdDays = document.getElementById('cdDays');
  const cdHours = document.getElementById('cdHours');
  const cdMins = document.getElementById('cdMins');
  const cdSecs = document.getElementById('cdSecs');
  const cdStatus = document.getElementById('cdStatus');

  function updateCountdown() {
    if (!countdownEl) return;
    const targetMs = new Date(countdownEl.dataset.target).getTime();
    const diff = targetMs - Date.now();

    if (diff <= -12 * 3600 * 1000) {
      if (cdDays) cdDays.textContent = '00';
      if (cdHours) cdHours.textContent = '00';
      if (cdMins) cdMins.textContent = '00';
      if (cdSecs) cdSecs.textContent = '00';
      if (cdStatus) cdStatus.textContent = 'Happily married';
      return;
    }

    if (diff <= 0) {
      if (cdDays) cdDays.textContent = '00';
      if (cdHours) cdHours.textContent = '00';
      if (cdMins) cdMins.textContent = '00';
      if (cdSecs) cdSecs.textContent = '00';
      if (cdStatus) cdStatus.textContent = 'Today we celebrate!';
      return;
    }

    const totalSec = Math.floor(diff / 1000);
    const days = Math.floor(totalSec / 86400);
    const hours = Math.floor((totalSec % 86400) / 3600);
    const mins = Math.floor((totalSec % 3600) / 60);
    const secs = totalSec % 60;

    if (cdDays) cdDays.textContent = String(days).padStart(2, '0');
    if (cdHours) cdHours.textContent = String(hours).padStart(2, '0');
    if (cdMins) cdMins.textContent = String(mins).padStart(2, '0');
    if (cdSecs) cdSecs.textContent = String(secs).padStart(2, '0');
    if (cdStatus) cdStatus.textContent = '';
  }

  updateCountdown();
  setInterval(updateCountdown, 1000);

  /* ------------------------------------------------------------------------
     Scene 5: Wedding Mandap Petals
     ------------------------------------------------------------------------ */
  const burstScene5 = createBurstEngine(document.getElementById('scene5Canvas'));
  const mandapShowerBtn = document.getElementById('mandapShowerBtn');

  if (mandapShowerBtn) {
    mandapShowerBtn.addEventListener('click', () => {
      burstScene5({
        count: 64,
        originX: 0.5,
        originY: 0.42,
        spreadX: 0.85,
        vyMin: 0.5,
        vyMax: 3.5,
        gravity: 0.06,
        colors: ['#e54b5a', '#f4a62a', '#ffd265', '#f59aa8']
      });
      audio.playChime();
      showToast('Blessings showered on Kirti & Atul');
    });
  }

  // Scene 5: Add to Calendar menu & .ics download
  const calendarWrap = document.getElementById('calendarWrap');
  const addToCalendarBtn = document.getElementById('addToCalendarBtn');
  const calendarMenu = document.getElementById('calendarMenu');
  const downloadIcsBtn = document.getElementById('downloadIcsBtn');

  function setCalendarMenuOpen(open) {
    if (!calendarMenu || !addToCalendarBtn) return;
    calendarMenu.hidden = !open;
    addToCalendarBtn.setAttribute('aria-expanded', String(open));
  }

  if (addToCalendarBtn && calendarMenu) {
    addToCalendarBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      setCalendarMenuOpen(calendarMenu.hidden);
    });

    document.addEventListener('click', (e) => {
      if (!calendarMenu.hidden && calendarWrap && !calendarWrap.contains(e.target)) {
        setCalendarMenuOpen(false);
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !calendarMenu.hidden) {
        setCalendarMenuOpen(false);
      }
    });
  }

  if (downloadIcsBtn) {
    downloadIcsBtn.addEventListener('click', () => {
      const icsLines = [
        'BEGIN:VCALENDAR',
        'VERSION:2.0',
        'PRODID:-//Kirti Weds Atul//Wedding Invitation//EN',
        'CALSCALE:GREGORIAN',
        'METHOD:PUBLISH',
        'BEGIN:VEVENT',
        'UID:kirti-weds-atul-20270209@kirtimarriage-ebef9.web.app',
        'DTSTAMP:20261207T040000Z',
        'DTSTART:20270209T053000Z',
        'DTEND:20270209T113000Z',
        'SUMMARY:Kirti & Atul — Wedding Ceremony',
        'LOCATION:Singhasan Banquet Hall\\, Tilyar Road\\, Baba Mastnath Nagar\\, Rohtak\\, Haryana 124021',
        'DESCRIPTION:Reception of Barat: 11:00 AM | Lunch: 12:00 PM | Vidai: 05:00 PM\\nInvitation: https://kirtimarriage-ebef9.web.app',
        'URL:https://kirtimarriage-ebef9.web.app',
        'END:VEVENT',
        'END:VCALENDAR'
      ].join('\r\n');

      const blob = new Blob([icsLines], { type: 'text/calendar;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'Kirti-Weds-Atul-Wedding.ics';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setCalendarMenuOpen(false);
      showToast('Saved wedding event (.ics) for your calendar');
    });
  }

  /* ------------------------------------------------------------------------
     Scene 6: Courtyard Fountain Splash
     ------------------------------------------------------------------------ */
  const burstFountain = createBurstEngine(document.getElementById('fountainCanvas'));
  const fountainSplashBtn = document.getElementById('fountainSplashBtn');

  if (fountainSplashBtn) {
    fountainSplashBtn.addEventListener('click', () => {
      burstFountain({
        count: 68,
        originX: 0.5,
        originY: 0.64,
        spreadX: 0.14,
        vyMin: -6.8,
        vyMax: -2.5,
        gravity: 0.14,
        kind: 'spark',
        colors: ['#ffffff', '#cce8f8', '#9bd4f2', '#e9f6ff'],
        sizeRange: [4, 9],
        lifeRange: [55, 95]
      });
      audio.playChime();
    });
  }

  /* ------------------------------------------------------------------------
     Scene 7: Sacred Offerings, WhatsApp Wishes & Floating River Diya
     ------------------------------------------------------------------------ */
  const burstBlessings = createBurstEngine(document.getElementById('blessingsCanvas'));
  const offeringNote = document.getElementById('offeringNote');
  const offeringButtons = document.querySelectorAll('.offering-btn');

  const offeringsConfig = {
    ashirwad: {
      note: 'Akshat & blessings — may Kirti & Atul be blessed with lifelong harmony',
      colors: ['#f7e8b2', '#e6c26e', '#ffffff', '#f5d27d'],
      kind: 'spark'
    },
    prem: {
      note: 'Rose petals — may your love bloom in every season',
      colors: ['#e36b7f', '#f4a9b6', '#c93c56', '#fbd4da'],
      kind: 'petal'
    },
    mangal: {
      note: 'Marigold blossoms — wishing auspicious beginnings and endless joy',
      colors: ['#f39c12', '#f7c143', '#e67e22', '#ffe082'],
      kind: 'petal'
    },
    roshni: {
      note: 'Warm diya light — may your home always shine with peace & warmth',
      colors: ['#ffd56b', '#ffab40', '#fff3c4', '#ff8f00'],
      kind: 'spark'
    },
    samriddhi: {
      note: 'Sacred prosperity — wishing abundance, health & togetherness forever',
      colors: ['#d4af37', '#f6e08b', '#9ad4b0', '#ffffff'],
      kind: 'spark'
    }
  };

  offeringButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      offeringButtons.forEach((b) => b.classList.remove('is-active'));
      btn.classList.add('is-active');
      const key = btn.dataset.offering;
      const cfg = offeringsConfig[key];
      if (!cfg) return;
      if (offeringNote) offeringNote.textContent = cfg.note;

      burstBlessings({
        count: 58,
        originX: 0.5,
        originY: 0.34,
        spreadX: 0.85,
        vyMin: -1.5,
        vyMax: 3,
        gravity: 0.055,
        kind: cfg.kind,
        colors: cfg.colors
      });
      audio.playChime();
    });
  });

  // WhatsApp Wish Composer
  const wishForm = document.getElementById('wishForm');
  const wishInput = document.getElementById('wishInput');
  const WHATSAPP_NUMBER = '918708659063';
  if (wishForm && wishInput) {
    wishForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const text = wishInput.value.trim();
      const msg = text
        ? `${text} — Heartiest congratulations to Kirti & Atul on their wedding (9th Feb 2027)!`
        : 'Heartiest congratulations and warm blessings to Kirti & Atul on their wedding on 9th Feb 2027!';
      const url = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`;
      window.open(url, '_blank', 'noopener,noreferrer');
      showToast('Opening WhatsApp to share your wish');
    });
  }

  // Floating River Diya
  const lightDiyaBtn = document.getElementById('lightDiyaBtn');
  const riverDiyas = document.getElementById('riverDiyas');
  let diyaHoldTimer = null;

  function launchFloatingDiya() {
    if (!riverDiyas) return;
    const diya = document.createElement('span');
    diya.className = 'floating-diya';
    diya.textContent = '🪔';
    diya.style.right = `${14 + Math.random() * 18}%`;
    diya.style.bottom = `${10 + Math.random() * 35}%`;
    riverDiyas.appendChild(diya);

    audio.playChime();
    showToast('Your diya is drifting gently across the river');

    setTimeout(() => diya.remove(), 9200);
  }

  if (lightDiyaBtn) {
    lightDiyaBtn.addEventListener('pointerdown', () => {
      diyaHoldTimer = setTimeout(() => {
        launchFloatingDiya();
        diyaHoldTimer = null;
      }, 320);
    });
    lightDiyaBtn.addEventListener('click', () => {
      if (diyaHoldTimer) {
        clearTimeout(diyaHoldTimer);
        diyaHoldTimer = null;
      }
      launchFloatingDiya();
    });
  }
})();
