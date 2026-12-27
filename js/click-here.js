/**
 * Fleur de Lily — "CLICK HERE" Heart & Heart-Shaped Bow Surprise Animation
 *
 * Smooth 60fps Canvas 2D sequence:
 *  1. Glossy ruby-red heart pops into the center with heartbeat & twinkling sparkles ON.
 *  2. Heart-shaped golden Cupid bows appear from different sides (left, right, upper-left,
 *     upper-right, lower-left, lower-right), flex & launch heart-tipped arrows into the heart.
 *  3. Each hit ripples, sparkles, shakes gently, and etches glowing golden cracks.
 *  4. Final synchronized pair hits — the red heart splits into two glowing halves that
 *     drift apart releasing a fountain of golden stars, mini hearts & petals.
 *  5. "I LOVE YOU BABE" blooms out smoothly right from the center!
 */

const TAU = Math.PI * 2;

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function easeOutCubic(t) {
  return 1 - Math.pow(1 - t, 3);
}

function easeOutBack(t) {
  const c1 = 1.65;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

/** Smooth parametric heart path centered around (0, 0) with size s */
function traceHeartPath(ctx, s) {
  ctx.beginPath();
  ctx.moveTo(0, s * 0.34);
  ctx.bezierCurveTo(-s * 0.04, s * 0.24, -s * 0.56, -s * 0.04, -s * 0.56, -s * 0.34);
  ctx.bezierCurveTo(-s * 0.56, -s * 0.62, -s * 0.22, -s * 0.72, 0, -s * 0.42);
  ctx.bezierCurveTo(s * 0.22, -s * 0.72, s * 0.56, -s * 0.62, s * 0.56, -s * 0.34);
  ctx.bezierCurveTo(s * 0.56, -s * 0.04, s * 0.04, s * 0.24, 0, s * 0.34);
  ctx.closePath();
}

/** Trace half of the heart with a crystalline jagged inner seam for breaking open */
function traceHeartHalf(ctx, s, side) {
  // side: -1 left half, +1 right half
  const k = side;
  ctx.beginPath();
  ctx.moveTo(0, -s * 0.42);
  ctx.bezierCurveTo(k * s * 0.22, -s * 0.72, k * s * 0.56, -s * 0.62, k * s * 0.56, -s * 0.34);
  ctx.bezierCurveTo(k * s * 0.56, -s * 0.04, k * s * 0.04, s * 0.24, 0, s * 0.34);
  // Jagged crystalline crack seam back to top cleft
  ctx.lineTo(k * s * 0.055, s * 0.14);
  ctx.lineTo(k * -s * 0.04, -s * 0.02);
  ctx.lineTo(k * s * 0.06, -s * 0.18);
  ctx.lineTo(k * -s * 0.025, -s * 0.3);
  ctx.closePath();
}

/** Draw a graceful golden heart-shaped Cupid bow oriented along +X */
function drawHeartShapedBow(ctx, size, pull01) {
  const flex = pull01 * 0.22;
  ctx.save();

  // Golden glowing aura behind bow
  const gAura = ctx.createRadialGradient(0, 0, 2, 0, 0, size * 0.95);
  gAura.addColorStop(0, 'rgba(255, 212, 148, 0.42)');
  gAura.addColorStop(1, 'rgba(255, 212, 148, 0)');
  ctx.fillStyle = gAura;
  ctx.beginPath();
  ctx.arc(0, 0, size * 0.95, 0, TAU);
  ctx.fill();

  // Shimmering taut bowstring pulled back by arrow nock
  const tipX = -size * (0.28 + flex * 0.35);
  const tipY = size * (0.66 - flex * 0.08);
  const nockX = -size * (0.34 + pull01 * 0.42);

  ctx.strokeStyle = 'rgba(255, 245, 224, 0.95)';
  ctx.lineWidth = Math.max(1.2, size * 0.032);
  ctx.beginPath();
  ctx.moveTo(tipX, -tipY);
  ctx.lineTo(nockX, 0);
  ctx.lineTo(tipX, tipY);
  ctx.stroke();

  // Heart-shaped outer curved golden-rose bow frame
  const gBow = ctx.createLinearGradient(-size * 0.3, -tipY, size * 0.5, tipY);
  gBow.addColorStop(0, '#c88c32');
  gBow.addColorStop(0.5, '#f6d58a');
  gBow.addColorStop(1, '#c94c68');

  ctx.strokeStyle = gBow;
  ctx.lineWidth = Math.max(3, size * 0.11);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Upper half curves into the rounded lobe of a heart!
  ctx.beginPath();
  ctx.moveTo(size * 0.24, 0);
  ctx.bezierCurveTo(size * 0.48, -size * 0.18, size * 0.44, -size * 0.62, size * 0.1, -size * 0.66);
  ctx.bezierCurveTo(-size * 0.14, -size * 0.68, -size * 0.26, -size * 0.62, tipX, -tipY);
  ctx.stroke();

  // Lower half mirrors symmetrically into the heart-shaped bow silhouette
  ctx.beginPath();
  ctx.moveTo(size * 0.24, 0);
  ctx.bezierCurveTo(size * 0.48, size * 0.18, size * 0.44, size * 0.62, size * 0.1, size * 0.66);
  ctx.bezierCurveTo(-size * 0.14, size * 0.68, -size * 0.26, size * 0.62, tipX, tipY);
  ctx.stroke();

  // Subtle ruby accent jewel at bow center grip
  ctx.fillStyle = '#cf2446';
  ctx.save();
  ctx.translate(size * 0.24, 0);
  ctx.rotate(Math.PI * 0.5);
  traceHeartPath(ctx, size * 0.28);
  ctx.fill();
  ctx.strokeStyle = '#fae2a6';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.restore();

  // Little golden heart finials at both bow tips
  for (const sgn of [-1, 1]) {
    ctx.save();
    ctx.translate(tipX, sgn * tipY);
    ctx.rotate(sgn > 0 ? Math.PI * 0.85 : Math.PI * 0.15);
    ctx.fillStyle = '#e5b254';
    traceHeartPath(ctx, size * 0.18);
    ctx.fill();
    ctx.restore();
  }

  ctx.restore();
}

/** Draw a glowing heart-tipped Cupid arrow oriented along +X */
function drawHeartArrow(ctx, len) {
  ctx.save();

  // Soft trail glow behind arrow
  const tg = ctx.createLinearGradient(-len * 1.1, 0, len * 0.15, 0);
  tg.addColorStop(0, 'rgba(255, 224, 160, 0)');
  tg.addColorStop(1, 'rgba(255, 198, 128, 0.55)');
  ctx.strokeStyle = tg;
  ctx.lineWidth = Math.max(4, len * 0.12);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-len * 1.05, 0);
  ctx.lineTo(len * 0.1, 0);
  ctx.stroke();

  // Slender golden shaft
  ctx.strokeStyle = '#f2cc78';
  ctx.lineWidth = Math.max(2.2, len * 0.048);
  ctx.beginPath();
  ctx.moveTo(-len * 0.72, 0);
  ctx.lineTo(len * 0.26, 0);
  ctx.stroke();

  // Crimson feathered fletching tail
  ctx.fillStyle = '#d93256';
  ctx.beginPath();
  ctx.moveTo(-len * 0.72, 0);
  ctx.lineTo(-len * 0.88, -len * 0.12);
  ctx.lineTo(-len * 0.62, -len * 0.09);
  ctx.lineTo(-len * 0.54, 0);
  ctx.lineTo(-len * 0.62, len * 0.09);
  ctx.lineTo(-len * 0.88, len * 0.12);
  ctx.closePath();
  ctx.fill();

  // Gleaming ruby heart arrowhead!
  ctx.save();
  ctx.translate(len * 0.34, 0);
  ctx.rotate(Math.PI * 0.5);
  traceHeartPath(ctx, len * 0.32);
  const gTip = ctx.createLinearGradient(0, -len * 0.2, 0, len * 0.15);
  gTip.addColorStop(0, '#ff6e8c');
  gTip.addColorStop(0.5, '#d9163c');
  gTip.addColorStop(1, '#8c0a24');
  ctx.fillStyle = gTip;
  ctx.fill();
  ctx.strokeStyle = '#ffe8b4';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.restore();

  ctx.restore();
}

function drawSparkleStar(ctx, x, y, r, alpha, isStar = true) {
  if (r < 0.8 || alpha < 0.03) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);

  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 2.2);
  g.addColorStop(0, 'rgba(255, 224, 152, 0.85)');
  g.addColorStop(1, 'rgba(255, 224, 152, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, r * 2.2, 0, TAU);
  ctx.fill();

  if (isStar) {
    ctx.fillStyle = '#fffdf4';
    ctx.beginPath();
    ctx.moveTo(0, -r * 1.45);
    ctx.quadraticCurveTo(r * 0.14, -r * 0.14, r * 1.45, 0);
    ctx.quadraticCurveTo(r * 0.14, r * 0.14, 0, r * 1.45);
    ctx.quadraticCurveTo(-r * 0.14, r * 0.14, -r * 1.45, 0);
    ctx.quadraticCurveTo(-r * 0.14, -r * 0.14, 0, -r * 1.45);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.fillStyle = '#fffdf4';
    ctx.beginPath();
    ctx.arc(0, 0, Math.max(1.2, r * 0.42), 0, TAU);
    ctx.fill();
  }

  ctx.restore();
}

/** Choreographed heart-shaped bows approaching from different sides */
const BOW_SHOTS = [
  // angle in radians around center (0 = right, PI = left, -PI/2 = top)
  { angle: Math.PI * 0.96, appearAt: 0.72, fireAt: 1.24, hitAt: 1.62, isFinal: false },     // Left
  { angle: -Math.PI * 0.04, appearAt: 1.32, fireAt: 1.84, hitAt: 2.22, isFinal: false },    // Right
  { angle: -Math.PI * 0.72, appearAt: 1.94, fireAt: 2.44, hitAt: 2.82, isFinal: false },    // Upper-left
  { angle: -Math.PI * 0.28, appearAt: 2.52, fireAt: 3.02, hitAt: 3.4, isFinal: false },     // Upper-right
  { angle: Math.PI * 0.68, appearAt: 3.08, fireAt: 3.58, hitAt: 3.96, isFinal: false },     // Lower-left
  // Grand synchronized climax from both sides that breaks the heart open!
  { angle: Math.PI, appearAt: 3.65, fireAt: 4.18, hitAt: 4.55, isFinal: true },             // Final Left
  { angle: 0, appearAt: 3.65, fireAt: 4.18, hitAt: 4.55, isFinal: true },                   // Final Right
];

const BREAK_TIME = 4.55;

class HeartBowScene {
  constructor(canvas, revealOverlay) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: true });
    this.revealOverlay = revealOverlay;
    this.reducedMotion =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    this.width = 0;
    this.height = 0;
    this.dpr = 1;
    this.rafId = 0;
    this.lastTs = 0;
    this.isRunning = false;

    this.timeline = this.reducedMotion ? 5.6 : 0;
    this.hitFlags = new Array(BOW_SHOTS.length).fill(false);
    this.heartBroken = this.reducedMotion;
    this.revealShown = false;
    this.crackLevel = this.reducedMotion ? 5 : 0;
    this.shakeAmp = 0;
    this.recoil = 0;
    this.flashAlpha = 0;
    this.sparklesOn = true;

    this.ambientSparkles = [];
    this.burstParticles = [];
    this.ripples = [];
    this.stuckArrows = [];

    this.onResize = this.resize.bind(this);
    this.onVisibility = () => {
      if (document.hidden) this.stop();
      else if (!this.reducedMotion) {
        this.lastTs = 0;
        this.start();
      }
    };

    window.addEventListener('resize', this.onResize, { passive: true });
    document.addEventListener('visibilitychange', this.onVisibility);

    this.resize();
    this._seedAmbientSparkles();

    if (this.reducedMotion) {
      this._showReveal();
      this.drawFrame(0);
    } else {
      this.spawnBurst(this.width * 0.5, this.height * 0.5, 28, false);
      this.start();
    }
  }

  resize() {
    this.width = Math.max(300, window.innerWidth);
    this.height = Math.max(360, window.innerHeight);
    const rawDpr = window.devicePixelRatio || 1;
    this.dpr = clamp(rawDpr, 1, this.width < 720 ? 1.75 : 2);
    this.canvas.width = Math.round(this.width * this.dpr);
    this.canvas.height = Math.round(this.height * this.dpr);
    this.canvas.style.width = `${this.width}px`;
    this.canvas.style.height = `${this.height}px`;
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    if (this.reducedMotion) this.drawFrame(0);
  }

  _seedAmbientSparkles() {
    this.ambientSparkles = [];
    const count = this.width < 640 ? 24 : 38;
    for (let i = 0; i < count; i++) {
      this.ambientSparkles.push({
        x: Math.random(),
        y: Math.random(),
        speedY: 0.015 + Math.random() * 0.025,
        swayPhase: Math.random() * TAU,
        size: 3 + Math.random() * 6.5,
        twinkleSpeed: 2 + Math.random() * 3.5,
        isStar: Math.random() < 0.72,
      });
    }
  }

  setSparkles(on) {
    this.sparklesOn = Boolean(on);
    if (this.sparklesOn && !this.reducedMotion) {
      this.spawnBurst(this.width * 0.5, this.height * 0.5, 24, false);
    }
    return this.sparklesOn;
  }

  replay() {
    if (this.reducedMotion) {
      this._showReveal();
      this.drawFrame(0);
      return;
    }
    this.timeline = 0;
    this.hitFlags.fill(false);
    this.heartBroken = false;
    this.revealShown = false;
    this.crackLevel = 0;
    this.shakeAmp = 0;
    this.recoil = 0;
    this.flashAlpha = 0;
    this.burstParticles.length = 0;
    this.ripples.length = 0;
    this.stuckArrows.length = 0;
    this.revealOverlay.classList.remove('is-visible');
    this.spawnBurst(this.width * 0.5, this.height * 0.5, 26, false);
    if (!this.isRunning) this.start();
  }

  spawnBurst(cx, cy, count = 24, withHearts = true) {
    if (this.reducedMotion) return;
    const cap = 150;
    const n = Math.min(count, cap - this.burstParticles.length);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * TAU;
      const spd = 85 + Math.random() * (withHearts ? 290 : 185);
      const isHeart = withHearts && Math.random() < 0.42;
      this.burstParticles.push({
        x: cx,
        y: cy,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - (withHearts ? 65 : 25),
        gravity: isHeart ? 115 : 55,
        size: isHeart ? 10 + Math.random() * 14 : 3.5 + Math.random() * 7.5,
        rot: (Math.random() - 0.5) * 0.9,
        rotSpd: (Math.random() - 0.5) * 2.8,
        life: 0,
        maxLife: 1.0 + Math.random() * 1.4,
        isHeart,
        isStar: !isHeart && Math.random() < 0.78,
        color: isHeart
          ? Math.random() < 0.65
            ? '#d9163c'
            : '#ff5d80'
          : '#fff6d8',
      });
    }
  }

  _showReveal() {
    if (this.revealShown) return;
    this.revealShown = true;
    this.revealOverlay.classList.add('is-visible');
  }

  start() {
    if (this.isRunning || document.hidden || this.reducedMotion) return;
    this.isRunning = true;
    this.lastTs = 0;
    const loop = (ts) => {
      if (!this.isRunning) return;
      if (this.lastTs === 0) this.lastTs = ts;
      const dt = Math.min((ts - this.lastTs) / 1000, 0.05);
      this.lastTs = ts;
      this.drawFrame(dt);
      this.rafId = window.requestAnimationFrame(loop);
    };
    this.rafId = window.requestAnimationFrame(loop);
  }

  stop() {
    this.isRunning = false;
    if (this.rafId) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = 0;
    }
  }

  drawFrame(dt) {
    const ctx = this.ctx;
    this.timeline += dt;
    const T = this.timeline;

    const minDim = Math.min(this.width, this.height);
    const heartSize = clamp(minDim * 0.33, 145, 255);
    const bowSize = clamp(heartSize * 0.46, 70, 118);
    const arrowLen = bowSize * 1.04;
    const launchDist = Math.min(this.width, this.height) * 0.37;
    const baseCx = this.width * 0.5;
    const baseCy = this.height * 0.5;

    // Trigger sequential hits & final heart break
    for (let i = 0; i < BOW_SHOTS.length; i++) {
      const sh = BOW_SHOTS[i];
      if (!this.hitFlags[i] && T >= sh.hitAt) {
        this.hitFlags[i] = true;
        this.recoil = sh.isFinal ? 0.25 : 0.16;
        this.shakeAmp = sh.isFinal ? 13 : 6.5;
        this.ripples.push({ r: heartSize * 0.18, maxR: heartSize * (sh.isFinal ? 2.4 : 1.35), life: 0, maxLife: sh.isFinal ? 0.95 : 0.58 });

        const hitX = baseCx + Math.cos(sh.angle) * heartSize * 0.22;
        const hitY = baseCy + Math.sin(sh.angle) * heartSize * 0.18;
        this.spawnBurst(hitX, hitY, sh.isFinal ? 48 : 22, true);

        if (!sh.isFinal) {
          this.crackLevel = Math.min(5, this.crackLevel + 1);
          this.stuckArrows.push({ angle: sh.angle, bornAt: T });
        }
      }
    }

    if (!this.heartBroken && T >= BREAK_TIME) {
      this.heartBroken = true;
      this.flashAlpha = 0.85;
      this.spawnBurst(baseCx, baseCy, 68, true);
      window.setTimeout(() => {
        if (this.heartBroken) this._showReveal();
      }, 260);
    }

    // Gentle celebratory ambient hearts after reveal
    if (this.heartBroken && !this.reducedMotion && Math.random() < dt * 2.2) {
      this.spawnBurst(
        baseCx + (Math.random() - 0.5) * minDim * 0.5,
        this.height * 0.86,
        3,
        true
      );
    }

    // Decay shake, recoil, flash
    this.shakeAmp *= Math.exp(-8.5 * dt);
    this.recoil *= Math.exp(-9.2 * dt);
    this.flashAlpha *= Math.exp(-4.2 * dt);

    const sx = (Math.random() - 0.5) * this.shakeAmp * 2;
    const sy = (Math.random() - 0.5) * this.shakeAmp * 2;
    const cx = baseCx + sx;
    const cy = baseCy + sy;

    ctx.clearRect(0, 0, this.width, this.height);

    // 1. Soft luminous rose-gold center aura
    const auraR = heartSize * (this.heartBroken ? 2.2 : 1.45);
    const aura = ctx.createRadialGradient(cx, cy, 10, cx, cy, auraR);
    aura.addColorStop(0, 'rgba(255, 196, 208, 0.58)');
    aura.addColorStop(0.55, 'rgba(255, 228, 212, 0.24)');
    aura.addColorStop(1, 'rgba(255, 240, 240, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(cx, cy, auraR, 0, TAU);
    ctx.fill();

    // 2. Continuous ambient sparkles ON
    if (this.sparklesOn) {
      for (let i = 0; i < this.ambientSparkles.length; i++) {
        const sp = this.ambientSparkles[i];
        if (!this.reducedMotion) {
          sp.y -= sp.speedY * dt;
          if (sp.y < -0.05) {
            sp.y = 1.05;
            sp.x = Math.random();
          }
        }
        const px = (sp.x + Math.sin(T * 0.9 + sp.swayPhase) * 0.014) * this.width;
        const py = sp.y * this.height;
        const tw = this.reducedMotion ? 0.72 : Math.max(0, Math.sin(T * sp.twinkleSpeed + sp.swayPhase));
        drawSparkleStar(ctx, px, py, sp.size * (0.55 + tw * 0.65), 0.28 + tw * 0.72, sp.isStar);
      }
    }

    // 3. Impact ripple rings
    for (let i = this.ripples.length - 1; i >= 0; i--) {
      const rp = this.ripples[i];
      rp.life += dt;
      if (rp.life >= rp.maxLife) {
        this.ripples.splice(i, 1);
        continue;
      }
      const u = rp.life / rp.maxLife;
      const rad = rp.r + (rp.maxR - rp.r) * easeOutCubic(u);
      ctx.save();
      ctx.globalAlpha = (1 - u) * 0.68;
      ctx.strokeStyle = '#d9163c';
      ctx.lineWidth = Math.max(1.2, 4 * (1 - u));
      ctx.beginPath();
      ctx.arc(cx, cy, rad, 0, TAU);
      ctx.stroke();
      ctx.restore();
    }

    // 4. Center Red Heart (whole with glowing cracks -> splits into two drifting halves!)
    const entryPop = clamp(T / 0.78, 0, 1);
    const popScale = entryPop < 1 ? Math.max(0.05, easeOutBack(entryPop)) : 1;
    const beat = this.heartBroken ? 0 : Math.pow(Math.max(0, Math.sin(T * 3.8)), 8) * 0.065;
    const curScale = popScale * (1 + beat + this.recoil);

    if (!this.heartBroken) {
      // Stuck arrows protruding outward from previous hits
      for (let i = 0; i < this.stuckArrows.length; i++) {
        const sa = this.stuckArrows[i];
        ctx.save();
        ctx.translate(cx + Math.cos(sa.angle) * heartSize * 0.24, cy + Math.sin(sa.angle) * heartSize * 0.2);
        ctx.rotate(sa.angle + Math.PI);
        drawHeartArrow(ctx, arrowLen * 0.78);
        ctx.restore();
      }

      this._drawGlossyHeart(ctx, cx, cy, heartSize * curScale, this.crackLevel, T);
    } else {
      // Heart breaks open into two glossy drifting halves revealing I LOVE YOU BABE!
      const sinceBreak = Math.max(0, T - BREAK_TIME);
      const splitT = this.reducedMotion ? 1 : clamp(sinceBreak / 1.4, 0, 1);
      const ease = easeOutCubic(splitT);
      const driftX = (this.width < 560 ? heartSize * 0.72 : Math.min(this.width * 0.34, heartSize * 1.48)) * ease;
      const driftY = heartSize * 0.14 * ease + (this.reducedMotion ? 0 : Math.sin(T * 1.4) * 6);
      const fadeAlpha = clamp(1 - Math.max(0, sinceBreak - 0.8) * 0.14, 0.54, 0.94);

      for (const side of [-1, 1]) {
        ctx.save();
        ctx.globalAlpha = fadeAlpha;
        ctx.translate(cx + side * driftX, cy + driftY);
        ctx.rotate(side * ease * 0.38);
        this._drawHeartHalfPiece(ctx, heartSize * 0.92, side);
        ctx.restore();
      }
    }

    // 5. Animated Heart-Shaped Bows & Flying Heart Arrows from Different Sides
    for (let i = 0; i < BOW_SHOTS.length; i++) {
      const sh = BOW_SHOTS[i];
      if (T < sh.appearAt) continue;

      const fadeAfterFire = T > sh.fireAt + 0.35 ? 1 - clamp((T - (sh.fireAt + 0.35)) / 0.45, 0, 1) : 1;
      const aimAngle = sh.angle + Math.PI; // Aim directly toward center red heart!
      const dirX = Math.cos(sh.angle);
      const dirY = Math.sin(sh.angle);

      // Draw bow sweeping smoothly in from outside the viewport
      if (fadeAfterFire > 0.02) {
        const enterU = clamp((T - sh.appearAt) / 0.36, 0, 1);
        const pullU = T < sh.fireAt ? clamp((T - (sh.appearAt + 0.18)) / (sh.fireAt - (sh.appearAt + 0.18)), 0, 1) : Math.max(0, 1 - (T - sh.fireAt) * 8);
        const distNow = launchDist * (1.35 - 0.35 * easeOutBack(enterU));
        const bx = cx + dirX * distNow;
        const by = cy + dirY * distNow;

        ctx.save();
        ctx.globalAlpha = fadeAfterFire * easeOutCubic(enterU);
        ctx.translate(bx, by);
        ctx.rotate(aimAngle);
        drawHeartShapedBow(ctx, bowSize * (sh.isFinal ? 1.18 : 1.0), pullU);
        ctx.restore();

        // Arrow nocked inside bow prior to release
        if (T < sh.fireAt) {
          ctx.save();
          ctx.globalAlpha = easeOutCubic(enterU);
          ctx.translate(bx - Math.cos(aimAngle) * bowSize * pullU * 0.25, by - Math.sin(aimAngle) * bowSize * pullU * 0.25);
          ctx.rotate(aimAngle);
          drawHeartArrow(ctx, arrowLen);
          ctx.restore();
        }
      }

      // Flying heart-tipped arrow streaking toward the center heart!
      if (T >= sh.fireAt && T < sh.hitAt) {
        const flyU = clamp((T - sh.fireAt) / (sh.hitAt - sh.fireAt), 0, 1);
        const startR = launchDist * 0.92;
        const endR = heartSize * 0.2;
        const curR = startR + (endR - startR) * flyU;
        const ax = cx + dirX * curR;
        const ay = cy + dirY * curR;

        ctx.save();
        ctx.translate(ax, ay);
        ctx.rotate(aimAngle);
        drawHeartArrow(ctx, arrowLen * (sh.isFinal ? 1.12 : 1.0));
        ctx.restore();
      }
    }

    // 6. Burst sparkles & floating mini red hearts
    for (let i = this.burstParticles.length - 1; i >= 0; i--) {
      const bp = this.burstParticles[i];
      bp.life += dt;
      if (bp.life >= bp.maxLife) {
        this.burstParticles.splice(i, 1);
        continue;
      }
      bp.vx *= 0.97;
      bp.vy = bp.vy * 0.97 + bp.gravity * dt;
      bp.x += bp.vx * dt;
      bp.y += bp.vy * dt;
      bp.rot += bp.rotSpd * dt;

      const u = bp.life / bp.maxLife;
      const alpha = u < 0.14 ? u / 0.14 : 1 - Math.pow((u - 0.14) / 0.86, 1.5);
      if (bp.isHeart) {
        ctx.save();
        ctx.globalAlpha = clamp(alpha, 0, 1);
        ctx.translate(bp.x, bp.y);
        ctx.rotate(bp.rot);
        ctx.fillStyle = bp.color;
        traceHeartPath(ctx, bp.size);
        ctx.fill();
        ctx.restore();
      } else {
        drawSparkleStar(ctx, bp.x, bp.y, bp.size, clamp(alpha, 0, 1), bp.isStar);
      }
    }

    // 7. Soft white-gold flash at the exact moment the heart breaks open
    if (this.flashAlpha > 0.01) {
      ctx.save();
      ctx.fillStyle = `rgba(255, 246, 238, ${this.flashAlpha})`;
      ctx.fillRect(0, 0, this.width, this.height);
      ctx.restore();
    }
  }

  _drawGlossyHeart(ctx, cx, cy, size, crackLevel, T) {
    ctx.save();
    ctx.translate(cx, cy);

    // Rich ruby-red 3D heart shading
    traceHeartPath(ctx, size);
    const g = ctx.createRadialGradient(-size * 0.18, -size * 0.34, size * 0.08, 0, -size * 0.08, size * 0.72);
    g.addColorStop(0, '#ff6884');
    g.addColorStop(0.32, '#e31c42');
    g.addColorStop(0.75, '#b00e2e');
    g.addColorStop(1, '#78061c');
    ctx.fillStyle = g;
    ctx.shadowColor = 'rgba(182, 16, 48, 0.38)';
    ctx.shadowBlur = 32;
    ctx.shadowOffsetY = 12;
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;

    // Soft specular highlight crescent on upper left lobe
    ctx.fillStyle = 'rgba(255, 232, 236, 0.36)';
    ctx.beginPath();
    ctx.ellipse(-size * 0.24, -size * 0.34, size * 0.13, size * 0.075, -0.58, 0, TAU);
    ctx.fill();

    // Progressive glowing golden crack lines etched by each heart-shaped bow hit!
    if (crackLevel > 0) {
      const pulse = 0.75 + 0.25 * Math.sin(T * 10);
      ctx.strokeStyle = `rgba(255, 238, 178, ${pulse})`;
      ctx.lineWidth = Math.max(2, 1.8 + crackLevel * 0.75);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.shadowColor = '#ffd87a';
      ctx.shadowBlur = 12;

      ctx.beginPath();
      ctx.moveTo(0, -size * 0.42);
      ctx.lineTo(-size * 0.03, -size * 0.3);
      if (crackLevel >= 2) ctx.lineTo(size * 0.06, -size * 0.18);
      if (crackLevel >= 3) ctx.lineTo(-size * 0.04, -size * 0.02);
      if (crackLevel >= 4) ctx.lineTo(size * 0.055, size * 0.14);
      if (crackLevel >= 5) ctx.lineTo(0, size * 0.34);
      ctx.stroke();

      // Secondary branching hairline fractures
      if (crackLevel >= 3) {
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(size * 0.06, -size * 0.18);
        ctx.lineTo(size * 0.22, -size * 0.24);
        if (crackLevel >= 4) {
          ctx.moveTo(-size * 0.04, -size * 0.02);
          ctx.lineTo(-size * 0.22, size * 0.05);
        }
        ctx.stroke();
      }
      ctx.shadowBlur = 0;
    }

    ctx.restore();
  }

  _drawHeartHalfPiece(ctx, size, side) {
    traceHeartHalf(ctx, size, side);
    const g = ctx.createRadialGradient(side * size * 0.12, -size * 0.28, size * 0.06, side * size * 0.1, 0, size * 0.68);
    g.addColorStop(0, '#ff6884');
    g.addColorStop(0.38, '#df1a40');
    g.addColorStop(0.82, '#a30c2a');
    g.addColorStop(1, '#75061c');
    ctx.fillStyle = g;
    ctx.shadowColor = 'rgba(182, 16, 48, 0.3)';
    ctx.shadowBlur = 24;
    ctx.fill();
    ctx.shadowBlur = 0;

    // Golden luminous edge along the broken crystalline seam
    ctx.strokeStyle = 'rgba(255, 224, 152, 0.8)';
    ctx.lineWidth = 2.2;
    ctx.stroke();
  }
}

/* ---------- Boot ---------- */
const canvas = document.getElementById('heart-canvas');
const stage = document.getElementById('scene-stage');
const revealOverlay = document.getElementById('reveal-overlay');
const btnReplay = document.getElementById('btn-replay');
const btnReplayInline = document.getElementById('btn-replay-inline');
const btnSparkles = document.getElementById('btn-sparkle-toggle');

const scene = new HeartBowScene(canvas, revealOverlay);

btnReplay.addEventListener('click', () => scene.replay());
btnReplayInline.addEventListener('click', () => scene.replay());

btnSparkles.addEventListener('click', () => {
  const on = scene.setSparkles(!scene.sparklesOn);
  btnSparkles.classList.toggle('is-on', on);
  btnSparkles.setAttribute('aria-pressed', String(on));
  const lbl = btnSparkles.querySelector('span');
  if (lbl) lbl.textContent = on ? 'Sparkle On' : 'Sparkle Off';
});

stage.addEventListener('pointerdown', (e) => {
  if (e.target.closest('button, a, .top-bar')) return;
  scene.spawnBurst(e.clientX, e.clientY, 22, true);
});

window.addEventListener('keydown', (e) => {
  if (e.key === 'r' || e.key === 'R' || e.key === ' ') {
    e.preventDefault();
    scene.replay();
  }
});
