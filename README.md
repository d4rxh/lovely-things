# lovely-things — I LOVE YOU

3D Chrome ASCII Code Art · **"I love you" in 114 Languages**

![I LOVE YOU](images/preview.gif)

## Overview

A rotating 3D metallic-chrome heart composed entirely of **"I love you"** written row-by-row across **114 world languages** and scripts.

| Typing Reveal | Turning Profile | Front View |
|---|---|---|
| ![](images/01_typing.png) | ![](images/02_turning.png) | ![](images/03_front.png) |

## Features & Architecture

1. **114 Pre-Rendered Scripts**: Each phrase is drawn from pre-shaped transparent glyphs (`sprites/00.png`–`113.png`) so cursive, RTL, and complex scripts (Arabic, Hindi, Thai, Japanese, Korean, etc.) render accurately.
2. **Parametric Heart Volume**: A 48-point contour is mirrored into a smooth heart silhouette with Euclidean distance transform depth, flat side walls, raised rim lip, and bulging faces.
3. **Justified Multilingual Rows**: Phrases fill each horizontal row edge-to-edge on front, back, and side surfaces with progressive 3-second typing reveal (including right-to-left reveal for RTL languages).
4. **Chrome Specular Lighting & Bloom**: Smooth vertical-axis 3D rotation with chrome sky/horizon/floor reflections, rim highlights, trail persistence, and dual-pass bloom glow.

---

## Netlify / Web Deployment

This repository includes a static HTML5 Canvas web version (`index.html`, `styles.css`, `app.js`, `netlify.toml`) ready to deploy directly on **Netlify** with zero build steps:

- **Build command**: *(leave empty)*
- **Publish directory**: `.`
- **Interactive Controls**:
  - **Drag**: Scrub / rotate the 3D heart horizontally with touch or mouse
  - **`Space`**: Pause / Resume animation
  - **`R`**: Restart the 3-second typing reveal
  - **`S`**: Save current frame as a PNG image
  - **`114 Languages`**: Browse and search all 114 phrases

---

## Running Locally in Python

```bash
pip install -r requirements.txt
python i_love_you.py
```

Keys: `Space` pause, `R` restart, `S` screenshot, `Esc` quit.
