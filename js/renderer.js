/**
 * Fleur de Lily — 360° "I LOVE YOU" Typographic Lily Bouquet Engine
 *
 * Sculpted entirely from 2,300+ crisp 3D "I LOVE YOU" text instances (customizable phrase),
 * rendered through pre-rasterized offscreen sprite stamps (ctx.drawImage) for silky-smooth
 * 60fps on phones, tablets, laptops, and older browsers — with zero external dependencies.
 *
 * Features:
 * - True 360° horizontal drag/touch spin + vertical pitch tilt + inertial momentum
 * - Scroll wheel & two-finger pinch zoom (up to 3.0x so you can read every "I LOVE YOU"!)
 * - Elastic entry pop-up animation with welcoming spin-in & bloom unfold
 * - 3D twinkling 4-point star sparkles ON by default (front & back depth-sorted)
 * - Soft watercolor depth halos beneath blooms/wrap so lily shapes read clearly at every angle
 * - Dynamic variety morphing when clicking navigation bar links
 * - Intelligent DPR capping, adaptive quality scaler, visibility pause & reduced-motion support
 */

const TAU = Math.PI * 2;
const FOV = 740;
const CAM_DIST = 665;
const PIVOT_Y = -112;

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function easeOutCubic(t) {
  return 1 - Math.pow(1 - t, 3);
}

function easeOutBack(t) {
  const c1 = 1.58;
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

function isDarkColor(hex) {
  if (!hex || hex[0] !== '#') return false;
  const h = hex.slice(1, 7);
  const n = parseInt(h, 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  return r * 0.299 + g * 0.587 + b * 0.114 < 110;
}

/**
 * Create a high-resolution offscreen canvas stamp of the bouquet phrase ("I LOVE YOU").
 * Baking font rasterization + subtle edge contrast ONCE lets us draw 2,500+ words
 * per frame at 60fps via ctx.drawImage instead of slow fillText calls.
 */
function makeTextSprite(phrase, fillStyle, strokeStyle, shadowColor, bold = false) {
  const text = (phrase || 'I LOVE YOU').trim().toUpperCase().slice(0, 18) || 'I LOVE YOU';
  const fontSize = 18;
  const fontSpec = `${bold ? 700 : 600} ${fontSize}px "Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, sans-serif`;

  const measureCanvas = document.createElement('canvas');
  const mctx = measureCanvas.getContext('2d');
  mctx.font = fontSpec;
  const measured = mctx.measureText(text).width;

  const padX = 8;
  const padY = 6;
  const w = Math.max(48, Math.ceil(measured + padX * 2));
  const h = Math.ceil(fontSize + padY * 2);

  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  ctx.font = fontSpec;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';

  if (shadowColor) {
    ctx.shadowColor = shadowColor;
    ctx.shadowBlur = 3;
    ctx.shadowOffsetY = 0.8;
  }

  if (strokeStyle) {
    ctx.strokeStyle = strokeStyle;
    ctx.lineWidth = 2.4;
    ctx.strokeText(text, w * 0.5, h * 0.5);
  }

  ctx.fillStyle = fillStyle;
  ctx.fillText(text, w * 0.5, h * 0.5);

  return {
    canvas: c,
    aspect: w / h,
  };
}

/** Build a complete typographic sprite palette for a lily variety */
function buildSpriteAtlas(variety, phrase) {
  const p = variety.palette;
  const darkTheme = isDarkColor(variety.themeColor);
  const softShadow = darkTheme
    ? 'rgba(0, 0, 0, 0.35)'
    : 'rgba(42, 34, 24, 0.22)';

  // For white/cream lilies on light backdrops, bake a subtle champagne-umber edge so
  // every single luminous petal word reads crisply like embossed stationery!
  const petalStroke =
    variety.id === 'white-serenity'
      ? 'rgba(130, 122, 102, 0.38)'
      : variety.id === 'royal-cream'
      ? 'rgba(108, 96, 56, 0.34)'
      : darkTheme
      ? 'rgba(18, 24, 34, 0.3)'
      : 'rgba(255, 255, 255, 0.14)';

  const tipColor =
    variety.id === 'white-serenity'
      ? '#4f5243'
      : variety.id === 'royal-cream'
      ? '#6b5a28'
      : variety.id === 'stargazer-blush'
      ? '#9b244e'
      : variety.id === 'golden-dawn'
      ? '#a84f14'
      : p.petalTip;

  const petalMidColor =
    variety.id === 'white-serenity'
      ? '#6a6654'
      : variety.id === 'royal-cream'
      ? '#836f32'
      : variety.id === 'stargazer-blush'
      ? '#c83a6b'
      : variety.id === 'golden-dawn'
      ? '#cc6822'
      : p.petalMid;

  const petalBaseColor =
    variety.id === 'white-serenity'
      ? '#7c8164'
      : variety.id === 'royal-cream'
      ? '#9c8642'
      : p.petalBase;

  return {
    petalBase: makeTextSprite(phrase, petalBaseColor, petalStroke, softShadow, true),
    petalMid: makeTextSprite(phrase, petalMidColor, petalStroke, softShadow, true),
    petalTip: makeTextSprite(phrase, tipColor, petalStroke, softShadow, true),
    petalWhiteGlow: makeTextSprite(
      phrase,
      darkTheme ? p.petalTip : tipColor,
      darkTheme ? 'rgba(18, 24, 34, 0.36)' : 'rgba(255, 255, 255, 0.52)',
      softShadow,
      true
    ),
    throat: makeTextSprite(phrase, p.throatDeep, null, softShadow, true),
    spot: makeTextSprite(phrase, p.spotColor, null, null, true),
    anther: makeTextSprite(phrase, p.anther, null, 'rgba(60, 28, 10, 0.24)', true),
    filament: makeTextSprite(phrase, p.filament, 'rgba(112, 92, 34, 0.28)', null, false),
    stigma: makeTextSprite(phrase, p.stigma, null, null, true),
    bud: makeTextSprite(phrase, p.budMid, petalStroke, softShadow, true),
    stem: makeTextSprite(phrase, p.stem, null, null, true),
    stemLight: makeTextSprite(phrase, p.stemLight, null, null, false),
    leaf: makeTextSprite(phrase, p.leaf, null, 'rgba(20, 32, 22, 0.22)', true),
    leafLight: makeTextSprite(phrase, p.leafLight, null, null, false),
    eucalyptus: makeTextSprite(phrase, p.eucalyptus, null, null, false),
    paperLight: makeTextSprite(
      phrase,
      darkTheme ? '#c6d0d8' : p.paperOuterShade,
      null,
      null,
      false
    ),
    paperMid: makeTextSprite(
      phrase,
      darkTheme ? '#8d9eae' : p.paperOuterShade,
      null,
      null,
      true
    ),
    tissue: makeTextSprite(
      phrase,
      variety.id === 'white-serenity' ? '#b3a895' : p.tissueShade,
      null,
      null,
      false
    ),
    ribbon: makeTextSprite(phrase, p.ribbon, null, 'rgba(0,0,0,0.2)', true),
    ribbonLight: makeTextSprite(phrase, p.ribbonLight, null, null, true),
    ribbonDeep: makeTextSprite(phrase, p.ribbonDeep, null, null, true),
    sparkle: makeTextSprite(phrase, p.sparkleCore, null, p.sparkleGlow, true),
  };
}

/**
 * Generate the full 3D point cloud of "I LOVE YOU" text nodes sculpting
 * every petal, stamen, bud, leaf, eucalyptus sprig, stem, wrap pleat, and ribbon bow!
 */
function buildBouquetTextCloud(variety) {
  const nodes = [];
  const rand = mulberry32(4207 + variety.id.length * 131);
  const comp = variety.composition;
  const shape = variety.petalShape;
  const wp = variety.wrapProfile;

  // Helper to push a text node
  // kind: role for dynamic sizing & sorting bias
  // spriteKey: key into sprite atlas
  const pushNode = (x, y, z, spriteKey, size, alpha, angle = 0, meta = null) => {
    nodes.push({
      x,
      y,
      z,
      spriteKey,
      size,
      alpha,
      angle,
      dirX: meta?.dirX ?? 0,
      dirY: meta?.dirY ?? 0,
      dirZ: meta?.dirZ ?? 0,
      phase: meta?.phase ?? rand() * TAU,
      swayAmp: meta?.swayAmp ?? 0,
      followTangent: Boolean(meta?.followTangent),
      kind: meta?.kind ?? 'body',
      burstDir: meta?.burstDir ?? norm3(x + (rand() - 0.5) * 40, y + 110, z + (rand() - 0.5) * 40),
    });
  };

  // --- 1. 3D Lily Blooms (~1,280–1,420 "I LOVE YOU" words) ---
  for (let bIdx = 0; bIdx < comp.blooms.length; bIdx++) {
    const b = comp.blooms[bIdx];
    const cx = Math.sin(b.az) * b.radius;
    const cy = b.y;
    const cz = -Math.cos(b.az) * b.radius;

    const normal = norm3(
      Math.sin(b.az) * Math.sin(b.tiltOut),
      -Math.cos(b.tiltOut),
      -Math.cos(b.az) * Math.sin(b.tiltOut)
    );
    const ref = Math.abs(normal[1]) > 0.92 ? [1, 0, 0] : [0, 1, 0];
    const basisU = norm3(...cross3(ref, normal));
    const basisV = norm3(...cross3(normal, basisU));
    const s = b.scale;
    const petalLen = 72 * shape.length * s;
    const petalWid = 50 * shape.width * s;
    const openAngle = 1.24;
    const curl = shape.curl;

    // Glowing throat core ring
    for (let tIdx = 0; tIdx < 5; tIdx++) {
      const ta = (tIdx * TAU) / 5 + b.spin;
      const tr = 6 * s;
      pushNode(
        cx + (basisU[0] * Math.cos(ta) + basisV[0] * Math.sin(ta)) * tr,
        cy + (basisU[1] * Math.cos(ta) + basisV[1] * Math.sin(ta)) * tr,
        cz + (basisU[2] * Math.cos(ta) + basisV[2] * Math.sin(ta)) * tr,
        'throat',
        6.8 * s,
        0.92,
        0,
        { phase: b.phase, swayAmp: 2.2, kind: 'bloom' }
      );
    }

    // 6 Curved 3D Tepals (3 outer sepals + 3 inner fuller petals)
    for (let k = 0; k < 6; k++) {
      const isInner = k >= 3;
      const whorlIdx = k % 3;
      const ang = b.spin + (whorlIdx * TAU) / 3 + (isInner ? Math.PI / 3 : 0);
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

      const pLen = petalLen * (isInner ? 1.03 : 0.96);
      const pWid = petalWid * (isInner ? 1.12 : 0.94);
      const spread = openAngle + (isInner ? -0.1 : 0.14);
      const sinS = Math.sin(spread);
      const cosS = Math.cos(spread);

      // 6 rows along petal length × variable columns across petal width (~19 words/petal)
      const rows = 6;
      for (let ri = 0; ri < rows; ri++) {
        const u = (ri + 0.55) / rows; // 0.09 .. 0.92
        const arch = Math.sin(u * Math.PI) * 0.16;
        const droop = Math.pow(u, 2.05) * curl * 0.62;
        const distR = pLen * (u * sinS + droop * 0.45);
        const distN = pLen * (u * cosS + arch - droop * 0.85);

        // Organic lily petal width envelope (wide mid-petal, tapered pointed tip)
        const widthEnv = Math.sin(Math.pow(u, 0.72) * Math.PI);
        const cols = u < 0.2 ? 2 : u < 0.72 ? 4 : u < 0.88 ? 3 : 1;

        for (let ci = 0; ci < cols; ci++) {
          const vNorm = cols === 1 ? 0 : (ci / (cols - 1)) * 2 - 1;
          const offT = vNorm * pWid * widthEnv * 0.82;
          const px = cx + radDir[0] * distR + normal[0] * distN + tanDir[0] * offT;
          const py = cy + radDir[1] * distR + normal[1] * distN + tanDir[1] * offT;
          const pz = cz + radDir[2] * distR + normal[2] * distN + tanDir[2] * offT;

          let spriteKey = 'petalMid';
          if (u < 0.25) {
            spriteKey = 'petalBase';
          } else if (u > 0.72) {
            spriteKey = isInner ? 'petalWhiteGlow' : 'petalTip';
          } else if (Math.abs(vNorm) > 0.75 && isInner) {
            spriteKey = 'petalWhiteGlow';
          } else if (u < 0.54 && Math.abs(vNorm) < 0.45 && rand() < (variety.petalShape.spotCount > 8 ? 0.45 : 0.14)) {
            spriteKey = 'spot';
          } else if (!isInner) {
            spriteKey = 'petalBase';
          }

          const sz = (5.8 + (1 - Math.abs(vNorm) * 0.25) * 2.1) * s * (0.88 + widthEnv * 0.2);
          pushNode(px, py, pz, spriteKey, sz, isInner ? 0.96 : 0.88, 0, {
            dirX: radDir[0],
            dirY: radDir[1],
            dirZ: radDir[2],
            followTangent: true,
            phase: b.phase,
            swayAmp: 2.2,
            kind: 'bloom',
          });
        }
      }
    }

    // 6 Arching 3D Stamens + glowing golden/rust pollen anthers
    for (let st = 0; st < 6; st++) {
      const sa = b.spin + (st * TAU) / 6 + 0.26 + (bIdx % 2) * 0.1;
      const rDir = [
        basisU[0] * Math.cos(sa) + basisV[0] * Math.sin(sa),
        basisU[1] * Math.cos(sa) + basisV[1] * Math.sin(sa),
        basisU[2] * Math.cos(sa) + basisV[2] * Math.sin(sa),
      ];
      const reach = (24 + (st % 2) * 5) * s;
      const rise = (36 + (st % 2) * 5) * s;

      // Filament mid text
      pushNode(
        cx + rDir[0] * reach * 0.5 + normal[0] * rise * 0.55,
        cy + rDir[1] * reach * 0.5 + normal[1] * rise * 0.55,
        cz + rDir[2] * reach * 0.5 + normal[2] * rise * 0.55,
        'filament',
        4.6 * s,
        0.85,
        0,
        { phase: b.phase, swayAmp: 2.5, kind: 'stamen' }
      );
      // Anther tip text (bright amber/rust pop!)
      pushNode(
        cx + rDir[0] * reach + normal[0] * rise,
        cy + rDir[1] * reach + normal[1] * rise,
        cz + rDir[2] * reach + normal[2] * rise,
        'anther',
        6.1 * s,
        0.98,
        (rand() - 0.5) * 0.4,
        { phase: b.phase, swayAmp: 2.8, kind: 'anther' }
      );
    }

    // Central pistil stigma text
    pushNode(
      cx + normal[0] * 35 * s,
      cy + normal[1] * 35 * s,
      cz + normal[2] * 35 * s,
      'stigma',
      5.8 * s,
      0.95,
      0,
      { phase: b.phase, swayAmp: 2.2, kind: 'anther' }
    );
  }

  // --- 2. 3D Lily Buds (~130 words) ---
  for (let i = 0; i < comp.buds.length; i++) {
    const bd = comp.buds[i];
    const bx = Math.sin(bd.az) * bd.radius;
    const by = bd.y;
    const bz = -Math.cos(bd.az) * bd.radius;
    const dir = norm3(
      Math.sin(bd.az) * Math.sin(bd.tiltOut),
      -Math.cos(bd.tiltOut),
      -Math.cos(bd.az) * Math.sin(bd.tiltOut)
    );
    const len = 54 * bd.scale;
    for (let uStep = 0; uStep < 5; uStep++) {
      const u = uStep / 4;
      const spread = Math.sin(u * Math.PI) * 9 * bd.scale;
      const ringN = uStep === 0 || uStep === 4 ? 1 : 3;
      for (let r = 0; r < ringN; r++) {
        const ra = (r * TAU) / ringN + u;
        pushNode(
          bx + dir[0] * len * u + Math.cos(ra) * spread,
          by + dir[1] * len * u,
          bz + dir[2] * len * u + Math.sin(ra) * spread,
          u > 0.4 ? 'bud' : 'stemLight',
          5.8 * bd.scale,
          0.92,
          0,
          { dirX: dir[0], dirY: dir[1], dirZ: dir[2], followTangent: true, phase: bd.phase, swayAmp: 3, kind: 'bud' }
        );
      }
    }
    // Slender bud stem down to waist
    for (let sStep = 1; sStep <= 6; sStep++) {
      const u = sStep / 7;
      pushNode(
        bx * (1 - u * 0.9),
        by * (1 - u) + 6 * u,
        bz * (1 - u * 0.9),
        'stemLight',
        4.6,
        0.72,
        0,
        { phase: bd.phase, swayAmp: 1.5, kind: 'stem' }
      );
    }
  }

  // --- 3. 3D Stems & Cut Bundle (~180 words) ---
  for (let i = 0; i < comp.blooms.length; i++) {
    const b = comp.blooms[i];
    const bx = Math.sin(b.az) * b.radius;
    const bz = -Math.cos(b.az) * b.radius;
    for (let sStep = 1; sStep <= 7; sStep++) {
      const u = sStep / 8;
      pushNode(
        bx * (1 - u * 0.88),
        b.y * (1 - u) + 12 * u,
        bz * (1 - u * 0.88),
        sStep % 2 === 0 ? 'stem' : 'stemLight',
        4.9,
        0.78,
        0,
        { phase: b.phase, swayAmp: 1.2, kind: 'stem' }
      );
    }
  }
  // Cut lower stem bundle below ribbon waist
  for (let i = 0; i < 8; i++) {
    const a = (i * TAU) / 8;
    for (let sStep = 0; sStep < 5; sStep++) {
      const u = sStep / 4;
      const r = 10 + u * 16;
      pushNode(
        Math.sin(a) * r,
        36 + u * 102,
        -Math.cos(a) * r,
        i % 2 === 0 ? 'stem' : 'stemLight',
        5.1,
        0.84,
        (rand() - 0.5) * 0.15,
        { kind: 'stem' }
      );
    }
  }

  // --- 4. 3D Lance Leaves & Eucalyptus Sprigs (~290 words) ---
  for (let i = 0; i < 12; i++) {
    const az = (i * TAU) / 12 + 0.22;
    const rx = Math.sin(az);
    const rz = -Math.cos(az);
    const tx = Math.cos(az);
    const tz = Math.sin(az);
    const baseR = 40 + (i % 2) * 8;
    const baseY = -66 - (i % 3) * 18;
    const len = 136 + (i % 2) * 26;
    const tiltOut = 1.02 + (i % 3) * 0.14;
    const sinT = Math.sin(tiltOut);
    const cosT = Math.cos(tiltOut);

    for (let step = 0; step < 6; step++) {
      const u = (step + 0.4) / 6;
      const wEnv = Math.sin(u * Math.PI) * 15;
      const px = rx * (baseR + sinT * len * u);
      const py = baseY - cosT * len * u + u * u * 26;
      const pz = rz * (baseR + sinT * len * u);
      const cols = step > 0 && step < 5 ? 2 : 1;
      for (let c = 0; c < cols; c++) {
        const side = cols === 1 ? 0 : c === 0 ? -1 : 1;
        pushNode(
          px + tx * side * wEnv * 0.72,
          py,
          pz + tz * side * wEnv * 0.72,
          (step + i) % 2 === 0 ? 'leaf' : 'leafLight',
          5.6,
          0.9,
          0,
          { dirX: rx * sinT, dirY: -cosT, dirZ: rz * sinT, followTangent: true, phase: i * 0.7, swayAmp: 2.2, kind: 'leaf' }
        );
      }
    }
  }

  for (let s = 0; s < 6; s++) {
    const az = (s * TAU) / 6 + 0.42;
    const rx = Math.sin(az);
    const rz = -Math.cos(az);
    const tx = Math.cos(az);
    const tz = Math.sin(az);
    for (let i = 1; i <= 5; i++) {
      const u = i / 5.4;
      const dist = 34 + u * 116;
      const py = -112 - u * 165;
      for (const side of [-1, 1]) {
        pushNode(
          rx * dist + tx * side * 14,
          py,
          rz * dist + tz * side * 14,
          'eucalyptus',
          4.9,
          0.84,
          side * 0.25,
          { phase: s * 0.9, swayAmp: 2.6, kind: 'leaf' }
        );
      }
    }
  }

  // --- 5. 3D Pleated Florist Wrapping Paper & Tissue Collar (~420 words) ---
  const wrapRings = [
    { u: 0.18, rAdd: 12, sz: 4.8 },
    { u: 0.4, rAdd: 42, sz: 5.2 },
    { u: 0.64, rAdd: 74, sz: 5.6 },
    { u: 0.88, rAdd: 102, sz: 6.0 },
  ];
  for (const ring of wrapRings) {
    const count = Math.round(18 + ring.u * 18);
    for (let i = 0; i < count; i++) {
      const a = (i * TAU) / count + ring.u * 0.18;
      const backWeight = Math.pow((1 - Math.cos(a)) * 0.5, 0.88);
      const topH = wp.frontLow + backWeight * (wp.backPeak - wp.frontLow) + Math.sin(a * 4) * 10;
      const r = 34 + ring.u * (wp.flare - 34 + backWeight * 22) + (i % 2 === 0 ? 5 : -5);
      const py = 6 - ring.u * topH;
      pushNode(
        Math.sin(a) * r,
        py,
        -Math.cos(a) * r,
        ring.u > 0.7 ? 'paperMid' : 'paperLight',
        ring.sz,
        0.58 + ring.u * 0.2,
        0,
        { kind: 'wrap' }
      );
    }
  }
  // Tissue ruffle peeking inside rim
  for (let i = 0; i < 26; i++) {
    const a = (i * TAU) / 26;
    const h = 104 + (1 - Math.cos(a)) * 28 + Math.sin(i * 2.5) * 12;
    const r = 82 + (i % 2) * 14;
    pushNode(
      Math.sin(a) * r,
      -h,
      -Math.cos(a) * r,
      'tissue',
      5.1,
      0.72,
      (rand() - 0.5) * 0.25,
      { kind: 'wrap' }
    );
  }
  // Lower wrap skirt cone below waist
  for (let rIdx = 0; rIdx < 4; rIdx++) {
    const u = (rIdx + 0.35) / 4;
    const r = 34 + u * 26;
    const py = 12 + u * 86;
    const count = 14 + rIdx * 3;
    for (let i = 0; i < count; i++) {
      const a = (i * TAU) / count + rIdx * 0.2;
      pushNode(
        Math.sin(a) * r,
        py,
        -Math.cos(a) * r,
        rIdx % 2 === 0 ? 'paperMid' : 'paperLight',
        5.0,
        0.68,
        0,
        { kind: 'wrap' }
      );
    }
  }

  // --- 6. 3D Satin Waist Band, Double-Loop Bow & Swaying Tails (~145 words) ---
  for (let i = 0; i < 26; i++) {
    const a = (i * TAU) / 26;
    const r = 37;
    for (const dy of [-2, 8]) {
      pushNode(
        Math.sin(a) * r,
        dy,
        -Math.cos(a) * r,
        dy < 0 ? 'ribbonLight' : 'ribbonDeep',
        5.4,
        0.95,
        0,
        { kind: 'ribbon' }
      );
    }
  }
  // Sculpted 3D Bow Loops on front (z = -40)
  for (const side of [-1, 1]) {
    for (let i = 0; i < 18; i++) {
      const u = i / 17;
      const theta = u * TAU;
      const lx = side * (26 + Math.cos(theta) * 24);
      const ly = 4 + Math.sin(theta) * 14 - Math.sin(theta) * 4;
      const lz = -43 - Math.sin(u * Math.PI) * 12;
      pushNode(
        lx,
        ly,
        lz,
        i % 3 === 0 ? 'ribbonLight' : 'ribbon',
        5.8,
        0.98,
        side * -0.18,
        { kind: 'ribbon' }
      );
    }
  }
  // Center Knot
  for (let i = 0; i < 6; i++) {
    pushNode(
      (rand() - 0.5) * 14,
      (rand() - 0.5) * 14 + 3,
      -46 - rand() * 5,
      'ribbonDeep',
      6.0,
      1.0,
      0,
      { kind: 'ribbon' }
    );
  }
  // Two graceful curved notched ribbon tails
  for (const side of [-1, 1]) {
    for (let i = 0; i < 16; i++) {
      const u = i / 15;
      const tx = side * (8 + u * 34 + Math.sin(u * 3) * 4);
      const ty = 14 + u * 102;
      const tz = -42 - u * 18;
      pushNode(
        tx,
        ty,
        tz,
        i % 2 === 0 ? 'ribbon' : 'ribbonLight',
        5.5,
        0.94,
        side * 0.25,
        { phase: side > 0 ? 0.5 : 1.7, swayAmp: 4.5 * u, kind: 'ribbon' }
      );
    }
  }

  return nodes;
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

    this.phrase = (options.phrase || 'I LOVE YOU').trim().toUpperCase() || 'I LOVE YOU';

    this.width = 0;
    this.height = 0;
    this.dpr = 1;
    this.isCompact = false;
    this.isRunning = false;
    this.rafId = 0;
    this.lastTimestamp = 0;
    this.elapsed = 0;

    // Adaptive quality (smooth 60fps on any device!)
    this.avgFrameMs = 16.7;
    this.qualityStride = 1; // 1 = ALL texts, 2 = slim half-stride if device struggles
    this.qualityCooldown = 0;

    // 360° Orbit Camera State
    this.yaw = 0.16;
    this.pitch = 0.18;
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
    this.entryDuration = 1.3;
    this.entrySpinRemaining = this.reducedMotion ? 0 : 1.18;

    // Sparkles ON by default!
    this.sparklesEnabled = true;
    this.ambientSparkles = [];
    this.burstSparkles = [];
    this.burstWords = [];

    // Caches per variety
    this.atlasCache = new Map();
    this.cloudCache = new Map();
    this._ensureVarietyAssets(initialVariety);

    // Pre-allocated projected draw queue
    this.drawQueue = [];

    this.interactionEl = options.interactionElement || canvas;
    this.onInteract = options.onInteract || null;
    this.onCountChange = options.onCountChange || null;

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
    this.onCountChange?.(this.getTextCount());

    if (!this.reducedMotion) {
      this.triggerSparkleBurst(44);
      this.triggerLoveBurst(22);
      this.start();
    } else {
      this.drawFrame(0);
    }
  }

  _ensureVarietyAssets(variety) {
    const atlasKey = `${variety.id}::${this.phrase}`;
    if (!this.atlasCache.has(atlasKey)) {
      this.atlasCache.set(atlasKey, buildSpriteAtlas(variety, this.phrase));
    }
    if (!this.cloudCache.has(variety.id)) {
      this.cloudCache.set(variety.id, buildBouquetTextCloud(variety));
    }
    return {
      atlas: this.atlasCache.get(atlasKey),
      cloud: this.cloudCache.get(variety.id),
    };
  }

  getTextCount() {
    const cloud = this.cloudCache.get(this.currentVariety.id);
    return cloud ? cloud.length : 0;
  }

  setPhrase(newPhrase) {
    const clean = (newPhrase || 'I LOVE YOU').trim().toUpperCase().slice(0, 18) || 'I LOVE YOU';
    if (clean === this.phrase) return;
    this.phrase = clean;
    this.atlasCache.clear();
    this._ensureVarietyAssets(this.currentVariety);
    if (!this.reducedMotion) {
      this.triggerSparkleBurst(26);
    } else {
      this.drawFrame(0);
    }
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
      target.closest('button, a, input, select, textarea, .greeting-card, .modal-panel, .reveal-card, .site-header')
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
        this.targetZoom = clamp(this.targetZoom * (dist / this.lastPinchDist), 0.65, 3.0);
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
    this.pitch = clamp(this.pitch + dy * (sens * 0.72), -0.7, 0.96);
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
    const delta = -e.deltaY * 0.0014;
    this.targetZoom = clamp(this.targetZoom + delta, 0.65, 3.0);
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
    this.isCompact = this.width < 960;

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
    const count = this.lowCoreDevice ? 26 : 42;
    this.ambientSparkles = [];
    for (let i = 0; i < count; i++) {
      this.ambientSparkles.push(this._makeAmbientSparkle(true));
    }
  }

  _makeAmbientSparkle(initial = false) {
    return {
      angle: Math.random() * TAU,
      dist: 65 + Math.random() * 210,
      y: initial ? -320 + Math.random() * 440 : 120 + Math.random() * 40,
      riseSpeed: 10 + Math.random() * 20,
      orbitSpeed: (Math.random() > 0.5 ? 1 : -1) * (0.08 + Math.random() * 0.24),
      size: 3.8 + Math.random() * 7.8,
      twinkleSpeed: 2.2 + Math.random() * 4.0,
      twinklePhase: Math.random() * TAU,
      isStar: Math.random() < 0.72,
      altColor: Math.random() < 0.4,
    };
  }

  /* ---------- Public Controls ---------- */

  replayEntryPop() {
    if (this.reducedMotion) {
      this.drawFrame(0);
      return;
    }
    this.entryPop = 0.04;
    this.entrySpinRemaining = 1.15;
    this.triggerSparkleBurst(46);
    this.triggerLoveBurst(26);
    if (!this.isRunning) this.start();
  }

  setVariety(nextVariety) {
    if (!nextVariety || nextVariety.id === this.currentVariety.id) return;
    this._ensureVarietyAssets(nextVariety);
    if (this.reducedMotion) {
      this.currentVariety = nextVariety;
      this.outgoingVariety = null;
      this.transitionProgress = 1;
      this.onCountChange?.(this.getTextCount());
      this.drawFrame(0);
      return;
    }
    this.outgoingVariety = this.currentVariety;
    this.currentVariety = nextVariety;
    this.transitionProgress = 0;
    this.entryPop = 0.78;
    this.velYaw += 1.45;
    this.onCountChange?.(this.getTextCount());
    this.triggerSparkleBurst(30);
    this.triggerLoveBurst(16);
    if (!this.isRunning) this.start();
  }

  setSparkles(enabled) {
    this.sparklesEnabled = Boolean(enabled);
    if (this.sparklesEnabled && !this.reducedMotion) {
      this.triggerSparkleBurst(34);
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
    this.pitch = 0.18;
    this.velYaw = 0;
    this.velPitch = 0;
    const diff = ((0.16 - this.yaw + Math.PI) % TAU + TAU) % TAU - Math.PI;
    this.yaw += diff * 0.5;
    this.entrySpinRemaining = this.reducedMotion ? 0 : diff * 0.5;
    if (!this.reducedMotion) this.triggerSparkleBurst(26);
    else this.drawFrame(0);
  }

  triggerSparkleBurst(count = 36) {
    if (this.reducedMotion) return;
    const maxB = this.qualityStride === 1 ? 84 : 42;
    const spawn = Math.min(count, maxB - this.burstSparkles.length);
    for (let i = 0; i < spawn; i++) {
      const az = Math.random() * TAU;
      const elev = (Math.random() - 0.35) * Math.PI * 0.85;
      const speed = 95 + Math.random() * 195;
      const r0 = 20 + Math.random() * 75;
      this.burstSparkles.push({
        x: Math.cos(az) * Math.cos(elev) * r0,
        y: PIVOT_Y - 15 + Math.sin(elev) * r0,
        z: Math.sin(az) * Math.cos(elev) * r0,
        vx: Math.cos(az) * Math.cos(elev) * speed,
        vy: Math.sin(elev) * speed - 48,
        vz: Math.sin(az) * Math.cos(elev) * speed,
        size: 5 + Math.random() * 10,
        life: 0,
        maxLife: 1.05 + Math.random() * 0.95,
        phase: Math.random() * TAU,
        isStar: Math.random() < 0.78,
        altColor: Math.random() < 0.45,
      });
    }
  }

  /** Shower of glowing "I LOVE YOU" words floating outward from the bouquet! */
  triggerLoveBurst(count = 24) {
    if (this.reducedMotion) return;
    const maxW = this.qualityStride === 1 ? 54 : 26;
    const spawn = Math.min(count, maxW - this.burstWords.length);
    for (let i = 0; i < spawn; i++) {
      const az = Math.random() * TAU;
      const elev = -0.15 - Math.random() * 1.15;
      const speed = 75 + Math.random() * 145;
      this.burstWords.push({
        x: (Math.random() - 0.5) * 140,
        y: PIVOT_Y - 50 + (Math.random() - 0.5) * 90,
        z: (Math.random() - 0.5) * 140,
        vx: Math.cos(az) * Math.cos(elev) * speed,
        vy: Math.sin(elev) * speed - 42,
        vz: Math.sin(az) * Math.cos(elev) * speed,
        size: 6.5 + Math.random() * 4.5,
        life: 0,
        maxLife: 2.0 + Math.random() * 1.4,
        rot: (Math.random() - 0.5) * 0.4,
        phase: Math.random() * TAU,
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

      // Gentle adaptive quality: keep 60fps on weak/older phones
      if (rawMs > 0 && rawMs < 200) {
        this.avgFrameMs = this.avgFrameMs * 0.92 + rawMs * 0.08;
        this.qualityCooldown = Math.max(0, this.qualityCooldown - dt);
        if (this.avgFrameMs > 30 && this.qualityStride === 1 && this.qualityCooldown === 0) {
          this.qualityStride = 2;
          this.qualityCooldown = 7;
        } else if (this.avgFrameMs < 19 && this.qualityStride === 2 && this.qualityCooldown === 0) {
          this.qualityStride = 1;
          this.qualityCooldown = 9;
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
      const availH = Math.max(240, this.height * 0.44);
      const baseScale = clamp(Math.min(this.width / 430, availH / 380), 0.56, 0.96);
      return {
        cx: this.width * 0.5,
        cy: Math.max(this.height * 0.415, 204 + baseScale * 124),
        scale: baseScale,
      };
    }
    const baseScale = clamp(
      Math.min((this.width * 0.48) / 450, (this.height * 0.78) / 480),
      0.7,
      1.26
    );
    return {
      cx: this.width * 0.665,
      cy: this.height * 0.625 + 28,
      scale: baseScale,
    };
  }

  _makeProjector(yaw, pitch, cx, cy, scale) {
    const cosY = Math.cos(yaw);
    const sinY = Math.sin(yaw);
    const cosP = Math.cos(pitch);
    const sinP = Math.sin(pitch);

    return {
      project(x, y, z) {
        const y0 = y - PIVOT_Y;
        const x1 = x * cosY - z * sinY;
        const z1 = x * sinY + z * cosY;
        const y2 = y0 * cosP - z1 * sinP;
        const z2 = y0 * sinP + z1 * cosP;
        const rz = Math.max(120, z2 + CAM_DIST);
        const k = (FOV / rz) * scale;
        return {
          x: cx + x1 * k,
          y: cy + y2 * k,
          z: z2,
          k,
        };
      },
      rotDir(x, y, z) {
        const x1 = x * cosY - z * sinY;
        const z1 = x * sinY + z * cosY;
        const y2 = y * cosP - z1 * sinP;
        return [x1, y2];
      },
    };
  }

  drawFrame(dt) {
    const ctx = this.ctx;
    this.elapsed += dt;
    const t = this.elapsed;

    // Smooth inertia & gentle auto-orbit
    if (!this.isDragging) {
      this.idleSinceDrag += dt;
      this.yaw += this.velYaw * dt;
      this.pitch = clamp(this.pitch + this.velPitch * dt, -0.7, 0.96);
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
      } else if (this.autoRotate && this.idleSinceDrag > 2.2) {
        this.yaw += 0.24 * dt;
      }
    }

    // Smooth zoom lerp
    const zoomLerp = dt > 0 ? 1 - Math.exp(-8.5 * dt) : 1;
    this.zoom += (this.targetZoom - this.zoom) * zoomLerp;

    // Joyful elastic entry pop-up!
    if (this.entryPop < 1) {
      this.entryPop = Math.min(1, this.entryPop + dt / this.entryDuration);
    }
    const popEase = this.entryPop < 1 ? easeOutBack(this.entryPop) : 1;
    const popScale = Math.max(0.06, popEase);
    const explodeAmount = this.reducedMotion ? 0 : Math.pow(1 - this.entryPop, 2.1);

    // Variety crossfade
    if (this.transitionProgress < 1) {
      this.transitionProgress = Math.min(
        1,
        this.transitionProgress + dt / this.transitionDuration
      );
      if (this.transitionProgress >= 1) this.outgoingVariety = null;
    }

    ctx.clearRect(0, 0, this.width, this.height);

    const anchor = this._getAnchor();
    const bobY = this.reducedMotion ? 0 : Math.sin(t * 1.15) * 4.5;
    const finalScale = anchor.scale * this.zoom * popScale;
    const cy = anchor.cy + bobY + (1 - Math.min(1, popScale)) * 28;
    const proj = this._makeProjector(this.yaw, this.pitch, anchor.cx, cy, finalScale);

    // Soft ambient glow behind bouquet
    const p = this.currentVariety.palette;
    const auraR = 325 * anchor.scale * Math.min(1.8, this.zoom);
    const aura = ctx.createRadialGradient(anchor.cx, cy - 28 * anchor.scale, auraR * 0.08, anchor.cx, cy - 28 * anchor.scale, auraR);
    aura.addColorStop(0, p.glowInner);
    aura.addColorStop(1, p.glowOuter);
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(anchor.cx, cy - 28 * anchor.scale, auraR, 0, TAU);
    ctx.fill();

    // Soft contact shadow underneath bouquet
    const shScale = anchor.scale * this.zoom * clamp(popScale, 0.35, 1.05);
    const shY = cy + (268 + Math.sin(this.pitch) * 18) * anchor.scale * this.zoom * 0.62;
    const shG = ctx.createRadialGradient(anchor.cx, shY, 6, anchor.cx, shY, 128 * shScale);
    shG.addColorStop(0, p.shadow);
    shG.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.save();
    ctx.translate(anchor.cx, shY);
    ctx.scale(1.18, 0.24);
    ctx.fillStyle = shG;
    ctx.beginPath();
    ctx.arc(0, 0, 128 * shScale, 0, TAU);
    ctx.fill();
    ctx.restore();

    // Whisper-soft translucent watercolor halos behind each bloom & wrap center
    // so the 3D lily bouquet reads unmistakably at any distance while staying pure text art!
    this._drawSoftDepthHalos(ctx, this.currentVariety, proj, finalScale, clamp(easeOutCubic(this.entryPop * 1.4), 0, 1));

    // Render outgoing fading bouquet cloud when switching nav links
    const easeT = easeOutCubic(this.transitionProgress);
    if (this.outgoingVariety && this.transitionProgress < 1) {
      this._renderTextCloud(ctx, this.outgoingVariety, proj, t, 1 - easeT, 0, [], []);
    }

    // Gather 3D sparkles & love-burst words
    const sparkleItems = this._updateSparkles(dt, t, proj);
    const wordBursts = this._updateBurstWords(dt, t, proj);

    this._renderTextCloud(
      ctx,
      this.currentVariety,
      proj,
      t,
      this.outgoingVariety ? easeT : clamp(easeOutCubic(this.entryPop * 1.6), 0, 1),
      explodeAmount,
      sparkleItems,
      wordBursts
    );
  }

  _drawSoftDepthHalos(ctx, variety, proj, scale, alpha) {
    if (alpha < 0.05) return;
    const p = variety.palette;
    const blooms = variety.composition.blooms;
    const isDark = isDarkColor(variety.themeColor);

    ctx.save();
    // Wrap center atmospheric body
    const wc = proj.project(0, -68, 0);
    const wr = 118 * wc.k;
    const wg = ctx.createRadialGradient(wc.x, wc.y, wr * 0.12, wc.x, wc.y, wr);
    wg.addColorStop(0, isDark ? 'rgba(60, 76, 94, 0.24)' : 'rgba(180, 166, 146, 0.14)');
    wg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = alpha;
    ctx.fillStyle = wg;
    ctx.beginPath();
    ctx.arc(wc.x, wc.y, wr, 0, TAU);
    ctx.fill();

    // Soft bloom glow behind each 3D lily flower
    for (let i = 0; i < blooms.length; i++) {
      const b = blooms[i];
      const pt = proj.project(Math.sin(b.az) * b.radius, b.y, -Math.cos(b.az) * b.radius);
      const rad = 64 * b.scale * pt.k;
      const g = ctx.createRadialGradient(pt.x, pt.y, rad * 0.08, pt.x, pt.y, rad);
      g.addColorStop(0, variety.id === 'white-serenity' ? 'rgba(255, 255, 252, 0.42)' : p.glowInner);
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.globalAlpha = alpha * (pt.z < 0 ? 0.58 : 0.28);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, rad, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  _renderTextCloud(ctx, variety, proj, t, alphaMult, explodeAmount, sparkleItems, wordBursts) {
    const { atlas, cloud } = this._ensureVarietyAssets(variety);
    const q = this.drawQueue;
    q.length = 0;

    const stride = this.qualityStride;
    const explodeRadius = explodeAmount * 210;

    for (let i = 0; i < cloud.length; i += stride) {
      const n = cloud[i];
      const sway = this.reducedMotion || n.swayAmp === 0
        ? 0
        : Math.sin(t * 1.15 + n.phase) * n.swayAmp;

      const x = n.x + sway + n.burstDir[0] * explodeRadius;
      const y = n.y + Math.cos(t * 0.85 + n.phase) * (n.swayAmp * 0.35) + n.burstDir[1] * explodeRadius;
      const z = n.z + n.burstDir[2] * explodeRadius;

      const pt = proj.project(x, y, z);

      // Gentle depth cue: foreground "I LOVE YOU" pops sharp & luminous, back dims subtly
      const depthFade = clamp(1 - (pt.z + 180) / 560, 0.36, 1.0);
      const a = n.alpha * depthFade * alphaMult;
      if (a < 0.08) continue;

      const sprite = atlas[n.spriteKey];
      if (!sprite) continue;

      let rot = n.angle;
      if (n.followTangent) {
        const d2 = proj.rotDir(n.dirX, n.dirY, n.dirZ);
        let rawRot = Math.atan2(d2[1], d2[0]);
        if (rawRot > Math.PI * 0.5) rawRot -= Math.PI;
        else if (rawRot < -Math.PI * 0.5) rawRot += Math.PI;
        // Gently follow petal/stem curve without harsh vertical spikes
        rot = clamp(rawRot * 0.42, -0.44, 0.44);
      }

      // Scale sprite crisply with perspective
      const h = Math.max(3.4, n.size * 0.92 * pt.k * (stride === 2 ? 1.24 : 1.0));
      const w = h * sprite.aspect;

      q.push({
        z: pt.z,
        x: pt.x,
        y: pt.y,
        w,
        h,
        rot,
        a,
        img: sprite.canvas,
        isCustom: false,
      });
    }

    // Add 3D sparkles & love-burst words into depth queue so they weave in front & behind!
    for (let i = 0; i < sparkleItems.length; i++) q.push(sparkleItems[i]);
    for (let i = 0; i < wordBursts.length; i++) q.push(wordBursts[i]);

    // Sort farthest first
    q.sort((a, b) => b.z - a.z);

    for (let i = 0; i < q.length; i++) {
      const it = q[i];
      if (it.isCustom) {
        it.draw(ctx);
      } else {
        ctx.globalAlpha = it.a;
        if (Math.abs(it.rot) < 0.03) {
          ctx.drawImage(it.img, it.x - it.w * 0.5, it.y - it.h * 0.5, it.w, it.h);
        } else {
          ctx.save();
          ctx.translate(it.x, it.y);
          ctx.rotate(it.rot);
          ctx.drawImage(it.img, -it.w * 0.5, -it.h * 0.5, it.w, it.h);
          ctx.restore();
        }
      }
    }
    ctx.globalAlpha = 1;
  }

  _updateSparkles(dt, t, proj) {
    const items = [];
    const p = this.currentVariety.palette;

    if (this.sparklesEnabled) {
      const maxAmb =
        this.qualityStride === 1
          ? this.ambientSparkles.length
          : Math.ceil(this.ambientSparkles.length * 0.6);

      for (let i = 0; i < maxAmb; i++) {
        const sp = this.ambientSparkles[i];
        if (!this.reducedMotion) {
          sp.angle += sp.orbitSpeed * dt;
          sp.y -= sp.riseSpeed * dt;
          if (sp.y < -330) {
            this.ambientSparkles[i] = this._makeAmbientSparkle(false);
            continue;
          }
        }
        const pulse = this.reducedMotion
          ? 0.72
          : Math.max(0, Math.sin(t * sp.twinkleSpeed + sp.twinklePhase));
        const alpha = 0.25 + Math.pow(pulse, 1.8) * 0.75;
        const wx = Math.sin(sp.angle) * sp.dist;
        const wz = -Math.cos(sp.angle) * sp.dist;
        const pt = proj.project(wx, sp.y, wz);
        const radius = sp.size * (0.55 + pulse * 0.7) * pt.k;
        const glowColor = sp.altColor ? p.sparkleAlt : p.sparkleGlow;

        items.push({
          z: pt.z,
          isCustom: true,
          draw(ctx) {
            drawSparkleSprite(ctx, pt.x, pt.y, radius, alpha, sp.isStar, p.sparkleCore, glowColor);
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
      bs.vy = bs.vy * 0.96 + 26 * dt;
      bs.vz *= 0.96;
      bs.x += bs.vx * dt;
      bs.y += bs.vy * dt;
      bs.z += bs.vz * dt;

      const u = bs.life / bs.maxLife;
      const env = u < 0.18 ? u / 0.18 : 1 - Math.pow((u - 0.18) / 0.82, 1.5);
      const twinkle = 0.65 + 0.35 * Math.sin(t * 14 + bs.phase);
      const alpha = clamp(env * twinkle, 0, 1);
      const pt = proj.project(bs.x, bs.y, bs.z);
      const radius = bs.size * (0.65 + env * 0.75) * pt.k;
      const glowColor = bs.altColor ? p.sparkleAlt : p.sparkleGlow;

      items.push({
        z: pt.z,
        isCustom: true,
        draw(ctx) {
          drawSparkleSprite(ctx, pt.x, pt.y, radius, alpha, bs.isStar, p.sparkleCore, glowColor);
        },
      });
    }

    return items;
  }

  _updateBurstWords(dt, t, proj) {
    const items = [];
    const { atlas } = this._ensureVarietyAssets(this.currentVariety);
    const sprite = atlas.sparkle;

    for (let i = this.burstWords.length - 1; i >= 0; i--) {
      const bw = this.burstWords[i];
      bw.life += dt;
      if (bw.life >= bw.maxLife) {
        this.burstWords.splice(i, 1);
        continue;
      }
      bw.vx *= 0.975;
      bw.vy = bw.vy * 0.975 + 22 * dt;
      bw.vz *= 0.975;
      bw.x += bw.vx * dt + Math.sin(t * 2.2 + bw.phase) * 18 * dt;
      bw.y += bw.vy * dt;
      bw.z += bw.vz * dt;

      const u = bw.life / bw.maxLife;
      const alpha = u < 0.15 ? u / 0.15 : 1 - Math.pow((u - 0.15) / 0.85, 1.6);
      const pt = proj.project(bw.x, bw.y, bw.z);
      const h = Math.max(5, bw.size * pt.k);
      const w = h * sprite.aspect;

      items.push({
        z: pt.z,
        x: pt.x,
        y: pt.y,
        w,
        h,
        rot: bw.rot,
        a: clamp(alpha, 0, 1),
        img: sprite.canvas,
        isCustom: false,
      });
    }
    return items;
  }
}

function drawSparkleSprite(ctx, x, y, r, alpha, isStar, coreColor, glowColor) {
  if (r < 0.8) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);

  const haloR = r * 2.15;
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
    ctx.moveTo(0, -r * 1.48);
    ctx.quadraticCurveTo(r * 0.14, -r * 0.14, r * 1.48, 0);
    ctx.quadraticCurveTo(r * 0.14, r * 0.14, 0, r * 1.48);
    ctx.quadraticCurveTo(-r * 0.14, r * 0.14, -r * 1.48, 0);
    ctx.quadraticCurveTo(-r * 0.14, -r * 0.14, 0, -r * 1.48);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.fillStyle = coreColor;
    ctx.beginPath();
    ctx.arc(0, 0, Math.max(1.2, r * 0.45), 0, TAU);
    ctx.fill();
  }

  ctx.restore();
}
