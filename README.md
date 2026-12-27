# Fleur de Lily — 360° Lily Bouquet Gift Site

A clean, uncluttered greeting and gift website featuring a **realistic 360° movable bouquet of lily flowers**, five distinct varieties switched from the top navigation bar, gentle twinkling sparkles, shareable gift links, and a dedicated **`CLICK HERE`** heart-and-bow reveal page.

## Features

- **Lifelike 3D Lily Bouquet (`js/renderer.js`)** — Multi-slice curved 3D lily petals (3 outer sepals + 3 fuller inner petals per bloom) with true surface-normal lighting, luminous throat gradients, raised midrib ridges, delicate veins, throat papillae speckles, 6 arching stamens with two-tone pollen anthers, three-lobed stigma, opening buds, glossy curved leaves, eucalyptus sprigs, pleated 360° florist wrapping paper, ruffled tissue collar, cut green stem bundle, satin waist band, and swaying double-loop bow.
- **360° Movable & Zoomable** — Drag/touch to spin freely around the full dome of lilies (front, sides, back, and crown), tilt vertically, scroll or pinch to zoom, double-tap/click or press **Reset** to recenter, and toggle gentle **Spin** or **Sparkle**.
- **Clean, Calm Design** — Minimal floating top bar, open full-viewport stage with unboxed editorial typography, subtle bottom control pill, and zero unnecessary clutter.
- **Smooth on Any Device** — Zero external JS/3D engine dependencies, intelligent DPR capping, visibility pause, `prefers-reduced-motion` support, and adaptive detail scaling for steady frame rates on phones, tablets, and desktops.
- **5 Bouquet Varieties via Navigation Bar Links**:
  1. **White Serenity** — Pure Casablanca lilies, champagne silk wrap
  2. **Stargazer Blush** — Crimson-pink speckled Stargazer lilies, blush linen wrap
  3. **Golden Dawn** — Sunlit apricot Asiatic lilies, honey kraft wrap
  4. **Royal Cream** — Ivory-gold Trumpet lilies, forest botanical wrap
  5. **Twilight Lily** — Moonlit alabaster lilies, slate velvet wrap
- **Gift Personalization & Sharing** — Click **Gift** to add a recipient, sender, occasion, and note encoded inside the URL hash (no backend needed). Recipients open a sealed **Open bouquet** reveal.
- **`♥ CLICK HERE` Surprise Page (`click-here.html`)** — Glossy ruby heart struck from different sides by golden heart-shaped Cupid bows until it breaks open into two ruby halves framing **`I LOVE YOU BABE`** (press `Space` / `R` or tap **Replay** to watch again).

## Run Locally

```bash
python3 -m http.server 8000
```

Then open `http://localhost:8000`.

## Deploy to GitHub Pages

Push `main` to GitHub and enable **Settings → Pages → Deploy from a branch (`main` / root)**.
