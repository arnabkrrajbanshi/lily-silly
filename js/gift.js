/**
 * Gift personalization & shareable URL hash serialization.
 * Stores optional { to, from, occasion, message, phrase } inside URL hash (#v=<id>&g=<base64url>)
 * so anyone opening the link receives the exact lily bouquet & message with zero backend.
 */

export const DEFAULT_PHRASE = 'I LOVE YOU';

function utf8ToBase64Url(str) {
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlToUtf8(encoded) {
  const pad = encoded.length % 4 === 0 ? '' : '='.repeat(4 - (encoded.length % 4));
  const b64 = encoded.replace(/-/g, '+').replace(/_/g, '/') + pad;
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

function sanitizeText(value, maxLen) {
  if (typeof value !== 'string') return '';
  return value.trim().replace(/\s+/g, ' ').slice(0, maxLen);
}

export function normalizeGift(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const to = sanitizeText(raw.to, 42);
  const from = sanitizeText(raw.from, 42);
  const occasion = sanitizeText(raw.occasion, 36);
  const message = typeof raw.message === 'string' ? raw.message.trim().slice(0, 200) : '';
  const phrase = sanitizeText(raw.phrase, 18).toUpperCase();

  if (!to && !from && !occasion && !message && (!phrase || phrase === DEFAULT_PHRASE)) {
    return null;
  }
  return {
    to,
    from,
    occasion,
    message,
    phrase: phrase || DEFAULT_PHRASE,
  };
}

export function parseHashState(hashStr, validIds, fallbackId) {
  const clean = (hashStr || '').replace(/^#/, '').trim();
  if (!clean) {
    return { varietyId: fallbackId, gift: null, isSharedGift: false };
  }

  // Plain anchor hash like #stargazer-blush
  if (!clean.includes('=')) {
    const varietyId = validIds.includes(clean) ? clean : fallbackId;
    return { varietyId, gift: null, isSharedGift: false };
  }

  const params = new URLSearchParams(clean);
  const vParam = params.get('v');
  const varietyId = validIds.includes(vParam) ? vParam : fallbackId;

  let gift = null;
  const gParam = params.get('g');
  if (gParam) {
    try {
      const parsed = JSON.parse(base64UrlToUtf8(gParam));
      gift = normalizeGift(parsed);
    } catch {
      gift = null;
    }
  }

  return {
    varietyId,
    gift,
    isSharedGift: Boolean(gift && (gift.to || gift.from || gift.message)),
  };
}

export function buildHash(varietyId, gift) {
  const cleanGift = normalizeGift(gift);
  if (!cleanGift) {
    return `#${varietyId}`;
  }
  const payload = utf8ToBase64Url(JSON.stringify(cleanGift));
  return `#v=${encodeURIComponent(varietyId)}&g=${payload}`;
}

export async function copyTextToClipboard(text) {
  if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall through to legacy textarea copy
    }
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.top = '-9999px';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}
