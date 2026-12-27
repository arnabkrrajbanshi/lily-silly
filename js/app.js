/**
 * Fleur de Lily — App Orchestrator
 * Syncs bouquet variety navigation bar links, theme tokens, 360° typographic renderer,
 * sparkle toggle, gift personalization modal, URL hash sharing, and gift reveal overlay.
 */

import { VARIETIES, getVarietyById } from './varieties.js';
import { LilyBouquetRenderer } from './renderer.js';
import {
  DEFAULT_PHRASE,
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
  btnPrev: document.getElementById('btn-prev-variety'),
  btnNext: document.getElementById('btn-next-variety'),
  btnSparkles: document.getElementById('btn-sparkles'),
  btnPersonalize: document.getElementById('btn-personalize'),
  btnCopyQuick: document.getElementById('btn-copy-quick'),
  btnEditQuick: document.getElementById('btn-edit-quick'),
  btnPopQuick: document.getElementById('btn-pop-quick'),
  btnAutoRotate: document.getElementById('btn-autorotate'),
  btnLoveBurst: document.getElementById('btn-love-burst'),
  btnResetView: document.getElementById('btn-reset-view'),
  phraseCount: document.getElementById('phrase-count'),
  occasionTag: document.getElementById('occasion-tag'),
  title: document.getElementById('bouquet-title'),
  latin: document.getElementById('bouquet-latin'),
  recipient: document.getElementById('card-recipient'),
  message: document.getElementById('card-message'),
  sender: document.getElementById('card-sender'),
  wrapNote: document.getElementById('card-wrap-note'),
  traitStems: document.getElementById('trait-stems'),
  traitMeaning: document.getElementById('trait-meaning'),
  traitScent: document.getElementById('trait-scent'),
  indexCurrent: document.getElementById('index-current'),
  indexTotal: document.getElementById('index-total'),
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
  inputPhrase: document.getElementById('input-phrase'),
  inputTo: document.getElementById('input-to'),
  inputFrom: document.getElementById('input-from'),
  inputOccasion: document.getElementById('input-occasion'),
  inputMessage: document.getElementById('input-message'),
  charCount: document.getElementById('char-count'),
  occasionChips: document.getElementById('occasion-chips'),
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

function getCurrentPhrase() {
  return (state.gift?.phrase || DEFAULT_PHRASE).trim().toUpperCase() || DEFAULT_PHRASE;
}

function formatPhraseCount(count) {
  const phrase = getCurrentPhrase();
  const formatted = Number(count || 0).toLocaleString();
  return `${formatted} "${phrase}"`;
}

function showToast(text) {
  if (!dom.toast) return;
  dom.toast.textContent = text;
  dom.toast.classList.add('is-visible');
  window.clearTimeout(state.toastTimer);
  state.toastTimer = window.setTimeout(() => {
    dom.toast.classList.remove('is-visible');
  }, 2400);
}

/* ---------- Build Navigation Bar Links & Variety Select ---------- */
function buildNavAndSelect() {
  const navFrag = document.createDocumentFragment();
  const optFrag = document.createDocumentFragment();

  VARIETIES.forEach((v, idx) => {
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
    opt.textContent = `${String(idx + 1).padStart(2, '0')} · ${v.name}`;
    optFrag.appendChild(opt);
  });

  const clickHereLink = document.createElement('a');
  clickHereLink.href = './click-here.html';
  clickHereLink.className = 'nav-link nav-link-special';
  clickHereLink.id = 'nav-click-here';
  clickHereLink.setAttribute('aria-label', 'Click here for a special heart surprise page');
  clickHereLink.innerHTML = `<span class="nav-heart-icon" aria-hidden="true">♥</span><span>CLICK HERE</span>`;
  navFrag.appendChild(clickHereLink);

  dom.navTrack.appendChild(navFrag);
  dom.inputVariety.appendChild(optFrag);
  dom.indexTotal.textContent = String(VARIETIES.length).padStart(2, '0');
}

function updateActiveNav(varietyId, scrollIntoView = false) {
  const links = dom.navTrack.querySelectorAll('.nav-link');
  links.forEach((el) => {
    const active = el.dataset.varietyId === varietyId;
    el.classList.toggle('is-active', active);
    el.setAttribute('aria-selected', String(active));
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
  const gift = state.gift;
  const occasion = gift?.occasion || variety.occasion;
  const msg = gift?.message || variety.defaultMessage;
  const sender = gift?.from ? `With love, ${gift.from}` : variety.senderLabel;

  dom.occasionTag.textContent = occasion;
  dom.title.textContent = variety.name;
  dom.latin.textContent = variety.latin;
  dom.message.textContent = msg;
  dom.sender.textContent = sender;
  dom.wrapNote.textContent = variety.wrapNote;

  if (gift?.to) {
    dom.recipient.textContent = `For ${gift.to}`;
    dom.recipient.hidden = false;
  } else {
    dom.recipient.hidden = true;
    dom.recipient.textContent = '';
  }

  dom.traitStems.textContent = variety.traits[0] || '';
  dom.traitMeaning.textContent = variety.traits[1] || '';
  dom.traitScent.textContent = variety.traits[2] || '';

  const idx = VARIETIES.findIndex((v) => v.id === variety.id);
  dom.indexCurrent.textContent = String(idx + 1).padStart(2, '0');

  if (dom.phraseCount && renderer) {
    dom.phraseCount.textContent = formatPhraseCount(renderer.getTextCount());
  }

  document.title = gift?.to
    ? `Lilies for ${gift.to} — ${variety.name} | Fleur de Lily`
    : `${variety.name} — Fleur de Lily 360° Gift Bouquet`;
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

/* ---------- Initialize 360° "I LOVE YOU" Renderer ---------- */
buildNavAndSelect();

const initialVariety = getVarietyById(state.varietyId);
dom.body.dataset.variety = initialVariety.id;
dom.metaTheme?.setAttribute('content', initialVariety.themeColor);
updateActiveNav(initialVariety.id, false);

const reducedMotionQuery = window.matchMedia?.('(prefers-reduced-motion: reduce)');
const renderer = new LilyBouquetRenderer(dom.canvas, initialVariety, {
  interactionElement: dom.viewport,
  phrase: getCurrentPhrase(),
  reducedMotionQuery,
  onCountChange(count) {
    if (dom.phraseCount) {
      dom.phraseCount.textContent = formatPhraseCount(count);
    }
  },
});

if (renderer.reducedMotion) {
  state.autoRotate = false;
  dom.btnAutoRotate?.classList.remove('is-on');
  dom.btnAutoRotate?.setAttribute('aria-pressed', 'false');
}

updateGreetingDOM(initialVariety);

// Refresh crisp sprite text stamps once web fonts finish loading
if (document.fonts && typeof document.fonts.ready?.then === 'function') {
  document.fonts.ready.then(() => {
    renderer.atlasCache.clear();
    renderer._ensureVarietyAssets(getVarietyById(state.varietyId));
    if (renderer.reducedMotion) renderer.drawFrame(0);
  });
}

/* ---------- Variety Switching ---------- */
function selectVariety(varietyId, { updateHash = true, scrollIntoView = false } = {}) {
  const next = getVarietyById(varietyId);
  if (!next || next.id === state.varietyId) {
    if (next) renderer.triggerSparkleBurst(18);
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
  }, 160);
}

function stepVariety(delta) {
  const idx = VARIETIES.findIndex((v) => v.id === state.varietyId);
  const nextIdx = (idx + delta + VARIETIES.length) % VARIETIES.length;
  selectVariety(VARIETIES[nextIdx].id, { updateHash: true, scrollIntoView: true });
}

/* ---------- Sparkle & 360° Controls ---------- */
function toggleSparkles() {
  state.sparklesOn = renderer.setSparkles(!state.sparklesOn);
  dom.btnSparkles.classList.toggle('is-on', state.sparklesOn);
  dom.btnSparkles.setAttribute('aria-pressed', String(state.sparklesOn));
  const label = dom.btnSparkles.querySelector('.btn-label');
  if (label) label.textContent = state.sparklesOn ? 'Sparkle On' : 'Sparkle Off';
  dom.btnSparkles.title = state.sparklesOn ? 'Sparkles ON' : 'Sparkles OFF';
  showToast(state.sparklesOn ? 'Sparkles on' : 'Sparkles paused');
}

function toggleAutoRotate() {
  state.autoRotate = renderer.setAutoRotate(!state.autoRotate);
  dom.btnAutoRotate.classList.toggle('is-on', state.autoRotate);
  dom.btnAutoRotate.setAttribute('aria-pressed', String(state.autoRotate));
  showToast(state.autoRotate ? 'Auto-spin on' : 'Auto-spin paused');
}

/* ---------- Gift Reveal Entry Overlay (Shared Gift Links) ---------- */
if (initialState.isSharedGift && dom.giftReveal) {
  const g = state.gift;
  dom.revealEyebrow.textContent = g?.occasion || 'A Sparkling Gift For You';
  dom.revealTitle.textContent = g?.to
    ? `Lilies for ${g.to}`
    : `You received ${initialVariety.name}`;
  dom.revealSub.textContent = g?.from
    ? `${g.from} sent a 360° bouquet woven from thousands of "${getCurrentPhrase()}" notes.`
    : `A 360° bouquet woven from thousands of "${getCurrentPhrase()}" notes.`;
  dom.giftReveal.hidden = false;

  dom.btnOpenGift.addEventListener('click', () => {
    dom.giftReveal.classList.add('is-closing');
    renderer.replayEntryPop();
    window.setTimeout(() => {
      dom.giftReveal.hidden = true;
      dom.giftReveal.classList.remove('is-closing');
    }, 520);
  });
}

/* ---------- Personalize & Share Modal ---------- */
function syncFormFromState() {
  const variety = getVarietyById(state.varietyId);
  dom.inputVariety.value = state.varietyId;
  dom.inputPhrase.value = getCurrentPhrase();
  dom.inputTo.value = state.gift?.to || '';
  dom.inputFrom.value = state.gift?.from || '';
  dom.inputOccasion.value = state.gift?.occasion || '';
  dom.inputOccasion.placeholder = variety.occasion;
  dom.inputMessage.value = state.gift?.message || '';
  dom.inputMessage.placeholder = variety.defaultMessage;
  dom.charCount.textContent = `${dom.inputMessage.value.length} / 200`;
  updateChipSelection();
}

function updateChipSelection() {
  const val = dom.inputOccasion.value.trim().toLowerCase();
  dom.occasionChips.querySelectorAll('.preset-chip').forEach((chip) => {
    chip.classList.toggle('is-selected', chip.dataset.occasion.toLowerCase() === val);
  });
}

function readGiftFromForm() {
  return normalizeGift({
    to: dom.inputTo.value,
    from: dom.inputFrom.value,
    occasion: dom.inputOccasion.value,
    message: dom.inputMessage.value,
    phrase: dom.inputPhrase.value || DEFAULT_PHRASE,
  });
}

function applyLiveFormPreview() {
  const chosenVariety = dom.inputVariety.value;
  state.gift = readGiftFromForm();
  renderer.setPhrase(getCurrentPhrase());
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
  window.setTimeout(() => dom.inputPhrase.focus(), 40);
}

function closeModal() {
  dom.giftModal.hidden = true;
  if (state.lastFocus && typeof state.lastFocus.focus === 'function') {
    state.lastFocus.focus();
  }
}

async function copyShareLink() {
  syncHash(true);
  const url = window.location.href;
  const ok = await copyTextToClipboard(url);
  if (ok) {
    showToast('Gift link copied — ready to send');
    renderer.triggerSparkleBurst(28);
  } else {
    showToast('Copy link from your address bar');
  }
}

/* ---------- Event Wiring ---------- */
dom.brandHome.addEventListener('click', (e) => {
  e.preventDefault();
  selectVariety(VARIETIES[0].id, { updateHash: true, scrollIntoView: true });
  renderer.replayEntryPop();
});

dom.btnPrev.addEventListener('click', () => stepVariety(-1));
dom.btnNext.addEventListener('click', () => stepVariety(1));
dom.btnSparkles.addEventListener('click', toggleSparkles);
dom.btnAutoRotate.addEventListener('click', toggleAutoRotate);
dom.btnLoveBurst.addEventListener('click', () => {
  renderer.triggerSparkleBurst(38);
  renderer.triggerLoveBurst(26);
});
dom.btnResetView.addEventListener('click', () => {
  renderer.resetView();
  showToast('View centered');
});

dom.btnPersonalize.addEventListener('click', openModal);
dom.btnEditQuick.addEventListener('click', openModal);
dom.btnCopyQuick.addEventListener('click', copyShareLink);
dom.btnPopQuick.addEventListener('click', () => renderer.replayEntryPop());
dom.btnCloseModal.addEventListener('click', closeModal);

dom.giftModal.addEventListener('click', (e) => {
  if (e.target === dom.giftModal) closeModal();
});

dom.inputVariety.addEventListener('change', applyLiveFormPreview);
dom.inputPhrase.addEventListener('input', applyLiveFormPreview);
dom.inputTo.addEventListener('input', applyLiveFormPreview);
dom.inputFrom.addEventListener('input', applyLiveFormPreview);
dom.inputOccasion.addEventListener('input', () => {
  updateChipSelection();
  applyLiveFormPreview();
});
dom.inputMessage.addEventListener('input', () => {
  dom.charCount.textContent = `${dom.inputMessage.value.length} / 200`;
  applyLiveFormPreview();
});

dom.occasionChips.addEventListener('click', (e) => {
  const chip = e.target.closest('.preset-chip');
  if (!chip) return;
  dom.inputOccasion.value = chip.dataset.occasion;
  updateChipSelection();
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
    // User canceled native share sheet
  }
});

dom.btnResetGift.addEventListener('click', () => {
  state.gift = null;
  renderer.setPhrase(DEFAULT_PHRASE);
  syncFormFromState();
  updateGreetingDOM(getVarietyById(state.varietyId));
  syncHash(true);
  renderer.replayEntryPop();
  showToast('Reset to default "I LOVE YOU" bouquet');
});

// Keyboard navigation
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !dom.giftModal.hidden) {
    closeModal();
    return;
  }
  const tag = document.activeElement?.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
  if (!dom.giftModal.hidden || (dom.giftReveal && !dom.giftReveal.hidden)) return;

  if (e.key === 'ArrowRight') {
    stepVariety(1);
  } else if (e.key === 'ArrowLeft') {
    stepVariety(-1);
  } else if (e.key === ' ') {
    e.preventDefault();
    toggleAutoRotate();
  }
});

// Browser back/forward hash sync
window.addEventListener('hashchange', () => {
  const parsed = parseHashState(window.location.hash, validIds, VARIETIES[0].id);
  state.gift = parsed.gift;
  renderer.setPhrase(getCurrentPhrase());
  if (parsed.varietyId !== state.varietyId) {
    selectVariety(parsed.varietyId, { updateHash: false, scrollIntoView: true });
  } else {
    updateGreetingDOM(getVarietyById(state.varietyId));
  }
});
