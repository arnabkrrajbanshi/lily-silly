# Fleur de Lily — 360° "I LOVE YOU" Lily Bouquet Gift Site

A smooth, zero-dependency greeting and gift website featuring **interactive 360° lily bouquets sculpted entirely from thousands of `"I LOVE YOU"` words**, complete with an elastic **entry pop-up animation**, **sparkling stars ON by default**, and **five distinct lily varieties** switched through the top navigation bar.

## Features

- **360° Movable Lily Bouquet** — Drag/touch to spin freely all the way around (front, sides, back, and crown), tilt up/down, pinch or scroll to zoom up to **3.0×** so you can read every single `"I LOVE YOU"` woven into the petals, leaves, stems, wrap, and satin bow. Double-tap/click or press **Reset** to recenter.
- **Thousands of `"I LOVE YOU"` Text Particles** — Sculpted across 10–12 spherical 3D lily blooms, 6 curved petals per flower, arching golden stamens/anthers, buds, eucalyptus & lance leaves, pleated 3D florist wrap, tissue collar, and double-loop satin bow.
- **Smooth on Any Device** — Pre-rasterizes phrase stamps onto offscreen canvas sprites (`ctx.drawImage`) instead of calling slow per-frame `fillText`, caps DPR intelligently, pauses on hidden tabs, respects `prefers-reduced-motion`, and adapts automatically on slower devices to maintain silky frame rates.
- **Entry Pop-Up with Sparkles ON** — Opens with a springy pop-up bloom entrance, welcoming spin-in, and twinkling 3D 4-point star sparkles (depth-sorted behind and in front of the bouquet). Toggle sparkles anytime or trigger a fresh **Burst** of floating `"I LOVE YOU"` words.
- **5 Bouquet Varieties via Navigation Bar Links**:
  1. **White Serenity** — Pure Casablanca lilies, champagne silk wrap
  2. **Stargazer Blush** — Crimson-pink speckled Stargazer lilies, blush linen wrap
  3. **Golden Dawn** — Sunlit apricot Asiatic lilies, honey kraft wrap
  4. **Royal Cream** — Ivory-gold Trumpet lilies, forest botanical wrap
  5. **Twilight Lily** — Moonlit alabaster lilies, slate velvet wrap
- **Special `"CLICK HERE"` Surprise Page (`click-here.html`)** — Accessible right from the top navigation bar; opens a romantic animated scene where a glossy red heart is hit from different sides by golden heart-shaped bows until it breaks open revealing **`I LOVE YOU BABE`** with sparkling stars and floating hearts.
- **Personalize & Share (No Backend Needed)** — Customize the **bouquet text phrase** (default `"I LOVE YOU"`), recipient name, sender name, occasion header, and greeting note. Copy a shareable link encoded right in the URL hash; recipients get a sealed **Open your bouquet** gift reveal!

## File Structure

```
lily-silly/
├── index.html          # Main 360° lily bouquet page, nav bar & gift modal
├── click-here.html     # Special heart & heart-shaped bow surprise page
├── css/
│   ├── styles.css      # Vanilla CSS design system, 5 variety themes & responsive rules
│   └── click-here.css  # Romantic responsive styling for the CLICK HERE reveal page
├── js/
│   ├── varieties.js    # 5 360° spherical lily bouquet definitions & palettes
│   ├── renderer.js     # Offscreen sprite-cached 3D "I LOVE YOU" canvas engine
│   ├── gift.js         # URL hash gift/phrase serialization & clipboard helpers
│   ├── app.js          # Routing, sparkles, auto-spin, gift modal & keyboard support
│   └── click-here.js   # Choreographed heart, bows, arrows, break & reveal animation
├── assets/favicon.svg  # Minimal lily mark icon
├── .nojekyll           # Direct static serving on GitHub Pages
└── README.md
```

## Run Locally

Because it uses standard ES modules, serve the folder over HTTP (no build step required):

```bash
python3 -m http.server 8000
```

Then open `http://localhost:8000`.

## Deploy to GitHub Pages

1. Push to `main` on GitHub.
2. Open **Settings → Pages**.
3. Choose **Deploy from a branch**, select `main` and `/ (root)`, and save.
