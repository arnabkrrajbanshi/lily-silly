/**
 * Fleur de Lily — Clean App Orchestrator
 * Syncs minimal navigation bar links, theme palettes, realistic 360° lily renderer,
 * sparkle toggle, auto-spin, personalization modal, URL sharing & gift reveal.
 */

import { VARIETIES, getVarietyById } from './varieties.js';
import { LilyBouquetRenderer } from './renderer.js';
import {
  parseHashState,
  buildHash,
  normalizeGift,
  copyTextToClipboard,
} from './gift.js';

const validIds = VARIETIES.map((v) => v.id);

const dom = {
  body: document.body,
  metaTheme: document.getElementById('meta-theme-color'),
  navTrack: document.getElementById('nav-track'),
  brandHome: document.getElementById('brand-home'),
  viewport: document.getElementById('bouquet-viewport'),
  canvas: document.getElementById('bouquet-canvas'),
  btnPersonalize: document.getElementById('btn-personalize'),
  btnSparkles: document.getElementById('btn-sparkles'),
  btnAutoRotate: document.getElementById('btn-autorotate'),
  btnResetView: document.getElementById('btn-reset-view'),
  gestureHint: document.getElementById('gesture-hint'),
  occasionTag: document.getElementById('occasion-tag'),
  title: document.getElementById('bouquet-title'),
  message: document.getElementById('card-message'),
  signature: document.getElementById('card-signature'),
  toast: document.getElementById('toast'),
  // Gift reveal overlay
  giftReveal: document.getElementById('gift-reveal'),
  revealEyebrow: document.getElementById('reveal-eyebrow'),
  revealTitle: document.getElementById('reveal-title'),
  revealSub: document.getElementById('reveal-sub'),
  btnOpenGift: document.getElementById('btn-open-gift'),
  // Personalize modal
  giftModal: document.getElementById('gift-modal'),
  btnCloseModal: document.getElementById('btn-close-modal'),
  giftForm: document.getElementById('gift-form'),
  inputVariety: document.getElementById('input-variety'),
  inputTo: document.getElementById('input-to'),
  inputFrom: document.getElementById('input-from'),
  inputOccasion: document.getElementById('input-occasion'),
  inputMessage: document.getElementById('input-message'),
  charCount: document.getElementById('char-count'),
  btnNativeShare: document.getElementById('btn-native-share'),
  btnResetGift: document.getElementById('btn-reset-gift'),
};

const initialState = parseHashState(window.location.hash, validIds, VARIETIES[0].id);

const state = {
  varietyId: initialState.varietyId,
  gift: initialState.gift,
  sparklesOn: true,
  autoRotate: true,
  toastTimer: 0,
  swapTimer: 0,
  lastFocus: null,
};

function showToast(text) {
  if (!dom.toast) return;
  dom.toast.textContent = text;
  dom.toast.classList.add('is-visible');
  window.clearTimeout(state.toastTimer);
  state.toastTimer = window.setTimeout(() => {
    dom.toast.classList.remove('is-visible');
  }, 2200);
}

function buildNavAndSelect() {
  const navFrag = document.createDocumentFragment();
  const optFrag = document.createDocumentFragment();

  VARIETIES.forEach((v) => {
    const link = document.createElement('a');
    link.href = `#${v.id}`;
    link.className = 'nav-link';
    link.id = `nav-${v.id}`;
    link.dataset.varietyId = v.id;
    link.setAttribute('role', 'tab');
    link.setAttribute('aria-selected', 'false');
    link.style.setProperty('--swatch', v.swatch);
    link.innerHTML = `<span class="nav-swatch" aria-hidden="true"></span><span>${v.shortName}</span>`;
    link.addEventListener('click', (e) => {
      e.preventDefault();
      selectVariety(v.id, { updateHash: true, scrollIntoView: true });
    });
    navFrag.appendChild(link);

    const opt = document.createElement('option');
    opt.value = v.id;
    opt.textContent = v.name;
    optFrag.appendChild(opt);
  });

  const clickHereLink = document.createElement('a');
  clickHereLink.href = './click-here.html';
  clickHereLink.className = 'nav-link nav-link-special';
  clickHereLink.id = 'nav-click-here';
  clickHereLink.setAttribute('aria-label', 'Open heart surprise page');
  clickHereLink.innerHTML = `<span class="nav-heart-icon" aria-hidden="true">♥</span><span>CLICK HERE</span>`;
  navFrag.appendChild(clickHereLink);

  dom.navTrack.appendChild(navFrag);
  dom.inputVariety.appendChild(optFrag);
}

function updateActiveNav(varietyId, scrollIntoView = false) {
  dom.navTrack.querySelectorAll('.nav-link').forEach((el) => {
    const active = el.dataset.varietyId === varietyId;
    el.classList.toggle('is-active', active);
    if (el.dataset.varietyId) {
      el.setAttribute('aria-selected', String(active));
    }
    if (active) {
      el.setAttribute('aria-current', 'page');
      if (scrollIntoView && typeof el.scrollIntoView === 'function') {
        el.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
      }
    } else {
      el.removeAttribute('aria-current');
    }
  });
}

function updateGreetingDOM(variety) {
  const g = state.gift;
  dom.occasionTag.textContent = g?.occasion || variety.occasion;
  dom.title.textContent = variety.name;
  dom.message.textContent = g?.message || variety.defaultMessage;

  const sigParts = [];
  if (g?.to) sigParts.push(`For ${g.to}`);
  if (g?.from) sigParts.push(`From ${g.from}`);
  if (sigParts.length > 0) {
    dom.signature.textContent = sigParts.join(' · ');
    dom.signature.hidden = false;
  } else {
    dom.signature.hidden = true;
    dom.signature.textContent = '';
  }

  document.title = g?.to
    ? `Lilies for ${g.to} — ${variety.name}`
    : `${variety.name} — Fleur de Lily`;
}

function syncHash(replace = true) {
  const nextHash = buildHash(state.varietyId, state.gift);
  if (window.location.hash === nextHash) return;
  if (replace && typeof history.replaceState === 'function') {
    history.replaceState(null, '', nextHash);
  } else {
    window.location.hash = nextHash;
  }
}

/* ---------- Initialize Realistic 360° Lily Renderer ---------- */
buildNavAndSelect();

const initialVariety = getVarietyById(state.varietyId);
dom.body.dataset.variety = initialVariety.id;
dom.metaTheme?.setAttribute('content', initialVariety.themeColor);
updateActiveNav(initialVariety.id, false);
updateGreetingDOM(initialVariety);

const reducedMotionQuery = window.matchMedia?.('(prefers-reduced-motion: reduce)');
const renderer = new LilyBouquetRenderer(dom.canvas, initialVariety, {
  interactionElement: dom.viewport,
  reducedMotionQuery,
  onInteract() {
    dom.gestureHint?.classList.add('is-hidden');
  },
});

if (renderer.reducedMotion) {
  state.autoRotate = false;
  dom.btnAutoRotate?.classList.remove('is-on');
  dom.btnAutoRotate?.setAttribute('aria-pressed', 'false');
}

function selectVariety(varietyId, { updateHash = true, scrollIntoView = false } = {}) {
  const next = getVarietyById(varietyId);
  if (!next || next.id === state.varietyId) {
    if (next) renderer.triggerSparkleBurst(16);
    return;
  }

  state.varietyId = next.id;
  dom.body.dataset.variety = next.id;
  dom.metaTheme?.setAttribute('content', next.themeColor);
  updateActiveNav(next.id, scrollIntoView);
  if (updateHash) syncHash(true);

  renderer.setVariety(next);

  dom.viewport.classList.add('is-swapping');
  window.clearTimeout(state.swapTimer);
  state.swapTimer = window.setTimeout(() => {
    updateGreetingDOM(next);
    dom.viewport.classList.remove('is-swapping');
  }, 140);
}

function stepVariety(delta) {
  const idx = VARIETIES.findIndex((v) => v.id === state.varietyId);
  selectVariety(VARIETIES[(idx + delta + VARIETIES.length) % VARIETIES.length].id, {
    updateHash: true,
    scrollIntoView: true,
  });
}

function toggleSparkles() {
  state.sparklesOn = renderer.setSparkles(!state.sparklesOn);
  dom.btnSparkles.classList.toggle('is-on', state.sparklesOn);
  dom.btnSparkles.setAttribute('aria-pressed', String(state.sparklesOn));
}

function toggleAutoRotate() {
  state.autoRotate = renderer.setAutoRotate(!state.autoRotate);
  dom.btnAutoRotate.classList.toggle('is-on', state.autoRotate);
  dom.btnAutoRotate.setAttribute('aria-pressed', String(state.autoRotate));
}

/* ---------- Gift Reveal Overlay ---------- */
if (initialState.isSharedGift && dom.giftReveal) {
  const g = state.gift;
  dom.revealEyebrow.textContent = g?.occasion || 'A Gift For You';
  dom.revealTitle.textContent = g?.to ? `Lilies for ${g.to}` : `You received ${initialVariety.name}`;
  dom.revealSub.textContent = g?.from ? `From ${g.from}` : 'A 360° bouquet waiting to open.';
  dom.giftReveal.hidden = false;

  dom.btnOpenGift.addEventListener('click', () => {
    dom.giftReveal.classList.add('is-closing');
    renderer.replayEntryPop();
    window.setTimeout(() => {
      dom.giftReveal.hidden = true;
      dom.giftReveal.classList.remove('is-closing');
    }, 480);
  });
}

/* ---------- Personalize Modal ---------- */
function syncFormFromState() {
  const v = getVarietyById(state.varietyId);
  dom.inputVariety.value = state.varietyId;
  dom.inputTo.value = state.gift?.to || '';
  dom.inputFrom.value = state.gift?.from || '';
  dom.inputOccasion.value = state.gift?.occasion || '';
  dom.inputOccasion.placeholder = v.occasion;
  dom.inputMessage.value = state.gift?.message || '';
  dom.inputMessage.placeholder = v.defaultMessage;
  dom.charCount.textContent = `${dom.inputMessage.value.length} / 200`;
}

function applyLiveFormPreview() {
  const chosenVariety = dom.inputVariety.value;
  state.gift = normalizeGift({
    to: dom.inputTo.value,
    from: dom.inputFrom.value,
    occasion: dom.inputOccasion.value,
    message: dom.inputMessage.value,
  });
  if (chosenVariety !== state.varietyId) {
    selectVariety(chosenVariety, { updateHash: false, scrollIntoView: true });
  } else {
    updateGreetingDOM(getVarietyById(state.varietyId));
  }
  syncHash(true);
}

function openModal() {
  state.lastFocus = document.activeElement;
  syncFormFromState();
  dom.giftModal.hidden = false;
  if (dom.btnNativeShare) {
    dom.btnNativeShare.hidden = typeof navigator.share !== 'function';
  }
  window.setTimeout(() => dom.inputTo.focus(), 30);
}

function closeModal() {
  dom.giftModal.hidden = true;
  if (state.lastFocus && typeof state.lastFocus.focus === 'function') {
    state.lastFocus.focus();
  }
}

async function copyShareLink() {
  syncHash(true);
  const ok = await copyTextToClipboard(window.location.href);
  showToast(ok ? 'Gift link copied' : 'Copy URL from address bar');
  if (ok) renderer.triggerSparkleBurst(20);
}

/* ---------- Events ---------- */
dom.brandHome.addEventListener('click', (e) => {
  e.preventDefault();
  selectVariety(VARIETIES[0].id, { updateHash: true, scrollIntoView: true });
  renderer.replayEntryPop();
});

dom.btnSparkles.addEventListener('click', toggleSparkles);
dom.btnAutoRotate.addEventListener('click', toggleAutoRotate);
dom.btnResetView.addEventListener('click', () => renderer.resetView());
dom.btnPersonalize.addEventListener('click', openModal);
dom.btnCloseModal.addEventListener('click', closeModal);
dom.giftModal.addEventListener('click', (e) => {
  if (e.target === dom.giftModal) closeModal();
});

dom.inputVariety.addEventListener('change', applyLiveFormPreview);
dom.inputTo.addEventListener('input', applyLiveFormPreview);
dom.inputFrom.addEventListener('input', applyLiveFormPreview);
dom.inputOccasion.addEventListener('input', applyLiveFormPreview);
dom.inputMessage.addEventListener('input', () => {
  dom.charCount.textContent = `${dom.inputMessage.value.length} / 200`;
  applyLiveFormPreview();
});

dom.giftForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  applyLiveFormPreview();
  await copyShareLink();
  closeModal();
});

dom.btnNativeShare?.addEventListener('click', async () => {
  applyLiveFormPreview();
  try {
    await navigator.share({
      title: `Lilies for ${state.gift?.to || 'you'}`,
      text: state.gift?.message || getVarietyById(state.varietyId).defaultMessage,
      url: window.location.href,
    });
  } catch {
    // Canceled
  }
});

dom.btnResetGift.addEventListener('click', () => {
  state.gift = null;
  syncFormFromState();
  updateGreetingDOM(getVarietyById(state.varietyId));
  syncHash(true);
  showToast('Reset to default');
});

window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !dom.giftModal.hidden) {
    closeModal();
    return;
  }
  const tag = document.activeElement?.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
  if (!dom.giftModal.hidden || (dom.giftReveal && !dom.giftReveal.hidden)) return;
  if (e.key === 'ArrowRight') stepVariety(1);
  else if (e.key === 'ArrowLeft') stepVariety(-1);
  else if (e.key === ' ') {
    e.preventDefault();
    toggleAutoRotate();
  }
});

window.addEventListener('hashchange', () => {
  const parsed = parseHashState(window.location.hash, validIds, VARIETIES[0].id);
  state.gift = parsed.gift;
  if (parsed.varietyId !== state.varietyId) {
    selectVariety(parsed.varietyId, { updateHash: false, scrollIntoView: true });
  } else {
    updateGreetingDOM(getVarietyById(state.varietyId));
  }
});
