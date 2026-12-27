/**
 * Fleur de Lily — Realistic 360° 3D Botanical Lily Bouquet Renderer
 *
 * Zero-dependency depth-sorted 3D spline engine running smoothly at 60fps on any device:
 * - True 3D curved, reflexed 6-petal lilies (3 outer sepals + 3 inner fuller petals)
 *   built from multi-slice 3D ribbons with true surface-normal Lambert shading,
 *   luminous throat gradients, midrib ridges, delicate veins & throat papillae speckles
 * - 6 arching 3D stamen filaments + two-tone velvety pollen anthers + 3-lobed stigma
 * - Realistic 3D opening lily buds, glossy curved lance leaves & eucalyptus sprigs
 * - Full 360° pleated asymmetric florist wrapping paper, ruffled inner tissue collar,
 *   cut green stem bundle, continuous satin waist band, sculpted double-loop bow & tails
 * - Unlimited 360° drag/touch spin + vertical tilt + inertial momentum + pinch/wheel zoom
 * - Elastic entry pop-up bloom unfold with gentle twinkling 3D sparkles ON by default
 */

const TAU = Math.PI * 2;
const FOV = 760;
const CAM_DIST = 690;
const PIVOT_Y = -126;

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function easeOutCubic(t) {
  return 1 - Math.pow(1 - t, 3);
}

function easeOutBack(t) {
  const c1 = 1.48;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function norm3(x, y, z) {
  const len = Math.hypot(x, y, z) || 1;
  return [x / len, y / len, z / len];
}

function cross3(a, b) {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
}

function dot3(a, b) {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

function hexToRgb(hex) {
  if (!hex || hex[0] !== '#') return [220, 220, 220];
  const h =
    hex.length === 4
      ? hex[1] + hex[1] + hex[2] + hex[2] + hex[3] + hex[3]
      : hex.slice(1, 7);
  const n = parseInt(h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function mixRgb(rgbA, rgbB, t) {
  const u = clamp(t, 0, 1);
  return [
    rgbA[0] + (rgbB[0] - rgbA[0]) * u,
    rgbA[1] + (rgbB[1] - rgbA[1]) * u,
    rgbA[2] + (rgbB[2] - rgbA[2]) * u,
  ];
}

function rgbStr(rgb) {
  return `rgb(${Math.round(rgb[0])},${Math.round(rgb[1])},${Math.round(rgb[2])})`;
}

function rgbaStr(rgb, a) {
  return `rgba(${Math.round(rgb[0])},${Math.round(rgb[1])},${Math.round(rgb[2])},${a})`;
}

function buildSpotCache(spotCount, seedOffset) {
  const petals = [];
  for (let p = 0; p < 6; p++) {
    const rand = mulberry32(1301 + seedOffset * 97 + p * 37);
    const arr = [];
    for (let i = 0; i < spotCount; i++) {
      // Cluster papillae in the lower-middle curve like real Oriental/Asiatic lilies
      const u = 0.16 + Math.pow(rand(), 1.35) * 0.42;
      const v = (rand() - 0.5) * 1.15;
      const r = 0.85 + rand() * 1.25;
      arr.push({ u, v, r });
    }
    petals.push(arr);
  }
  return petals;
}

export class LilyBouquetRenderer {
  constructor(canvas, initialVariety, options = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: true });

    this.reducedMotion =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.lowCoreDevice =
      typeof navigator.hardwareConcurrency === 'number' &&
      navigator.hardwareConcurrency <= 4;

    this.width = 0;
    this.height = 0;
    this.dpr = 1;
    this.isCompact = false;
    this.isRunning = false;
    this.rafId = 0;
    this.lastTimestamp = 0;
    this.elapsed = 0;

    // Adaptive quality (keeps 60fps silky on older phones)
    this.avgFrameMs = 16.7;
    this.qualityLevel = 1;
    this.qualityCooldown = 0;

    // 360° Orbit Camera State
    this.yaw = 0.16;
    this.pitch = 0.22;
    this.zoom = 1.0;
    this.targetZoom = 1.0;
    this.velYaw = 0;
    this.velPitch = 0;
    this.autoRotate = !this.reducedMotion;
    this.isDragging = false;
    this.idleSinceDrag = 10;

    // Drag / Pinch pointers
    this.pointers = new Map();
    this.lastPinchDist = 0;
    this.lastDragX = 0;
    this.lastDragY = 0;
    this.lastTapTime = 0;

    // Variety & Entry Pop-Up State
    this.currentVariety = initialVariety;
    this.outgoingVariety = null;
    this.transitionProgress = 1;
    this.transitionDuration = 0.65;
    this.entryPop = this.reducedMotion ? 1 : 0;
    this.entryDuration = 1.15;
    this.entrySpinRemaining = this.reducedMotion ? 0 : 0.92;

    // Gentle sparkles ON by default
    this.sparklesEnabled = true;
    this.ambientSparkles = [];
    this.burstSparkles = [];
    this.burstPetals = [];

    // Pre-computed caches per variety
    this.colorCaches = new Map();
    this.spotCaches = new Map();
    this._ensureCaches(initialVariety, 1);
    this.foliage = this._build3DFoliage();
    this.drawQueue = [];

    // Soft three-point studio lighting directions (camera space)
    this.keyLight = norm3(-0.36, -0.58, -0.73);
    this.rimLight = norm3(0.55, -0.45, 0.7);

    this.interactionEl = options.interactionElement || canvas;
    this.onInteract = options.onInteract || null;

    this.onResize = this.resize.bind(this);
    this.onVisibility = this._handleVisibilityChange.bind(this);
    this.onPointerDown = this._handlePointerDown.bind(this);
    this.onPointerMove = this._handlePointerMove.bind(this);
    this.onPointerUp = this._handlePointerUp.bind(this);
    this.onWheel = this._handleWheel.bind(this);

    if (options.reducedMotionQuery) {
      options.reducedMotionQuery.addEventListener?.('change', (e) => {
        this.reducedMotion = e.matches;
        if (this.reducedMotion) {
          this.entryPop = 1;
          this.entrySpinRemaining = 0;
          this.autoRotate = false;
          this.drawFrame(0);
          this.stop();
        } else {
          this.autoRotate = true;
          this.start();
        }
      });
    }

    this._initEvents();
    this.resize();
    this._seedSparkles();

    if (!this.reducedMotion) {
      this.triggerSparkleBurst(28);
      this.start();
    } else {
      this.drawFrame(0);
    }
  }

  _ensureCaches(variety, seedIdx = 1) {
    if (!this.spotCaches.has(variety.id)) {
      let hash = seedIdx * 23;
      for (let i = 0; i < variety.id.length; i++) {
        hash = (hash * 31 + variety.id.charCodeAt(i)) >>> 0;
      }
      this.spotCaches.set(
        variety.id,
        buildSpotCache(variety.petalShape.spotCount, hash)
      );
    }
    if (!this.colorCaches.has(variety.id)) {
      const p = variety.palette;
      this.colorCaches.set(variety.id, {
        paperOuter: hexToRgb(p.paperOuter),
        paperOuterShade: hexToRgb(p.paperOuterShade),
        paperInner: hexToRgb(p.paperInner),
        tissue: hexToRgb(p.tissue),
        tissueShade: hexToRgb(p.tissueShade),
        ribbon: hexToRgb(p.ribbon),
        ribbonLight: hexToRgb(p.ribbonLight),
        ribbonDeep: hexToRgb(p.ribbonDeep),
        leaf: hexToRgb(p.leaf),
        leafLight: hexToRgb(p.leafLight),
        leafDeep: hexToRgb(p.leafDeep),
        eucalyptus: hexToRgb(p.eucalyptus),
        eucalyptusLight: hexToRgb(p.eucalyptusLight),
        petalBase: hexToRgb(p.petalBase),
        petalMid: hexToRgb(p.petalMid),
        petalTip: hexToRgb(p.petalTip),
        petalBack: hexToRgb(p.petalBack),
        throat: hexToRgb(p.throat),
        throatDeep: hexToRgb(p.throatDeep),
        budBase: hexToRgb(p.budBase),
        budMid: hexToRgb(p.budMid),
        budTip: hexToRgb(p.budTip),
      });
    }
    return {
      spots: this.spotCaches.get(variety.id),
      colors: this.colorCaches.get(variety.id),
    };
  }

  _build3DFoliage() {
    const leaves = [];
    // Lower lush ring fanning cleanly above the wrap collar in 360°
    for (let i = 0; i < 12; i++) {
      const az = (i * TAU) / 12 + 0.18;
      leaves.push({
        az,
        baseR: 54 + (i % 2) * 8,
        baseY: -102 - (i % 3) * 14,
        len: 112 + (i % 3) * 16,
        wid: 20 + (i % 2) * 3,
        tiltOut: 1.0 + (i % 3) * 0.12,
        droop: 0.38,
        phase: i * 0.62,
      });
    }
    // Upper inner foliage peeking gracefully between lily blooms
    for (let i = 0; i < 6; i++) {
      const az = (i * TAU) / 6 + 0.52;
      leaves.push({
        az,
        baseR: 30,
        baseY: -128 - (i % 2) * 16,
        len: 132 + (i % 2) * 22,
        wid: 18,
        tiltOut: 0.72 + (i % 2) * 0.1,
        droop: 0.34,
        phase: i * 0.92 + 1.1,
      });
    }

    // Airy silver-green eucalyptus sprigs radiating around 360°
    const sprigs = [];
    for (let i = 0; i < 7; i++) {
      const az = (i * TAU) / 7 + 0.15;
      sprigs.push({
        az,
        baseR: 26,
        baseY: -116,
        len: 192 + (i % 2) * 22,
        tiltOut: 0.54 + (i % 3) * 0.16,
        pairs: 5,
        phase: i * 0.85,
      });
    }

    return { leaves, sprigs };
  }

  _initEvents() {
    window.addEventListener('resize', this.onResize, { passive: true });
    document.addEventListener('visibilitychange', this.onVisibility);

    const el = this.interactionEl;
    el.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove, { passive: true });
    window.addEventListener('pointerup', this.onPointerUp, { passive: true });
    window.addEventListener('pointercancel', this.onPointerUp, { passive: true });
    el.addEventListener('wheel', this.onWheel, { passive: false });

    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.resize());
      this.resizeObserver.observe(this.canvas.parentElement || this.canvas);
    }
  }

  destroy() {
    this.stop();
    window.removeEventListener('resize', this.onResize);
    document.removeEventListener('visibilitychange', this.onVisibility);
    const el = this.interactionEl;
    el.removeEventListener('pointerdown', this.onPointerDown);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    window.removeEventListener('pointercancel', this.onPointerUp);
    el.removeEventListener('wheel', this.onWheel);
    this.resizeObserver?.disconnect();
  }

  _isInteractiveTarget(target) {
    if (!target || typeof target.closest !== 'function') return false;
    return Boolean(
      target.closest('button, a, input, select, textarea, .modal-panel, .reveal-card, .site-header, .orbit-pill')
    );
  }

  _handlePointerDown(e) {
    if (this._isInteractiveTarget(e.target)) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;

    const now = performance.now();
    if (now - this.lastTapTime < 290 && this.pointers.size === 0) {
      this.resetView();
      this.lastTapTime = 0;
      return;
    }
    this.lastTapTime = now;

    this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (this.pointers.size === 1) {
      this.isDragging = true;
      this.lastDragX = e.clientX;
      this.lastDragY = e.clientY;
      this.velYaw = 0;
      this.velPitch = 0;
      this.idleSinceDrag = 0;
      this.canvas.classList.add('is-dragging');
      this.onInteract?.();
    } else if (this.pointers.size === 2) {
      const pts = Array.from(this.pointers.values());
      this.lastPinchDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
    }
  }

  _handlePointerMove(e) {
    if (!this.pointers.has(e.pointerId)) return;
    this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    this.idleSinceDrag = 0;

    if (this.pointers.size === 2) {
      const pts = Array.from(this.pointers.values());
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      if (this.lastPinchDist > 8) {
        this.targetZoom = clamp(this.targetZoom * (dist / this.lastPinchDist), 0.68, 2.2);
      }
      this.lastPinchDist = dist;
      if (this.reducedMotion) this.drawFrame(0);
      return;
    }

    const dx = e.clientX - this.lastDragX;
    const dy = e.clientY - this.lastDragY;
    this.lastDragX = e.clientX;
    this.lastDragY = e.clientY;

    const sens = this.isCompact ? 0.0085 : 0.007;
    this.yaw -= dx * sens;
    this.pitch = clamp(this.pitch + dy * (sens * 0.72), -0.68, 0.94);
    this.velYaw = clamp(-dx * sens * 42, -5.5, 5.5);
    this.velPitch = clamp(dy * sens * 24, -3.2, 3.2);

    if (this.reducedMotion) this.drawFrame(0);
  }

  _handlePointerUp(e) {
    if (!this.pointers.has(e.pointerId)) return;
    this.pointers.delete(e.pointerId);
    if (this.pointers.size < 2) this.lastPinchDist = 0;
    if (this.pointers.size === 0) {
      this.isDragging = false;
      this.canvas.classList.remove('is-dragging');
    } else {
      const remaining = Array.from(this.pointers.values())[0];
      this.lastDragX = remaining.x;
      this.lastDragY = remaining.y;
    }
  }

  _handleWheel(e) {
    if (this._isInteractiveTarget(e.target)) return;
    e.preventDefault();
    const delta = -e.deltaY * 0.0012;
    this.targetZoom = clamp(this.targetZoom + delta, 0.68, 2.2);
    this.idleSinceDrag = 0;
    if (this.reducedMotion) this.drawFrame(0);
  }

  _handleVisibilityChange() {
    if (document.hidden) {
      this.stop();
    } else if (!this.reducedMotion) {
      this.lastTimestamp = 0;
      this.start();
    }
  }

  resize() {
    const parent = this.canvas.parentElement;
    const rect = parent
      ? parent.getBoundingClientRect()
      : { width: window.innerWidth, height: window.innerHeight };

    this.width = Math.max(300, Math.round(rect.width));
    this.height = Math.max(360, Math.round(rect.height));
    this.isCompact = this.width < 900;

    const rawDpr = window.devicePixelRatio || 1;
    const maxDpr = this.lowCoreDevice || this.isCompact ? 1.75 : 2;
    this.dpr = clamp(rawDpr, 1, maxDpr);

    this.canvas.width = Math.round(this.width * this.dpr);
    this.canvas.height = Math.round(this.height * this.dpr);
    this.canvas.style.width = `${this.width}px`;
    this.canvas.style.height = `${this.height}px`;

    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    if (this.reducedMotion || !this.isRunning) {
      this.drawFrame(0);
    }
  }

  _seedSparkles() {
    const count = this.lowCoreDevice ? 18 : 28;
    this.ambientSparkles = [];
    for (let i = 0; i < count; i++) {
      this.ambientSparkles.push({
        angle: Math.random() * TAU,
        dist: 95 + Math.random() * 195,
        y: -310 + Math.random() * 430,
        riseSpeed: 8 + Math.random() * 15,
        orbitSpeed: (Math.random() > 0.5 ? 1 : -1) * (0.06 + Math.random() * 0.16),
        size: 3.2 + Math.random() * 6.2,
        twinkleSpeed: 2.0 + Math.random() * 3.4,
        twinklePhase: Math.random() * TAU,
        isStar: Math.random() < 0.72,
        altColor: Math.random() < 0.4,
      });
    }
  }

  /* ---------- Public Controls ---------- */

  replayEntryPop() {
    if (this.reducedMotion) {
      this.drawFrame(0);
      return;
    }
    this.entryPop = 0.06;
    this.entrySpinRemaining = 0.92;
    this.triggerSparkleBurst(30);
    this.triggerPetalBurst(14);
    if (!this.isRunning) this.start();
  }

  setVariety(nextVariety) {
    if (!nextVariety || nextVariety.id === this.currentVariety.id) return;
    this._ensureCaches(nextVariety, this.spotCaches.size + 1);
    if (this.reducedMotion) {
      this.currentVariety = nextVariety;
      this.outgoingVariety = null;
      this.transitionProgress = 1;
      this.drawFrame(0);
      return;
    }
    this.outgoingVariety = this.currentVariety;
    this.currentVariety = nextVariety;
    this.transitionProgress = 0;
    this.entryPop = 0.84;
    this.velYaw += 1.15;
    this.triggerSparkleBurst(20);
    this.triggerPetalBurst(10);
    if (!this.isRunning) this.start();
  }

  setSparkles(enabled) {
    this.sparklesEnabled = Boolean(enabled);
    if (this.sparklesEnabled && !this.reducedMotion) {
      this.triggerSparkleBurst(24);
    }
    if (this.reducedMotion) this.drawFrame(0);
    return this.sparklesEnabled;
  }

  setAutoRotate(enabled) {
    this.autoRotate = Boolean(enabled) && !this.reducedMotion;
    if (this.autoRotate) this.idleSinceDrag = 10;
    return this.autoRotate;
  }

  resetView() {
    this.targetZoom = 1.0;
    this.pitch = 0.22;
    this.velYaw = 0;
    this.velPitch = 0;
    const diff = ((0.16 - this.yaw + Math.PI) % TAU + TAU) % TAU - Math.PI;
    this.yaw += diff * 0.5;
    this.entrySpinRemaining = this.reducedMotion ? 0 : diff * 0.5;
    if (!this.reducedMotion) this.triggerSparkleBurst(18);
    else this.drawFrame(0);
  }

  triggerSparkleBurst(count = 24) {
    if (this.reducedMotion) return;
    const maxB = this.qualityLevel === 1 ? 58 : 28;
    const spawn = Math.min(count, maxB - this.burstSparkles.length);
    for (let i = 0; i < spawn; i++) {
      const az = Math.random() * TAU;
      const elev = (Math.random() - 0.35) * Math.PI * 0.85;
      const speed = 78 + Math.random() * 155;
      const r0 = 28 + Math.random() * 82;
      this.burstSparkles.push({
        x: Math.cos(az) * Math.cos(elev) * r0,
        y: PIVOT_Y - 12 + Math.sin(elev) * r0,
        z: Math.sin(az) * Math.cos(elev) * r0,
        vx: Math.cos(az) * Math.cos(elev) * speed,
        vy: Math.sin(elev) * speed - 36,
        vz: Math.sin(az) * Math.cos(elev) * speed,
        size: 4 + Math.random() * 7.5,
        life: 0,
        maxLife: 1.0 + Math.random() * 0.85,
        phase: Math.random() * TAU,
        isStar: Math.random() < 0.78,
        altColor: Math.random() < 0.45,
      });
    }
  }

  triggerPetalBurst(count = 14) {
    if (this.reducedMotion) return;
    const maxP = this.qualityLevel === 1 ? 36 : 18;
    const { cx, cy, scale } = this._getAnchor();
    const spawn = Math.min(count, maxP - this.burstPetals.length);
    for (let i = 0; i < spawn; i++) {
      const angle = -Math.PI / 2 + (Math.random() - 0.5) * 1.9;
      const speed = 45 + Math.random() * 98;
      this.burstPetals.push({
        x: cx + (Math.random() - 0.5) * 190 * scale,
        y: cy - (95 + Math.random() * 105) * scale,
        vx: Math.cos(angle) * speed * 0.72,
        vy: Math.sin(angle) * speed * 0.48 - 18,
        gravity: 34 + Math.random() * 28,
        drag: 0.985,
        size: 5 + Math.random() * 6.5,
        rot: Math.random() * TAU,
        rotSpeed: (Math.random() - 0.5) * 2.6,
        swayPhase: Math.random() * TAU,
        life: 0,
        maxLife: 2.5 + Math.random() * 1.8,
      });
    }
  }

  start() {
    if (this.isRunning || document.hidden || this.reducedMotion) return;
    this.isRunning = true;
    this.lastTimestamp = 0;
    const tick = (ts) => {
      if (!this.isRunning) return;
      if (this.lastTimestamp === 0) this.lastTimestamp = ts;
      const rawMs = ts - this.lastTimestamp;
      this.lastTimestamp = ts;
      const dt = Math.min(rawMs / 1000, 0.05);

      if (rawMs > 0 && rawMs < 200) {
        this.avgFrameMs = this.avgFrameMs * 0.92 + rawMs * 0.08;
        this.qualityCooldown = Math.max(0, this.qualityCooldown - dt);
        if (this.avgFrameMs > 28 && this.qualityLevel === 1 && this.qualityCooldown === 0) {
          this.qualityLevel = 0;
          this.qualityCooldown = 6;
        } else if (this.avgFrameMs < 18.5 && this.qualityLevel === 0 && this.qualityCooldown === 0) {
          this.qualityLevel = 1;
          this.qualityCooldown = 8;
        }
      }

      this.drawFrame(dt);
      this.rafId = window.requestAnimationFrame(tick);
    };
    this.rafId = window.requestAnimationFrame(tick);
  }

  stop() {
    this.isRunning = false;
    if (this.rafId) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = 0;
    }
  }

  _getAnchor() {
    if (this.isCompact) {
      const availH = Math.max(240, this.height * 0.56);
      const baseScale = clamp(Math.min(this.width / 430, availH / 500), 0.52, 0.88);
      return {
        cx: this.width * 0.5,
        cy: this.height * 0.43,
        scale: baseScale,
      };
    }
    const baseScale = clamp(
      Math.min((this.width * 0.48) / 470, (this.height * 0.72) / 510),
      0.66,
      1.14
    );
    return {
      cx: this.width * 0.62,
      cy: this.height * 0.5,
      scale: baseScale,
    };
  }

  _makeProjector(yaw, pitch, cx, cy, scale) {
    const cosY = Math.cos(yaw);
    const sinY = Math.sin(yaw);
    const cosP = Math.cos(pitch);
    const sinP = Math.sin(pitch);

    return {
      rotDir(x, y, z) {
        const x1 = x * cosY - z * sinY;
        const z1 = x * sinY + z * cosY;
        const y2 = y * cosP - z1 * sinP;
        const z2 = y * sinP + z1 * cosP;
        return [x1, y2, z2];
      },
      project(x, y, z) {
        const y0 = y - PIVOT_Y;
        const x1 = x * cosY - z * sinY;
        const z1 = x * sinY + z * cosY;
        const y2 = y0 * cosP - z1 * sinP;
        const z2 = y0 * sinP + z1 * cosP;
        const rz = Math.max(140, z2 + CAM_DIST);
        const k = (FOV / rz) * scale;
        return {
          x: cx + x1 * k,
          y: cy + y2 * k,
          z: z2,
          k,
        };
      },
    };
  }

  /* ---------- Main Frame ---------- */
  drawFrame(dt) {
    const ctx = this.ctx;
    this.elapsed += dt;
    const t = this.elapsed;

    if (!this.isDragging) {
      this.idleSinceDrag += dt;
      this.yaw += this.velYaw * dt;
      this.pitch = clamp(this.pitch + this.velPitch * dt, -0.68, 0.94);
      const decay = Math.exp(-4.2 * dt);
      this.velYaw *= decay;
      this.velPitch *= decay;

      if (this.entrySpinRemaining !== 0) {
        const step = this.entrySpinRemaining * (1 - Math.exp(-3.2 * dt));
        this.yaw += step;
        this.entrySpinRemaining -= step;
        if (Math.abs(this.entrySpinRemaining) < 0.002) {
          this.entrySpinRemaining = 0;
        }
      } else if (this.autoRotate && this.idleSinceDrag > 2.0) {
        this.yaw += 0.22 * dt;
      }
    }

    const zoomLerp = dt > 0 ? 1 - Math.exp(-8.5 * dt) : 1;
    this.zoom += (this.targetZoom - this.zoom) * zoomLerp;

    if (this.entryPop < 1) {
      this.entryPop = Math.min(1, this.entryPop + dt / this.entryDuration);
    }
    const popScale = this.entryPop < 1 ? Math.max(0.06, easeOutBack(this.entryPop)) : 1;
    const popAlpha = clamp(easeOutCubic(Math.min(1, this.entryPop * 1.45)), 0, 1);

    if (this.transitionProgress < 1) {
      this.transitionProgress = Math.min(
        1,
        this.transitionProgress + dt / this.transitionDuration
      );
      if (this.transitionProgress >= 1) this.outgoingVariety = null;
    }

    ctx.clearRect(0, 0, this.width, this.height);

    const anchor = this._getAnchor();
    const bobY = this.reducedMotion ? 0 : Math.sin(t * 1.1) * 4;
    const finalScale = anchor.scale * this.zoom * popScale;
    const cy = anchor.cy + bobY + (1 - Math.min(1, popScale)) * 26;
    const proj = this._makeProjector(this.yaw, this.pitch, anchor.cx, cy, finalScale);

    // Soft ambient studio aura behind bouquet
    const p = this.currentVariety.palette;
    const auraR = 320 * anchor.scale * Math.min(1.6, this.zoom);
    const aura = ctx.createRadialGradient(anchor.cx, cy - 22 * anchor.scale, auraR * 0.06, anchor.cx, cy - 22 * anchor.scale, auraR);
    aura.addColorStop(0, p.glowInner);
    aura.addColorStop(1, p.glowOuter);
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(anchor.cx, cy - 22 * anchor.scale, auraR, 0, TAU);
    ctx.fill();

    // Soft floating floor shadow beneath wrapped stems
    const shScale = anchor.scale * this.zoom * clamp(popScale, 0.35, 1.05);
    const shY = cy + 286 * anchor.scale * this.zoom * 0.92;
    const shG = ctx.createRadialGradient(anchor.cx, shY, 6, anchor.cx, shY, 126 * shScale);
    shG.addColorStop(0, p.shadow);
    shG.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.save();
    ctx.translate(anchor.cx, shY);
    ctx.scale(1.18, 0.22);
    ctx.fillStyle = shG;
    ctx.beginPath();
    ctx.arc(0, 0, 126 * shScale, 0, TAU);
    ctx.fill();
    ctx.restore();

    const sparkleItems = this._updateSparkles(dt, t, proj);

    const easeT = easeOutCubic(this.transitionProgress);
    if (this.outgoingVariety && this.transitionProgress < 1) {
      ctx.save();
      ctx.globalAlpha = 1 - easeT;
      this._render3DBouquet(ctx, this.outgoingVariety, proj, t, 0.95, []);
      ctx.restore();
    }

    const bloomOpen = this.reducedMotion
      ? 1
      : 0.42 + 0.58 * clamp(easeOutCubic(this.entryPop * 1.15), 0, 1);

    ctx.save();
    ctx.globalAlpha = this.outgoingVariety ? easeT : popAlpha;
    this._render3DBouquet(ctx, this.currentVariety, proj, t, bloomOpen, sparkleItems);
    ctx.restore();

    this._updateAndDrawPetals(ctx, dt, t);
  }

  _render3DBouquet(ctx, variety, proj, t, bloomOpen, sparkleItems) {
    const { spots, colors } = this._ensureCaches(variety);
    const p = variety.palette;
    const q = this.drawQueue;
    q.length = 0;

    // 1. 360° Pleated Florist Paper Wrap, Tissue Collar & Lower Skirt
    this._queueWrap3D(q, variety, colors, p, proj, t);

    // 2. Exposed Cut Stem Bundle
    this._queueStemBundle3D(q, p, proj);

    // 3. Curved Stems reaching every bloom & bud
    const blooms = variety.composition.blooms;
    const buds = variety.composition.buds;
    for (let i = 0; i < blooms.length; i++) {
      const b = blooms[i];
      const sway = this.reducedMotion ? 0 : Math.sin(t * 0.95 + b.phase) * 2.5;
      const bx = Math.sin(b.az) * b.radius + sway;
      const bz = -Math.cos(b.az) * b.radius;
      this._queueStemCurve3D(
        q,
        [bx * 0.1, 8, bz * 0.1],
        [bx * 0.56, b.y * 0.46, bz * 0.56],
        [bx, b.y + 8, bz],
        4.1,
        i % 2 === 0 ? p.stem : p.stemLight,
        proj
      );
    }
    for (let i = 0; i < buds.length; i++) {
      const bd = buds[i];
      const sway = this.reducedMotion ? 0 : Math.sin(t * 1.12 + bd.phase) * 3;
      const bx = Math.sin(bd.az) * bd.radius + sway;
      const bz = -Math.cos(bd.az) * bd.radius;
      this._queueStemCurve3D(
        q,
        [bx * 0.1, 4, bz * 0.1],
        [bx * 0.52, bd.y * 0.48, bz * 0.52],
        [bx, bd.y + 8, bz],
        2.9,
        p.stemLight,
        proj
      );
    }

    // 4. Glossy Curved Lily Leaves & Eucalyptus Sprigs (All 360°)
    this._queueFoliage3D(q, colors, p, proj, t);

    // 5. Realistic 3D Opening Buds
    for (let i = 0; i < buds.length; i++) {
      this._queueBud3D(q, buds[i], colors, p, proj, t, bloomOpen);
    }

    // 6. Multi-Slice Lifelike 3D Lily Blooms
    for (let i = 0; i < blooms.length; i++) {
      this._queueBloom3D(q, blooms[i], variety, colors, p, spots, proj, t, bloomOpen, i);
    }

    // 7. 3D Satin Waist Band, Sculpted Double-Loop Bow & Swaying Tails
    this._queueRibbonBow3D(q, colors, p, proj, t);

    // 8. Gentle 3D Sparkles woven behind & in front of the lilies
    for (let i = 0; i < sparkleItems.length; i++) q.push(sparkleItems[i]);

    q.sort((a, b) => b.z - a.z);
    for (let i = 0; i < q.length; i++) q[i].draw(ctx);
  }

  _queueWrap3D(q, variety, colors, p, proj, t) {
    const wp = variety.wrapProfile;
    const N = 32;
    const key = this.keyLight;
    const rim = this.rimLight;
    const breeze = this.reducedMotion ? 0 : Math.sin(t * 0.85) * 1.4;

    // Upper flared pleated florist wrap cone (full 360°)
    for (let i = 0; i < N; i++) {
      const a0 = (i * TAU) / N;
      const a1 = ((i + 1) * TAU) / N;
      const aMid = (a0 + a1) * 0.5;
      const backWeight = (1 - Math.cos(aMid)) * 0.5;
      const h0 =
        wp.frontLow +
        Math.pow((1 - Math.cos(a0)) * 0.5, 0.82) * (wp.backPeak - wp.frontLow) +
        Math.sin(a0 * 4) * 9;
      const h1 =
        wp.frontLow +
        Math.pow((1 - Math.cos(a1)) * 0.5, 0.82) * (wp.backPeak - wp.frontLow) +
        Math.sin(a1 * 4) * 9;

      const rWaist = 33.5;
      const rTop0 = wp.flare + backWeight * 22 + (i % 2 === 0 ? 6 : -5);
      const rTop1 = wp.flare + backWeight * 22 + ((i + 1) % 2 === 0 ? 6 : -5);

      const p0 = [Math.sin(a0) * rWaist, 6, -Math.cos(a0) * rWaist];
      const p1 = [Math.sin(a1) * rWaist, 6, -Math.cos(a1) * rWaist];
      const p2 = [Math.sin(a1) * rTop1, -h1 + breeze * backWeight, -Math.cos(a1) * rTop1];
      const p3 = [Math.sin(a0) * rTop0, -h0 + breeze * backWeight, -Math.cos(a0) * rTop0];

      const u = [p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]];
      const v = [p3[0] - p0[0], p3[1] - p0[1], p3[2] - p0[2]];
      const nCam = proj.rotDir(...norm3(...cross3(u, v)));
      const isFront = nCam[2] < 0;
      const dKey = Math.max(0, dot3(nCam, key) * (isFront ? 1 : -1));
      const dRim = Math.max(0, dot3(nCam, rim) * (isFront ? 1 : -1));
      const lit = clamp(0.32 + dKey * 0.62 + dRim * 0.22, 0, 1);

      const fill = rgbStr(
        isFront
          ? mixRgb(colors.paperOuterShade, colors.paperOuter, lit)
          : mixRgb(colors.paperOuterShade, colors.paperInner, lit * 0.9 + 0.1)
      );

      const sp0 = proj.project(...p0);
      const sp1 = proj.project(...p1);
      const sp2 = proj.project(...p2);
      const sp3 = proj.project(...p3);
      const zAvg = (sp0.z + sp1.z + sp2.z + sp3.z) * 0.25;

      q.push({
        z: zAvg,
        draw(ctx) {
          ctx.beginPath();
          ctx.moveTo(sp0.x, sp0.y);
          ctx.lineTo(sp1.x, sp1.y);
          ctx.lineTo(sp2.x, sp2.y);
          ctx.lineTo(sp3.x, sp3.y);
          ctx.closePath();
          ctx.fillStyle = fill;
          ctx.fill();
          ctx.strokeStyle = p.paperTrim;
          ctx.lineWidth = 0.7;
          ctx.stroke();
        },
      });
    }

    // Ruffled inner tissue collar nestling softly inside rim
    const NT = 24;
    for (let i = 0; i < NT; i++) {
      const a0 = (i * TAU) / NT;
      const a1 = ((i + 1) * TAU) / NT;
      const h0 = 108 + (1 - Math.cos(a0)) * 26 + Math.sin(i * 2.4) * 14;
      const h1 = 108 + (1 - Math.cos(a1)) * 26 + Math.sin((i + 1) * 2.4) * 14;
      const rT0 = 84 + (i % 2) * 14;
      const rT1 = 84 + ((i + 1) % 2) * 14;
      const sp0 = proj.project(Math.sin(a0) * 30, 4, -Math.cos(a0) * 30);
      const sp1 = proj.project(Math.sin(a1) * 30, 4, -Math.cos(a1) * 30);
      const sp2 = proj.project(Math.sin(a1) * rT1, -h1, -Math.cos(a1) * rT1);
      const sp3 = proj.project(Math.sin(a0) * rT0, -h0, -Math.cos(a0) * rT0);
      const fill = rgbStr(mixRgb(colors.tissueShade, colors.tissue, 0.45 + 0.55 * Math.sin(i * 1.7)));

      q.push({
        z: (sp0.z + sp1.z + sp2.z + sp3.z) * 0.25,
        draw(ctx) {
          ctx.beginPath();
          ctx.moveTo(sp0.x, sp0.y);
          ctx.lineTo(sp1.x, sp1.y);
          ctx.lineTo(sp2.x, sp2.y);
          ctx.lineTo(sp3.x, sp3.y);
          ctx.closePath();
          ctx.fillStyle = fill;
          ctx.fill();
        },
      });
    }

    // Lower flared skirt cone wrapping stems down to cut ends
    const NS = 22;
    for (let i = 0; i < NS; i++) {
      const a0 = (i * TAU) / NS;
      const a1 = ((i + 1) * TAU) / NS;
      const p0 = [Math.sin(a0) * 33.5, 6, -Math.cos(a0) * 33.5];
      const p1 = [Math.sin(a1) * 33.5, 6, -Math.cos(a1) * 33.5];
      const p2 = [Math.sin(a1) * 57, 108, -Math.cos(a1) * 57];
      const p3 = [Math.sin(a0) * 57, 108, -Math.cos(a0) * 57];

      const u = [p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]];
      const v = [p3[0] - p0[0], p3[1] - p0[1], p3[2] - p0[2]];
      const nCam = proj.rotDir(...norm3(...cross3(v, u)));
      const lit = clamp(0.28 + Math.max(0, dot3(nCam, key)) * 0.65 + 0.14, 0, 1);
      const fill = rgbStr(mixRgb(colors.paperOuterShade, colors.paperOuter, lit));

      const sp0 = proj.project(...p0);
      const sp1 = proj.project(...p1);
      const sp2 = proj.project(...p2);
      const sp3 = proj.project(...p3);
      q.push({
        z: (sp0.z + sp1.z + sp2.z + sp3.z) * 0.25,
        draw(ctx) {
          ctx.beginPath();
          ctx.moveTo(sp0.x, sp0.y);
          ctx.lineTo(sp1.x, sp1.y);
          ctx.lineTo(sp2.x, sp2.y);
          ctx.lineTo(sp3.x, sp3.y);
          ctx.closePath();
          ctx.fillStyle = fill;
          ctx.fill();
          ctx.strokeStyle = p.paperTrim;
          ctx.lineWidth = 0.6;
          ctx.stroke();
        },
      });
    }
  }

  _queueStemBundle3D(q, p, proj) {
    for (let i = 0; i < 10; i++) {
      const a = (i * TAU) / 10;
      const rTop = i === 0 ? 0 : 12;
      const rBot = i === 0 ? 0 : 21;
      const pt0 = proj.project(Math.sin(a) * rTop, 24, -Math.cos(a) * rTop);
      const pt1 = proj.project(
        Math.sin(a + 0.12) * rBot,
        134 + (i % 3) * 8,
        -Math.cos(a + 0.12) * rBot
      );
      const col = i % 2 === 0 ? p.stem : p.stemLight;
      q.push({
        z: (pt0.z + pt1.z) * 0.5,
        draw(ctx) {
          ctx.strokeStyle = col;
          ctx.lineWidth = Math.max(2, 6.2 * pt1.k);
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(pt0.x, pt0.y);
          ctx.lineTo(pt1.x, pt1.y);
          ctx.stroke();

          ctx.fillStyle = p.stemCut;
          ctx.beginPath();
          ctx.arc(pt1.x, pt1.y, Math.max(1.2, 2.7 * pt1.k), 0, TAU);
          ctx.fill();
        },
      });
    }
  }

  _queueStemCurve3D(q, p0, p1, p2, width, color, proj) {
    const s0 = proj.project(...p0);
    const s1 = proj.project(...p1);
    const s2 = proj.project(...p2);
    q.push({
      z: (s0.z + s1.z + s2.z) / 3 + 4,
      draw(ctx) {
        ctx.strokeStyle = color;
        ctx.lineWidth = Math.max(1.4, width * s1.k);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(s0.x, s0.y);
        ctx.quadraticCurveTo(s1.x, s1.y, s2.x, s2.y);
        ctx.stroke();
      },
    });
  }

  _queueFoliage3D(q, colors, p, proj, t) {
    const key = this.keyLight;
    // Glossy curved lance-shaped lily leaves
    for (let i = 0; i < this.foliage.leaves.length; i++) {
      const lf = this.foliage.leaves[i];
      const sway = this.reducedMotion ? 0 : Math.sin(t * 0.9 + lf.phase) * 0.036;
      const az = lf.az + sway;
      const rx = Math.sin(az);
      const rz = -Math.cos(az);
      const tx = Math.cos(az);
      const tz = Math.sin(az);
      const base = [rx * lf.baseR, lf.baseY, rz * lf.baseR];
      const sinT = Math.sin(lf.tiltOut);
      const cosT = Math.cos(lf.tiltOut);

      const mid = [
        base[0] + rx * sinT * lf.len * 0.56,
        base[1] - cosT * lf.len * 0.56,
        base[2] + rz * sinT * lf.len * 0.56,
      ];
      const tip = [
        base[0] + rx * (sinT * lf.len + 18),
        base[1] - (cosT * lf.len - lf.droop * lf.len * 0.42),
        base[2] + rz * (sinT * lf.len + 18),
      ];
      const sB = proj.project(...base);
      const sM = proj.project(...mid);
      const sT = proj.project(...tip);
      const sL = proj.project(mid[0] - tx * lf.wid, mid[1] + 2, mid[2] - tz * lf.wid);
      const sR = proj.project(mid[0] + tx * lf.wid, mid[1] + 2, mid[2] + tz * lf.wid);

      const nCam = proj.rotDir(...norm3(rx * 0.35, -0.82, rz * 0.35));
      const lit = clamp(0.32 + Math.abs(dot3(nCam, key)) * 0.65, 0, 1);
      const cDark = rgbStr(mixRgb(colors.leafDeep, colors.leaf, lit));
      const cLight = rgbStr(mixRgb(colors.leaf, colors.leafLight, lit));

      q.push({
        z: (sB.z + sM.z * 2 + sT.z) * 0.25,
        draw(ctx) {
          const g = ctx.createLinearGradient(sB.x, sB.y, sT.x, sT.y);
          g.addColorStop(0, cDark);
          g.addColorStop(0.55, cLight);
          g.addColorStop(1, cDark);
          ctx.beginPath();
          ctx.moveTo(sB.x, sB.y);
          ctx.quadraticCurveTo(sL.x, sL.y, sT.x, sT.y);
          ctx.quadraticCurveTo(sR.x, sR.y, sB.x, sB.y);
          ctx.closePath();
          ctx.fillStyle = g;
          ctx.fill();

          ctx.strokeStyle = 'rgba(255, 255, 232, 0.22)';
          ctx.lineWidth = Math.max(0.7, 1.15 * sM.k);
          ctx.beginPath();
          ctx.moveTo(sB.x, sB.y);
          ctx.quadraticCurveTo(sM.x, sM.y, sT.x, sT.y);
          ctx.stroke();
        },
      });
    }

    // Airy eucalyptus sprigs with paired oval silver-green leaves
    for (let s = 0; s < this.foliage.sprigs.length; s++) {
      const sp = this.foliage.sprigs[s];
      const sway = this.reducedMotion ? 0 : Math.sin(t * 1.04 + sp.phase) * 0.036;
      const az = sp.az + sway;
      const rx = Math.sin(az);
      const rz = -Math.cos(az);
      const tx = Math.cos(az);
      const tz = Math.sin(az);
      const sinT = Math.sin(sp.tiltOut);
      const cosT = Math.cos(sp.tiltOut);

      const p0 = [rx * sp.baseR, sp.baseY, rz * sp.baseR];
      const p1 = [
        p0[0] + rx * sinT * sp.len * 0.55,
        p0[1] - cosT * sp.len * 0.55,
        p0[2] + rz * sinT * sp.len * 0.55,
      ];
      const p2 = [
        p0[0] + rx * sinT * sp.len,
        p0[1] - cosT * sp.len + 16,
        p0[2] + rz * sinT * sp.len,
      ];
      this._queueStemCurve3D(q, p0, p1, p2, 1.9, p.eucalyptus, proj);

      for (let i = 1; i <= sp.pairs; i++) {
        const u = i / (sp.pairs + 0.45);
        const bx = (1 - u) * (1 - u) * p0[0] + 2 * (1 - u) * u * p1[0] + u * u * p2[0];
        const by = (1 - u) * (1 - u) * p0[1] + 2 * (1 - u) * u * p1[1] + u * u * p2[1];
        const bz = (1 - u) * (1 - u) * p0[2] + 2 * (1 - u) * u * p1[2] + u * u * p2[2];
        const rad = (1 - u * 0.36) * 11.2;

        for (const side of [-1, 1]) {
          const sPt = proj.project(
            bx + tx * side * rad * 1.15,
            by - 3 + (i % 2) * 2,
            bz + tz * side * rad * 1.15
          );
          const col = (i + side) % 2 === 0 ? p.eucalyptus : p.eucalyptusLight;
          q.push({
            z: sPt.z,
            draw(ctx) {
              ctx.fillStyle = col;
              ctx.beginPath();
              ctx.ellipse(
                sPt.x,
                sPt.y,
                Math.max(2, rad * 0.85 * sPt.k),
                Math.max(1.5, rad * 0.58 * sPt.k),
                side * 0.36,
                0,
                TAU
              );
              ctx.fill();
            },
          });
        }
      }
    }
  }

  _queueBud3D(q, bud, colors, p, proj, t, bloomOpen) {
    const sway = this.reducedMotion ? 0 : Math.sin(t * 1.12 + bud.phase) * 3;
    const bx = Math.sin(bud.az) * bud.radius + sway;
    const by = bud.y;
    const bz = -Math.cos(bud.az) * bud.radius;

    const dir = norm3(
      Math.sin(bud.az) * Math.sin(bud.tiltOut),
      -Math.cos(bud.tiltOut),
      -Math.cos(bud.az) * Math.sin(bud.tiltOut)
    );
    const refUp = Math.abs(dir[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
    const right = norm3(...cross3(refUp, dir));
    const up = norm3(...cross3(dir, right));
    const len = 58 * bud.scale * (0.85 + 0.15 * bloomOpen);
    const wid = 14 * bud.scale;

    const tip = [bx + dir[0] * len, by + dir[1] * len, bz + dir[2] * len];
    const mid = [bx + dir[0] * len * 0.44, by + dir[1] * len * 0.44, bz + dir[2] * len * 0.44];

    const sBase = proj.project(bx, by, bz);
    const sTip = proj.project(...tip);
    const sL = proj.project(mid[0] - right[0] * wid, mid[1] - right[1] * wid, mid[2] - right[2] * wid);
    const sR = proj.project(mid[0] + right[0] * wid, mid[1] + right[1] * wid, mid[2] + right[2] * wid);
    const sU = proj.project(mid[0] + up[0] * wid * 0.65, mid[1] + up[1] * wid * 0.65, mid[2] + up[2] * wid * 0.65);
    const sD = proj.project(mid[0] - up[0] * wid * 0.65, mid[1] - up[1] * wid * 0.65, mid[2] - up[2] * wid * 0.65);

    q.push({
      z: (sBase.z + sTip.z) * 0.5,
      draw(ctx) {
        const g = ctx.createLinearGradient(sBase.x, sBase.y, sTip.x, sTip.y);
        g.addColorStop(0, p.budBase);
        g.addColorStop(0.55, p.budMid);
        g.addColorStop(1, p.budTip);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(sBase.x, sBase.y);
        ctx.quadraticCurveTo(sL.x, sL.y, sTip.x, sTip.y);
        ctx.quadraticCurveTo(sR.x, sR.y, sBase.x, sBase.y);
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(sBase.x, sBase.y);
        ctx.quadraticCurveTo(sU.x, sU.y, sTip.x, sTip.y);
        ctx.quadraticCurveTo(sD.x, sD.y, sBase.x, sBase.y);
        ctx.fill();

        ctx.strokeStyle = p.petalEdge;
        ctx.lineWidth = Math.max(0.6, 0.9 * sBase.k);
        ctx.stroke();

        // Crisp bud ridge highlight
        ctx.strokeStyle = 'rgba(255,255,255,0.34)';
        ctx.lineWidth = Math.max(0.6, 1.0 * sBase.k);
        ctx.beginPath();
        ctx.moveTo(sBase.x, sBase.y);
        ctx.lineTo(sTip.x, sTip.y);
        ctx.stroke();
      },
    });
  }

  /**
   * High-realism 3D Lily Bloom:
   * - 6 true multi-slice curved tepals (3 outer sepals + 3 fuller inner petals)
   *   with cupping, reflexed curl, normal-based velvety shading, rim sheen,
   *   longitudinal veins, central midrib, and throat papillae speckles
   * - Deep glowing nectary throat, 6 arching 3D stamens + two-tone anthers, pistil
   */
  _queueBloom3D(q, bloom, variety, colors, p, spotCache, proj, t, bloomOpen, bloomIdx) {
    const sway = this.reducedMotion ? 0 : Math.sin(t * 0.95 + bloom.phase) * 2.5;
    const lift = this.reducedMotion ? 0 : Math.cos(t * 0.72 + bloom.phase * 1.2) * 1.6;
    const cx = Math.sin(bloom.az) * bloom.radius + sway;
    const cy = bloom.y + lift;
    const cz = -Math.cos(bloom.az) * bloom.radius;

    const normal = norm3(
      Math.sin(bloom.az) * Math.sin(bloom.tiltOut),
      -Math.cos(bloom.tiltOut),
      -Math.cos(bloom.az) * Math.sin(bloom.tiltOut)
    );
    const ref = Math.abs(normal[1]) > 0.92 ? [1, 0, 0] : [0, 1, 0];
    const basisU = norm3(...cross3(ref, normal));
    const basisV = norm3(...cross3(normal, basisU));

    const shape = variety.petalShape;
    const s = bloom.scale;
    const petalLen = 78 * shape.length * s * (0.76 + 0.24 * bloomOpen);
    const petalWid = 56 * shape.width * s;
    const openAngle = 0.7 + 0.62 * bloomOpen;
    const curl = shape.curl;
    const key = this.keyLight;
    const rim = this.rimLight;
    const segs = this.qualityLevel === 1 ? 6 : 4;

    const sCenter = proj.project(cx, cy, cz);

    // Subtle bloom depth shadow halo behind trumpet center
    q.push({
      z: sCenter.z + 3,
      draw(ctx) {
        const rad = Math.max(10, 48 * s * sCenter.k);
        const g = ctx.createRadialGradient(sCenter.x, sCenter.y, rad * 0.08, sCenter.x, sCenter.y, rad);
        g.addColorStop(0, 'rgba(32, 24, 20, 0.16)');
        g.addColorStop(1, 'rgba(32, 24, 20, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(sCenter.x, sCenter.y, rad, 0, TAU);
        ctx.fill();
      },
    });

    // Deep luminous nectary throat glow
    q.push({
      z: sCenter.z + 1.2,
      draw(ctx) {
        const rad = Math.max(5, 22 * s * sCenter.k);
        const g = ctx.createRadialGradient(sCenter.x, sCenter.y, rad * 0.08, sCenter.x, sCenter.y, rad);
        g.addColorStop(0, p.throatDeep);
        g.addColorStop(0.55, p.throat);
        g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(sCenter.x, sCenter.y, rad, 0, TAU);
        ctx.fill();
      },
    });

    // Build all 6 multi-slice 3D curved tepals
    for (let k = 0; k < 6; k++) {
      const isInner = k >= 3;
      const whorlIdx = k % 3;
      const ang = bloom.spin + (whorlIdx * TAU) / 3 + (isInner ? Math.PI / 3 : 0);
      const cosA = Math.cos(ang);
      const sinA = Math.sin(ang);

      const radDir = [
        basisU[0] * cosA + basisV[0] * sinA,
        basisU[1] * cosA + basisV[1] * sinA,
        basisU[2] * cosA + basisV[2] * sinA,
      ];
      const tanDir = [
        -basisU[0] * sinA + basisV[0] * cosA,
        -basisU[1] * sinA + basisV[1] * cosA,
        -basisU[2] * sinA + basisV[2] * cosA,
      ];

      const pLen = petalLen * (isInner ? 1.04 : 0.96);
      const pWid = petalWid * (isInner ? 1.1 : 0.9);
      const spread = openAngle + (isInner ? -0.09 : 0.14);
      const sinS = Math.sin(spread);
      const cosS = Math.cos(spread);
      const spots = this.qualityLevel === 1 ? spotCache[k] : null;

      // Sample spine & left/right curved edge stations along petal length
      const stations = [];
      for (let i = 0; i <= segs; i++) {
        const u = i / segs;
        const arch = Math.sin(u * Math.PI) * 0.15;
        const reflex = Math.pow(u, 2.1) * curl * 0.92;
        const rDist = pLen * (u * sinS + reflex * 0.42);
        const nDist = pLen * (u * cosS + arch - reflex * 0.88);
        // Classic pointed botanical lily width profile
        const wEnv = Math.sin(Math.pow(u, 0.68) * Math.PI) * (1 - 0.18 * u * u);
        const hw = Math.max(0.4, pWid * wEnv);
        // Cup edges subtly upward at base, then curl softly downward toward outer tip
        const cupN = (0.14 - u * 0.24) * pWid * wEnv;

        const m = [
          cx + radDir[0] * rDist + normal[0] * nDist,
          cy + radDir[1] * rDist + normal[1] * nDist,
          cz + radDir[2] * rDist + normal[2] * nDist,
        ];
        const lPt = [
          m[0] - tanDir[0] * hw + normal[0] * cupN,
          m[1] - tanDir[1] * hw + normal[1] * cupN,
          m[2] - tanDir[2] * hw + normal[2] * cupN,
        ];
        const rPt = [
          m[0] + tanDir[0] * hw + normal[0] * cupN,
          m[1] + tanDir[1] * hw + normal[1] * cupN,
          m[2] + tanDir[2] * hw + normal[2] * cupN,
        ];

        stations.push({
          u,
          wEnv,
          m,
          lPt,
          rPt,
          sm: proj.project(...m),
          sl: proj.project(...lPt),
          sr: proj.project(...rPt),
        });
      }

      // Draw each curved quad slice with accurate 3D surface-normal shading!
      for (let i = 0; i < segs; i++) {
        const a = stations[i];
        const b = stations[i + 1];
        const uMid = (a.u + b.u) * 0.5;

        const along = [b.m[0] - a.m[0], b.m[1] - a.m[1], b.m[2] - a.m[2]];
        const across = [a.rPt[0] - a.lPt[0], a.rPt[1] - a.lPt[1], a.rPt[2] - a.lPt[2]];
        const nCam = proj.rotDir(...norm3(...cross3(across, along)));
        const isFront = nCam[2] < 0.08;
        const dKey = Math.max(0, dot3(nCam, key) * (isFront ? 1 : -1));
        const dRim = Math.max(0, dot3(nCam, rim) * (isFront ? 1 : -1));
        const lit = clamp(0.42 + dKey * 0.54 + dRim * 0.24, 0, 1);

        // Smooth continuous botanical gradient along each slice (eliminates horizontal color banding!)
        const sampleCol = (uVal) => {
          const bMix =
            uVal < 0.24
              ? mixRgb(colors.throat, colors.petalBase, uVal / 0.24)
              : uVal < 0.66
              ? mixRgb(colors.petalBase, colors.petalMid, (uVal - 0.24) / 0.42)
              : mixRgb(colors.petalMid, colors.petalTip, (uVal - 0.66) / 0.34);
          return isFront
            ? mixRgb(mixRgb(bMix, colors.petalBack, 0.28), [255, 255, 252], lit * 0.3 + (isInner ? 0.08 : 0))
            : mixRgb(bMix, colors.petalBack, 0.46 - lit * 0.16);
        };

        const cStart = rgbStr(sampleCol(a.u));
        const cEnd = rgbStr(sampleCol(b.u));
        const midColor = rgbaStr(mixRgb(colors.throat, colors.petalTip, uMid * 0.55), isFront ? 0.48 : 0.2);
        const edgeStroke = isFront ? p.petalEdge : rgbaStr(colors.petalBack, 0.35);
        const veinCol = rgbaStr(colors.throat, 0.16);

        // Collect speckles falling inside this slice's u-interval
        let sliceSpots = null;
        if (spots && isFront && uMid > 0.12 && uMid < 0.64) {
          sliceSpots = [];
          for (let spIdx = 0; spIdx < spots.length; spIdx++) {
            const sp = spots[spIdx];
            if (sp.u >= a.u && sp.u < b.u) {
              const localU = (sp.u - a.u) / Math.max(0.01, b.u - a.u);
              const mx = a.sm.x + (b.sm.x - a.sm.x) * localU;
              const my = a.sm.y + (b.sm.y - a.sm.y) * localU;
              const lx = a.sl.x + (b.sl.x - a.sl.x) * localU;
              const ly = a.sl.y + (b.sl.y - a.sl.y) * localU;
              const rx = a.sr.x + (b.sr.x - a.sr.x) * localU;
              const ry = a.sr.y + (b.sr.y - a.sr.y) * localU;
              const vFrac = sp.v * 0.68;
              const sx = vFrac < 0 ? mx + (mx - lx) * vFrac : mx + (rx - mx) * vFrac;
              const sy = vFrac < 0 ? my + (my - ly) * vFrac : my + (ry - my) * vFrac;
              sliceSpots.push({ sx, sy, sr: Math.max(0.65, sp.r * a.sm.k) });
            }
          }
        }

        const zAvg = (a.sl.z + a.sr.z + b.sl.z + b.sr.z) * 0.25 + (isInner ? -0.9 : 0.9);
        q.push({
          z: zAvg,
          draw(ctx) {
            const sliceGrad = ctx.createLinearGradient(a.sm.x, a.sm.y, b.sm.x, b.sm.y);
            sliceGrad.addColorStop(0, cStart);
            sliceGrad.addColorStop(1, cEnd);

            ctx.beginPath();
            ctx.moveTo(a.sl.x, a.sl.y);
            ctx.lineTo(a.sr.x, a.sr.y);
            ctx.lineTo(b.sr.x, b.sr.y);
            ctx.lineTo(b.sl.x, b.sl.y);
            ctx.closePath();
            ctx.fillStyle = sliceGrad;
            ctx.fill();

            // Invisible seam seal eliminating gaps between curved slices
            ctx.strokeStyle = sliceGrad;
            ctx.lineWidth = 1.05;
            ctx.stroke();

            ctx.globalAlpha = 0.62;
            ctx.strokeStyle = edgeStroke;
            ctx.lineWidth = Math.max(0.45, (isInner ? 0.72 : 0.58) * a.sm.k);
            ctx.beginPath();
            ctx.moveTo(a.sl.x, a.sl.y);
            ctx.lineTo(b.sl.x, b.sl.y);
            ctx.moveTo(a.sr.x, a.sr.y);
            ctx.lineTo(b.sr.x, b.sr.y);
            ctx.stroke();
            ctx.globalAlpha = 1;

            // Delicate lateral veins
            if (isFront && i > 0 && i < segs - 1) {
              ctx.strokeStyle = veinCol;
              ctx.lineWidth = Math.max(0.45, 0.65 * a.sm.k);
              ctx.beginPath();
              ctx.moveTo((a.sl.x + a.sm.x) * 0.5, (a.sl.y + a.sm.y) * 0.5);
              ctx.lineTo((b.sl.x + b.sm.x) * 0.5, (b.sl.y + b.sm.y) * 0.5);
              ctx.moveTo((a.sr.x + a.sm.x) * 0.5, (a.sr.y + a.sm.y) * 0.5);
              ctx.lineTo((b.sr.x + b.sm.x) * 0.5, (b.sr.y + b.sm.y) * 0.5);
              ctx.stroke();
            }

            // Crisp central raised midrib
            ctx.strokeStyle = midColor;
            ctx.lineWidth = Math.max(0.6, 1.15 * a.sm.k);
            ctx.beginPath();
            ctx.moveTo(a.sm.x, a.sm.y);
            ctx.lineTo(b.sm.x, b.sm.y);
            ctx.stroke();

            // Authentic lily throat freckles / papillae
            if (sliceSpots && sliceSpots.length > 0) {
              ctx.fillStyle = p.spotColor;
              for (let sIdx = 0; sIdx < sliceSpots.length; sIdx++) {
                const sp = sliceSpots[sIdx];
                ctx.beginPath();
                ctx.arc(sp.sx, sp.sy, sp.sr, 0, TAU);
                ctx.fill();
              }
            }
          },
        });
      }
    }

    // 6 Arching 3D Stamens + two-tone velvety pollen anthers
    for (let st = 0; st < 6; st++) {
      const sa = bloom.spin + (st * TAU) / 6 + 0.28 + (bloomIdx % 2) * 0.1;
      const cosS = Math.cos(sa);
      const sinS = Math.sin(sa);
      const rDir = [
        basisU[0] * cosS + basisV[0] * sinS,
        basisU[1] * cosS + basisV[1] * sinS,
        basisU[2] * cosS + basisV[2] * sinS,
      ];
      const reach = (25 + (st % 2) * 5) * s;
      const rise = (38 + (st % 2) * 6) * s * (0.72 + 0.28 * bloomOpen);

      const pM = proj.project(
        cx + rDir[0] * reach * 0.48 + normal[0] * rise * 0.6,
        cy + rDir[1] * reach * 0.48 + normal[1] * rise * 0.6,
        cz + rDir[2] * reach * 0.48 + normal[2] * rise * 0.6
      );
      const pE = proj.project(
        cx + rDir[0] * reach + normal[0] * rise,
        cy + rDir[1] * reach + normal[1] * rise,
        cz + rDir[2] * reach + normal[2] * rise
      );
      const antherAng = Math.atan2(pE.y - pM.y, pE.x - pM.x) + 1.08;

      q.push({
        z: pE.z - 1.5,
        draw(ctx) {
          ctx.strokeStyle = p.filament;
          ctx.lineWidth = Math.max(0.85, 1.5 * pE.k);
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(sCenter.x, sCenter.y);
          ctx.quadraticCurveTo(pM.x, pM.y, pE.x, pE.y);
          ctx.stroke();

          ctx.save();
          ctx.translate(pE.x, pE.y);
          ctx.rotate(antherAng);
          ctx.fillStyle = p.anther;
          ctx.beginPath();
          ctx.ellipse(0, 0, Math.max(2, 5.4 * pE.k), Math.max(1.1, 2.2 * pE.k), 0, 0, TAU);
          ctx.fill();
          ctx.fillStyle = p.antherLight;
          ctx.beginPath();
          ctx.ellipse(-0.6 * pE.k, -0.55 * pE.k, Math.max(1.2, 3.2 * pE.k), Math.max(0.6, 0.9 * pE.k), 0, 0, TAU);
          ctx.fill();
          ctx.restore();
        },
      });
    }

    // Slender central pistil & three-lobed stigma
    const pPistil = proj.project(
      cx + normal[0] * 36 * s,
      cy + normal[1] * 36 * s,
      cz + normal[2] * 36 * s
    );
    q.push({
      z: pPistil.z - 2.2,
      draw(ctx) {
        ctx.strokeStyle = p.stigma;
        ctx.lineWidth = Math.max(1, 2.0 * pPistil.k);
        ctx.beginPath();
        ctx.moveTo(sCenter.x, sCenter.y);
        ctx.lineTo(pPistil.x, pPistil.y);
        ctx.stroke();
        ctx.fillStyle = p.stigma;
        for (let lb = 0; lb < 3; lb++) {
          const la = (lb * TAU) / 3 - Math.PI * 0.5;
          ctx.beginPath();
          ctx.arc(
            pPistil.x + Math.cos(la) * 1.9 * pPistil.k,
            pPistil.y + Math.sin(la) * 1.7 * pPistil.k,
            Math.max(1.1, 2.0 * pPistil.k),
            0,
            TAU
          );
          ctx.fill();
        }
      },
    });
  }

  _queueRibbonBow3D(q, colors, p, proj, t) {
    const key = this.keyLight;
    const N = 22;
    const rBand = 35.8;

    // 360° Continuous Satin Waist Band
    for (let i = 0; i < N; i++) {
      const a0 = (i * TAU) / N;
      const a1 = ((i + 1) * TAU) / N;
      const s0 = proj.project(Math.sin(a0) * rBand, -6, -Math.cos(a0) * rBand);
      const s1 = proj.project(Math.sin(a1) * rBand, -6, -Math.cos(a1) * rBand);
      const s2 = proj.project(Math.sin(a1) * rBand, 14, -Math.cos(a1) * rBand);
      const s3 = proj.project(Math.sin(a0) * rBand, 14, -Math.cos(a0) * rBand);
      const nCam = proj.rotDir(Math.sin((a0 + a1) * 0.5), 0, -Math.cos((a0 + a1) * 0.5));
      const lit = clamp(0.24 + Math.max(0, dot3(nCam, key)) * 0.78, 0, 1);
      const fill = rgbStr(mixRgb(colors.ribbonDeep, colors.ribbonLight, lit));

      q.push({
        z: (s0.z + s1.z + s2.z + s3.z) * 0.25 - 1,
        draw(ctx) {
          ctx.beginPath();
          ctx.moveTo(s0.x, s0.y);
          ctx.lineTo(s1.x, s1.y);
          ctx.lineTo(s2.x, s2.y);
          ctx.lineTo(s3.x, s3.y);
          ctx.closePath();
          ctx.fillStyle = fill;
          ctx.fill();
        },
      });
    }

    // Sculpted 3D Bow Loops on front waist
    const bowZ = -39;
    for (const side of [-1, 1]) {
      const sp0 = proj.project(side * 4, 2, bowZ);
      const sp1 = proj.project(side * 48, -26, bowZ - 14);
      const sp2 = proj.project(side * 60, 14, bowZ - 12);
      const sp3 = proj.project(side * 4, 11, bowZ);
      const spIn = proj.project(side * 29, 6, bowZ - 6);
      q.push({
        z: (sp0.z + sp1.z + sp2.z + sp3.z) * 0.25 - 3,
        draw(ctx) {
          const g = ctx.createLinearGradient(sp1.x, sp1.y, sp3.x, sp3.y);
          g.addColorStop(0, p.ribbonLight);
          g.addColorStop(0.55, p.ribbon);
          g.addColorStop(1, p.ribbonDeep);
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.moveTo(sp0.x, sp0.y);
          ctx.bezierCurveTo(sp1.x, sp1.y, sp2.x, sp2.y, sp3.x, sp3.y);
          ctx.closePath();
          ctx.fill();

          ctx.fillStyle = p.ribbonDeep;
          ctx.globalAlpha = 0.36;
          ctx.beginPath();
          ctx.ellipse(
            spIn.x,
            spIn.y,
            Math.max(3, 12.5 * spIn.k),
            Math.max(2, 5.5 * spIn.k),
            side * -0.22,
            0,
            TAU
          );
          ctx.fill();
          ctx.globalAlpha = 1;
        },
      });
    }

    // Centered Satin Knot
    const sKnot = proj.project(0, 4, bowZ - 4);
    q.push({
      z: sKnot.z - 4,
      draw(ctx) {
        const kw = Math.max(4, 11 * sKnot.k);
        const kh = Math.max(4, 11 * sKnot.k);
        const g = ctx.createLinearGradient(sKnot.x - kw, sKnot.y - kh, sKnot.x + kw, sKnot.y + kh);
        g.addColorStop(0, p.ribbonLight);
        g.addColorStop(0.55, p.ribbon);
        g.addColorStop(1, p.ribbonDeep);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.ellipse(sKnot.x, sKnot.y, kw, kh, 0, 0, TAU);
        ctx.fill();
      },
    });

    // Two gracefully swaying notched 3D ribbon tails
    const sway = this.reducedMotion ? 0 : Math.sin(t * 1.15) * 8;
    for (const side of [-1, 1]) {
      const a0 = proj.project(side * 4, 14, bowZ - 1);
      const a1 = proj.project(side * 24 + sway * 0.4, 58, bowZ - 14);
      const a2 = proj.project(side * 38 + sway, 114, bowZ - 24);
      const notch = proj.project(side * 28 + sway, 98, bowZ - 21);
      const b2 = proj.project(side * 22 + sway, 108, bowZ - 22);
      const b1 = proj.project(side * 12 + sway * 0.4, 56, bowZ - 12);
      q.push({
        z: (a0.z + a1.z + a2.z) / 3 - 2,
        draw(ctx) {
          const g = ctx.createLinearGradient(a0.x, a0.y, a2.x, a2.y);
          g.addColorStop(0, p.ribbonDeep);
          g.addColorStop(0.45, p.ribbon);
          g.addColorStop(1, p.ribbonLight);
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.moveTo(a0.x, a0.y);
          ctx.quadraticCurveTo(a1.x, a1.y, a2.x, a2.y);
          ctx.lineTo(notch.x, notch.y);
          ctx.lineTo(b2.x, b2.y);
          ctx.quadraticCurveTo(b1.x, b1.y, a0.x, a0.y);
          ctx.closePath();
          ctx.fill();
        },
      });
    }
  }

  _updateSparkles(dt, t, proj) {
    const items = [];
    const p = this.currentVariety.palette;

    if (this.sparklesEnabled) {
      const maxAmb =
        this.qualityLevel === 1
          ? this.ambientSparkles.length
          : Math.ceil(this.ambientSparkles.length * 0.55);

      for (let i = 0; i < maxAmb; i++) {
        const sp = this.ambientSparkles[i];
        if (!this.reducedMotion) {
          sp.angle += sp.orbitSpeed * dt;
          sp.y -= sp.riseSpeed * dt;
          if (sp.y < -320) {
            sp.y = 120;
            sp.angle = Math.random() * TAU;
          }
        }
        const pulse = this.reducedMotion
          ? 0.68
          : Math.max(0, Math.sin(t * sp.twinkleSpeed + sp.twinklePhase));
        const alpha = 0.22 + Math.pow(pulse, 1.8) * 0.68;
        const pt = proj.project(Math.sin(sp.angle) * sp.dist, sp.y, -Math.cos(sp.angle) * sp.dist);
        const radius = sp.size * (0.55 + pulse * 0.6) * pt.k;
        const glowColor = sp.altColor ? p.sparkleAlt : p.sparkleGlow;

        items.push({
          z: pt.z,
          draw(ctx) {
            drawSparkle(ctx, pt.x, pt.y, radius, alpha, sp.isStar, p.sparkleCore, glowColor);
          },
        });
      }
    }

    for (let i = this.burstSparkles.length - 1; i >= 0; i--) {
      const bs = this.burstSparkles[i];
      bs.life += dt;
      if (bs.life >= bs.maxLife) {
        this.burstSparkles.splice(i, 1);
        continue;
      }
      bs.vx *= 0.96;
      bs.vy = bs.vy * 0.96 + 24 * dt;
      bs.vz *= 0.96;
      bs.x += bs.vx * dt;
      bs.y += bs.vy * dt;
      bs.z += bs.vz * dt;

      const u = bs.life / bs.maxLife;
      const env = u < 0.18 ? u / 0.18 : 1 - Math.pow((u - 0.18) / 0.82, 1.5);
      const alpha = clamp(env * (0.68 + 0.32 * Math.sin(t * 14 + bs.phase)), 0, 1);
      const pt = proj.project(bs.x, bs.y, bs.z);
      const radius = bs.size * (0.65 + env * 0.65) * pt.k;
      const glowColor = bs.altColor ? p.sparkleAlt : p.sparkleGlow;

      items.push({
        z: pt.z,
        draw(ctx) {
          drawSparkle(ctx, pt.x, pt.y, radius, alpha, bs.isStar, p.sparkleCore, glowColor);
        },
      });
    }

    return items;
  }

  _updateAndDrawPetals(ctx, dt, t) {
    if (this.reducedMotion) return;
    const p = this.currentVariety.palette;
    for (let i = this.burstPetals.length - 1; i >= 0; i--) {
      const bp = this.burstPetals[i];
      bp.life += dt;
      if (bp.life >= bp.maxLife || bp.y > this.height + 40) {
        this.burstPetals.splice(i, 1);
        continue;
      }
      bp.vx *= bp.drag;
      bp.vy = bp.vy * bp.drag + bp.gravity * dt;
      bp.x += bp.vx * dt + Math.sin(t * 2.2 + bp.swayPhase) * 26 * dt;
      bp.y += bp.vy * dt;
      bp.rot += bp.rotSpeed * dt;
      const alpha = (1 - Math.pow(bp.life / bp.maxLife, 2)) * 0.9;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(bp.x, bp.y);
      ctx.rotate(bp.rot);
      ctx.fillStyle = p.particlePetal;
      ctx.beginPath();
      ctx.moveTo(0, -bp.size);
      ctx.bezierCurveTo(bp.size * 0.82, -bp.size * 0.36, bp.size * 0.66, bp.size * 0.7, 0, bp.size * 0.95);
      ctx.bezierCurveTo(-bp.size * 0.66, bp.size * 0.7, -bp.size * 0.82, -bp.size * 0.36, 0, -bp.size);
      ctx.fill();
      ctx.strokeStyle = p.particleShade;
      ctx.lineWidth = 0.6;
      ctx.stroke();
      ctx.restore();
    }
  }
}

function drawSparkle(ctx, x, y, r, alpha, isStar, coreColor, glowColor) {
  if (r < 0.8) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);

  const haloR = r * 2.1;
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, haloR);
  g.addColorStop(0, glowColor);
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, haloR, 0, TAU);
  ctx.fill();

  if (isStar) {
    ctx.fillStyle = coreColor;
    ctx.beginPath();
    ctx.moveTo(0, -r * 1.45);
    ctx.quadraticCurveTo(r * 0.14, -r * 0.14, r * 1.45, 0);
    ctx.quadraticCurveTo(r * 0.14, r * 0.14, 0, r * 1.45);
    ctx.quadraticCurveTo(-r * 0.14, r * 0.14, -r * 1.45, 0);
    ctx.quadraticCurveTo(-r * 0.14, -r * 0.14, 0, -r * 1.45);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.fillStyle = coreColor;
    ctx.beginPath();
    ctx.arc(0, 0, Math.max(1.2, r * 0.44), 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}
