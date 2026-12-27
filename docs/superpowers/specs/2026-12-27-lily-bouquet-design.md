# Lily Bouquet Greeting & Gift Website — Design

**Date:** 2026-12-27
**Repository:** `arnabkrrajbanshi/lily-silly`
**Status:** Proceeding on user "CONTINUE" with recommended Option 1

## Intent & Why

A greeting and gift website showcasing a curated variety of animated lily bouquets that visitors can switch between seamlessly via navigation bar section links. Designed to render smoothly at 60 fps on any device (budget phones, tablets, desktops, and older laptops) and to be easy to personalize and share as a digital gift without requiring a backend.

## Goals

- Smooth, responsive rendering across mobile, tablet, and desktop viewports (DPR-capped canvas, adaptive particle count, `requestAnimationFrame` delta clamping, pause when tab is hidden, `prefers-reduced-motion` support).
- Multiple distinct lily bouquet varieties accessible from a clean navigation bar (both desktop horizontal bar and responsive mobile scrollable pill bar) with smooth transitions.
- Rich botanical visuals: layered curved lily petals with veined translucency, midribs, delicate spots/blush, arching stamens with pollen anthers, curled buds, sculpted eucalyptus/lily foliage, folded kraft/linen/silk wrapping paper, and satin ribbon bow.
- Greeting & gift experience: customizable recipient name, personal message, sender name, occasion label, and optional gift link sharing encoded in the URL hash so any recipient opens the exact bouquet and message immediately.
- Zero-build static files ready to open directly or deploy to GitHub Pages.

## Non-Goals

- No backend server, user accounts, database, or payment checkout.
- No heavy WebGL/3D engine dependencies (keeps initial load instant and reliable on low-power GPUs).
- No autoplay audio (optional soft Web Audio chime only when the user explicitly clicks the gentle chime/unfold action, or skipped if not needed). Let's include a subtle optional toggleable petal-burst / gift-open moment.

## Anti-Goals

- Choppy frame drops on mobile Safari/Chrome caused by heavy SVG filters or unbounded DPR rendering.
- Cluttered dashboard UI, harsh neon/purple-on-dark tropes, or distracting chrome competing with the bouquet.
- Broken layout when switching varieties or resizing between portrait mobile and wide desktop.

## Approaches Considered

1. **Layered Botanical HTML5 Canvas + Crisp SVG/HTML UI (Vanilla HTML/CSS/JS) — Chosen**
   - Procedural 2D canvas drawing with cached static wrap/backdrop layers or clean batched vector curves, DPR capped at `2` (or `1.5` on smaller/lower-core devices), ambient pollen & drifting petal particles scaled dynamically by viewport and frame timing, smooth state interpolation when switching bouquets, and crisp accessible HTML/CSS typography and nav bar.
   - Trade-off: Gentle 2.5D pointer/touch tilt parallax instead of full 360° 3D orbit.
2. **Interactive 3D WebGL (Three.js)**
   - Rejected for this goal because bundle size, shader compile stalls, GPU memory, and battery cost risk jank on older phones.
3. **Pure Inline SVG + CSS Animations**
   - Rejected because organic painterly petal shading, translucent overlaps, and drifting light/pollen particles repaint slowly on mobile browsers.

## Architecture & Bouquet Varieties

### Five Curated Varieties (Navigation Bar Section Links)

1. **White Serenity** (`#white-serenity`) — Classic white Casablanca lilies, warm champagne silk wrap, sage-ivory ribbon, soft sunlit porcelain backdrop. Occasion default: *With Warmth*.
2. **Stargazer Blush** (`#stargazer-blush`) — Crimson-pink speckled Oriental Stargazer lilies, blush tissue wrap, dusty rose satin bow, warm petal-rose mist backdrop. Occasion default: *For Someone Special*.
3. **Golden Dawn** (`#golden-dawn`) — Sunlit apricot & amber Asiatic lilies, raw honey kraft wrap, olive-linen ribbon, soft cream-gold morning light. Occasion default: *Brightest Wishes*.
4. **Royal Cream** (`#royal-cream`) — Ivory-gold Trumpet/Regale lilies with warm chartreuse throats, deep forest botanical paper, champagne gold ribbon, airy conservatory mist. Occasion default: *Celebrating You*.
5. **Twilight Lily** (`#twilight-lily`) — Pale moonlit silver-white lilies with cool lavender-mist shadows, slate-velvet matte wrap, antique pearl ribbon, quiet evening candlelight atmosphere. Occasion default: *Always Thinking of You*.

### File Structure

- `index.html` — Semantic page shell, SEO metadata, Google Fonts (`Cormorant Garamond` + `Plus Jakarta Sans`), top navigation bar with section links, full-viewport bouquet stage (`<canvas>`), greeting card display, personalize/gift drawer modal, toast feedback, and gentle controls.
- `css/styles.css` — Vanilla CSS design system with per-variety HSL custom properties (`--bg-a`, `--bg-b`, `--ink`, `--accent`, `--surface`), smooth responsive layout (`clamp()`, `100dvh`), frosted glass navigation bar, fluid mobile scroll-snap pill nav, drawer/modal animations, and `prefers-reduced-motion` overrides.
- `js/varieties.js` — Data definitions for the 5 lily bouquet varieties (color palettes, petal geometry traits, speckle configs, stem count & bloom arrangements, wrap/ribbon tones, ambient glow, default quote & occasion).
- `js/renderer.js` — High-performance procedural botanical renderer (`LilyBouquetRenderer`) using offscreen sprite/texture caching where helpful, smooth bouquet morph/crossfade transitions, organic cubic Bézier petal rendering with veins/midribs/stamens/anthers/buds/leaves, wrapping paper back & front folds, knotted ribbon tails, subtle sway physics, pointer/touch parallax, drifting pollen/petals, and adaptive DPR/particle scaling.
- `js/gift.js` — Gift personalization state, safe URL hash serialization/deserialization (`#v=...&g=...` using base64url UTF-8 JSON), share/copy-link handling with clipboard fallback, and gift card reveal/unwrap animation state.
- `js/app.js` — App orchestration: hash routing synced with navbar section links, keyboard left/right switching, personalize modal, optional gentle petal shower trigger, canvas lifecycle & resize observer, and visibility pause.
- `assets/favicon.svg` — Clean minimalist lily mark favicon.
- `README.md` — Clear usage, local preview, customization, and GitHub Pages deployment instructions.
- `.nojekyll` — Ensures clean static hosting on GitHub Pages.

## Calls Made

- **Zero-build Vanilla ES modules** (`index.html`, CSS, JS) so the site works out of the box with no bundler step, loads instantaneously, and deploys straight to GitHub Pages.
- **No autoplay sound**, with an explicit gentle **Send Petals** micro-interaction (releases drifting petals across the bouquet) and optional **Open Gift** reveal when a shared personalized gift link is opened.
- **Single-page hash routing** (`#white-serenity`, `#stargazer-blush`, etc.) so bar links are real anchor links, support browser back/forward, and preserve personalized gift payloads cleanly.
- **Adaptive performance scaler**: monitors rolling frame times; if a device struggles under ~40 fps, smoothly trims ambient particle count and soft glow passes without changing visual composition.
