# Lily Bouquet Website Implementation Plan

1. **Create static repository foundation**
   - Add `.nojekyll`, `assets/favicon.svg`, and `README.md`.
2. **Build semantic shell (`index.html`)**
   - Header navigation bar with brand mark, 5 bouquet section links, and Personalize / Gift action button.
   - Accessible main stage with DPR-aware `<canvas>`, subtle occasion/title/message card overlay, quick bouquet switcher arrows, petal burst trigger, and footer hint.
   - Gift unwrap overlay (shown when opening a shared personalized gift URL) and slide-over Personalize & Share modal/drawer with live preview, copy link, and native share support.
3. **Craft responsive Vanilla CSS design system (`css/styles.css`)**
   - Harmonious per-variety CSS theme variables driven by `data-variety` on `<body>`.
   - `Cormorant Garamond` serif display typography paired with `Plus Jakarta Sans` UI copy.
   - Mobile-first `100dvh` layout, horizontal snap-scrollable nav bar pills on narrow screens, frosted translucency, tasteful depth/shadows, crisp focus-visible states, and `prefers-reduced-motion` support.
4. **Author bouquet varieties catalog (`js/varieties.js`)**
   - 5 richly differentiated lily bouquets with distinct petal shapes, colors, veining, speckles, leaf tones, paper wraps, satin ribbons, flower compositions (angles, scales, depth layers, bloom vs. bud ratio), lighting, and greeting copy.
5. **Implement smooth procedural canvas renderer (`js/renderer.js`)**
   - High-craft botanical lily drawing: layered back wrap, eucalyptus sprigs & curved lily leaves, arching stems, multi-petal reflexed lilies (6 petals in inner/outer whorls, realistic curvature, throat gradient, veining, spots, 6 stamens with curved filaments & golden/rust anthers, stigma), unopened buds, folded front wrap tissue & matte paper cone, pleated satin bow & trailing ribbons.
   - Performance optimizations: DPR capping (`<= 2`, adaptive downgrade on low-power devices), static offscreen backdrop grain/light caching, batched particle updates, `dt` clamping, `IntersectionObserver` / `visibilitychange` pausing, reduced-motion static graceful rendering, and adaptive frame-time throttling.
   - Smooth transitions when switching bouquet varieties (fade + gentle upward bloom settle) plus pointer/touch tilt parallax and interactive petal shower bursts.
6. **Implement gift personalization & URL sharing (`js/gift.js`)**
   - Safe UTF-8 base64url encoding/decoding of `{ to, from, occasion, message }` in URL hash parameters alongside the active bouquet slug.
   - Clipboard copy + Web Share API fallback.
7. **Wire interactions & routing (`js/app.js`)**
   - Sync bar section links with active variety, theme variables, ARIA `aria-current="page"`, animated underline/pill indicator, keyboard arrows, swipe left/right on stage (optional non-conflicting gesture), live gift editor updates, unwrap reveal for shared gifts, and petal burst.
8. **Verify quality**
   - Serve locally with Python/Node HTTP server, run automated checks (JS syntax check, static file check), and visually inspect the live app via browser subagent on desktop and mobile sizes, testing variety switching, personalization, gift link unwrap, and smooth animation.
   - Commit cleanly on `main`.
