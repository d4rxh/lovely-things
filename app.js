/**
 * I LOVE YOU — 3D Chrome ASCII Heart in 114 Languages (Web Port)
 * Faithfully ported from JIN2 (@jin_22ee, 2026) i_love_you.py for browser & Netlify.
 */

(function () {
  'use strict';

  // Canvas & Art Constants (scaled 2/3 from 1080x960 for crisp 30fps browser playback)
  const W = 720;
  const H = 640;
  const SCALE = W / 1080;
  const CX = W / 2;
  const CY = H / 2;
  const WIDTH = 840 * SCALE;
  const TEXT_PX = 19 * SCALE;
  const PITCH = Math.round(21 * SCALE);
  const GAP = 14 * SCALE;
  const TURN = 10.0;
  const WALL = 22 * SCALE;
  const DOME = 70 * SCALE;
  const LOOP = 20.0;
  const BUILD = 3.0;
  const TRAIL = 0.35;

  const RTL = new Set(['Arabic', 'Hebrew', 'Persian', 'Pashto', 'Urdu', 'Yiddish', 'Uyghur']);

  // Exact 48-point right half heart contour from i_love_you.py
  const HALF = [
    [0.0, -0.3575], [0.0301, -0.3662], [0.0563, -0.3844], [0.0825, -0.4024], [0.109, -0.4199],
    [0.1373, -0.4328], [0.1671, -0.4422], [0.1981, -0.4489], [0.231, -0.4507], [0.264, -0.4489],
    [0.2947, -0.4418], [0.3236, -0.430222], [0.349, -0.41], [0.3738, -0.3887], [0.3993, -0.3687],
    [0.4241, -0.3474], [0.4442, -0.322], [0.4604, -0.295], [0.4741, -0.267], [0.4852, -0.2379],
    [0.4928, -0.2073], [0.4964, -0.1751], [0.4982, -0.1421], [0.4969, -0.109], [0.4928, -0.077],
    [0.4857, -0.0462], [0.4767, -0.0162], [0.465, 0.0126], [0.4513, 0.0406], [0.4351, 0.0676],
    [0.4176, 0.0941], [0.3988, 0.120222], [0.3788, 0.1454], [0.3562, 0.1698], [0.3319, 0.1923],
    [0.3075, 0.2149], [0.2826, 0.2362], [0.2577, 0.2575], [0.2329, 0.2788], [0.208, 0.3001],
    [0.1831, 0.3214], [0.1577, 0.3414], [0.1323, 0.3614], [0.1069, 0.3815], [0.0809, 0.4002],
    [0.0548, 0.4185], [0.028, 0.4352], [0.0, 0.4489]
  ];

  // Chrome reflection palette
  const SKY = [255 / 255, 240 / 255, 248 / 255];
  const BAND = [78 / 255, 36 / 255, 70 / 255];
  const FLOOR = [246 / 255, 168 / 255, 210 / 255];

  function smooth(x) {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    return x * x * (3 - 2 * x);
  }

  // -------------------------------------------------------------------------
  // 1. EXACT HEART MASK & EUCLIDEAN DISTANCE TRANSFORM
  // -------------------------------------------------------------------------
  function buildMask() {
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#fff';
    ctx.beginPath();

    for (let i = 0; i < HALF.length; i++) {
      const px = CX + HALF[i][0] * WIDTH;
      const py = CY + HALF[i][1] * WIDTH;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    for (let i = HALF.length - 1; i >= 0; i--) {
      const px = CX - HALF[i][0] * WIDTH;
      const py = CY + HALF[i][1] * WIDTH;
      ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();

    const img = ctx.getImageData(0, 0, W, H).data;
    const inside = new Uint8Array(W * H);
    for (let i = 0; i < W * H; i++) {
      inside[i] = img[i * 4] > 127 ? 1 : 0;
    }
    return inside;
  }

  // Felzenszwalb & Huttenlocher 1D Squared Euclidean Distance Transform
  function edt1d(f, n, d, v, z) {
    let k = 0;
    v[0] = 0;
    z[0] = -1e20;
    z[1] = 1e20;
    for (let q = 1; q < n; q++) {
      let s = ((f[q] + q * q) - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
      while (s <= z[k]) {
        k--;
        s = ((f[q] + q * q) - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
      }
      k++;
      v[k] = q;
      z[k] = s;
      z[k + 1] = 1e20;
    }
    k = 0;
    for (let q = 0; q < n; q++) {
      while (z[k + 1] < q) k++;
      const dx = q - v[k];
      d[q] = dx * dx + f[v[k]];
    }
  }

  function computeDistanceTransform(inside) {
    const INF = 1e12;
    const grid = new Float32Array(W * H);
    for (let i = 0; i < W * H; i++) {
      grid[i] = inside[i] ? INF : 0;
    }

    const maxDim = Math.max(W, H);
    const f = new Float32Array(maxDim);
    const d = new Float32Array(maxDim);
    const v = new Int32Array(maxDim);
    const z = new Float32Array(maxDim + 1);

    // Transform columns
    for (let x = 0; x < W; x++) {
      for (let y = 0; y < H; y++) f[y] = grid[y * W + x];
      edt1d(f, H, d, v, z);
      for (let y = 0; y < H; y++) grid[y * W + x] = d[y];
    }

    // Transform rows
    for (let y = 0; y < H; y++) {
      const rowOff = y * W;
      for (let x = 0; x < W; x++) f[x] = grid[rowOff + x];
      edt1d(f, W, d, v, z);
      for (let x = 0; x < W; x++) grid[rowOff + x] = Math.sqrt(d[x]);
    }

    return grid;
  }

  function gaussianBlur(src, sigma, inside) {
    const radius = Math.max(1, Math.ceil(sigma * 3));
    const kLen = radius * 2 + 1;
    const kernel = new Float32Array(kLen);
    let sum = 0;
    for (let i = -radius; i <= radius; i++) {
      const val = Math.exp(-(i * i) / (2 * sigma * sigma));
      kernel[i + radius] = val;
      sum += val;
    }
    for (let i = 0; i < kLen; i++) kernel[i] /= sum;

    const tmp = new Float32Array(W * H);
    const dst = new Float32Array(W * H);

    // Horizontal
    for (let y = 0; y < H; y++) {
      const row = y * W;
      for (let x = 0; x < W; x++) {
        let acc = 0;
        for (let k = -radius; k <= radius; k++) {
          const sx = Math.min(W - 1, Math.max(0, x + k));
          acc += src[row + sx] * kernel[k + radius];
        }
        tmp[row + x] = acc;
      }
    }

    // Vertical
    for (let x = 0; x < W; x++) {
      for (let y = 0; y < H; y++) {
        let acc = 0;
        for (let k = -radius; k <= radius; k++) {
          const sy = Math.min(H - 1, Math.max(0, y + k));
          acc += tmp[sy * W + x] * kernel[k + radius];
        }
        const idx = y * W + x;
        dst[idx] = inside[idx] ? acc : 0;
      }
    }
    return dst;
  }

  // -------------------------------------------------------------------------
  // 2. SPRITE LOADING, TRIMMING & RESAMPLING
  // -------------------------------------------------------------------------
  async function loadAllSprites(onProgress) {
    const res = await fetch('sprites/phrases.json');
    const phrases = await res.json();
    const total = phrases.length;
    let loaded = 0;

    const tempCanvas = document.createElement('canvas');
    const tempCtx = tempCanvas.getContext('2d', { willReadFrequently: true });

    const loadOne = (i) => new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        const iw = img.naturalWidth;
        const ih = img.naturalHeight;
        tempCanvas.width = iw;
        tempCanvas.height = ih;
        tempCtx.clearRect(0, 0, iw, ih);
        tempCtx.drawImage(img, 0, 0);
        const raw = tempCtx.getImageData(0, 0, iw, ih).data;

        let minX = iw, maxX = -1, minY = ih, maxY = -1;
        for (let y = 0; y < ih; y++) {
          for (let x = 0; x < iw; x++) {
            const a = raw[(y * iw + x) * 4 + 3] / 255;
            if (a > 0.050222) {
              if (x < minX) minX = x;
              if (x > maxX) maxX = x;
              if (y < minY) minY = y;
              if (y > maxY) maxY = y;
            }
          }
        }

        const tw = maxX - minX + 1;
        const th = maxY - minY + 1;
        const trimmed = new Float32Array(tw * th);
        for (let y = 0; y < th; y++) {
          for (let x = 0; x < tw; x++) {
            trimmed[y * tw + x] = raw[((minY + y) * iw + (minX + x)) * 4 + 3] / 255;
          }
        }

        loaded++;
        if (onProgress) onProgress(loaded, total);
        resolve({ w: tw, h: th, data: trimmed });
      };
      img.onerror = () => reject(new Error(`Failed to load sprite ${i}`));
      img.src = `sprites/${String(i).padStart(2, '0')}.png`;
    });

    const sprites = await Promise.all(phrases.map((_, i) => loadOne(i)));
    return { phrases, sprites };
  }

  // Bilinear / area resize cache matching cv2.resize
  const spriteCache = new Map();
  function getSprite(sprites, idx, k) {
    const key = `${idx}:${Math.round(k * 200)}`;
    if (spriteCache.has(key)) return spriteCache.get(key);

    const src = sprites[idx];
    const dw = Math.max(1, Math.round(src.w * k));
    const dh = Math.max(1, Math.round(src.h * k));
    const out = new Float32Array(dw * dh);

    const sxRatio = src.w / dw;
    const syRatio = src.h / dh;

    for (let dy = 0; dy < dh; dy++) {
      const y0 = dy * syRatio;
      const y1 = Math.min(src.h, (dy + 1) * syRatio);
      const iy0 = Math.floor(y0);
      const iy1 = Math.min(src.h - 1, Math.floor(y1 - 1e-6));

      for (let dx = 0; dx < dw; dx++) {
        const x0 = dx * sxRatio;
        const x1 = Math.min(src.w, (dx + 1) * sxRatio);
        const ix0 = Math.floor(x0);
        const ix1 = Math.min(src.w - 1, Math.floor(x1 - 1e-6));

        let sum = 0, area = 0;
        for (let sy = iy0; sy <= iy1; sy++) {
          const wy = Math.min(sy + 1, y1) - Math.max(sy, y0);
          for (let sx = ix0; sx <= ix1; sx++) {
            const wx = Math.min(sx + 1, x1) - Math.max(sx, x0);
            const w = wx * wy;
            sum += src.data[sy * src.w + sx] * w;
            area += w;
          }
        }
        out[dy * dw + dx] = area > 0 ? sum / area : 0;
      }
    }

    const res = { w: dw, h: dh, data: out };
    spriteCache.set(key, res);
    return res;
  }

  // -------------------------------------------------------------------------
  // 3. GEOMETRY, LAYOUT & TEXTURE ENGINE
  // -------------------------------------------------------------------------
  function initApp(phrases, sprites) {
    const N = phrases.length;
    const INSIDE = buildMask();
    const DIST = computeDistanceTransform(INSIDE);

    let maxDist = 0;
    for (let i = 0; i < W * H; i++) {
      if (DIST[i] > maxDist) maxDist = DIST[i];
    }

    const RAD = new Float32Array(W * H);
    const Z_RAW = new Float32Array(W * H);
    for (let i = 0; i < W * H; i++) {
      const r = 1 - DIST[i] / maxDist;
      RAD[i] = r;
      if (INSIDE[i]) {
        const dOrig = DIST[i] / SCALE; // normalized to 1080-scale lip
        const lip = Math.exp(-Math.pow((dOrig - 14) / 5.0, 2)) * 10 * SCALE
                  - Math.exp(-Math.pow((dOrig - 34) / 7.0, 2)) * 7 * SCALE;
        const bulge = DOME * Math.sqrt(Math.max(0, 1 - r * r));
        Z_RAW[i] = WALL + bulge + lip;
      }
    }

    const Z = gaussianBlur(Z_RAW, 2.0 * SCALE, INSIDE);
    const ZX = new Float32Array(W * H);
    const ZY = new Float32Array(W * H);
    const INV_NORM = new Float32Array(W * H);

    for (let y = 0; y < H; y++) {
      const yUp = Math.max(0, y - 1);
      const yDn = Math.min(H - 1, y + 1);
      for (let x = 0; x < W; x++) {
        const xLt = Math.max(0, x - 1);
        const xRt = Math.min(W - 1, x + 1);
        const idx = y * W + x;
        const zx = 0.5 * (Z[y * W + xRt] - Z[y * W + xLt]);
        const zy = 0.5 * (Z[yDn * W + x] - Z[yUp * W + x]);
        ZX[idx] = zx;
        ZY[idx] = zy;
        INV_NORM[idx] = 1 / Math.sqrt(zx * zx + zy * zy + 1);
      }
    }

    // Extract contiguous horizontal runs inside heart
    const RUNS = [];
    for (let y = 0; y < H; y++) {
      const rowOff = y * W;
      let x = 0;
      while (x < W) {
        if (INSIDE[rowOff + x]) {
          const xStart = x;
          while (x < W && INSIDE[rowOff + x]) x++;
          RUNS.push({ y, xStart, xEnd: x - 1 });
        } else {
          x++;
        }
      }
    }

    // Fit justified phrases along row spans
    function fitRow(xl, xr, first, k) {
      const span = xr - xl;
      const picks = [];
      let used = 0.0;
      let j = first;

      for (let iter = 0; iter < 40; iter++) {
        let foundIdx = -1;
        let foundW = 0;
        for (let tries = 0; tries < 12; tries++) {
          const idx = (j + tries * 5) % N;
          const w = sprites[idx].w * k;
          if (used + w + (picks.length ? GAP : 0) <= span) {
            foundIdx = idx;
            foundW = w;
            break;
          }
        }
        if (foundIdx === -1) break;
        used += foundW + (picks.length ? GAP : 0);
        picks.push({ idx: foundIdx, w: foundW });
        j = foundIdx + 7;
      }

      if (!picks.length) return [];
      const sumW = picks.reduce((s, p) => s + p.w, 0);
      const gap = (span - sumW) / Math.max(picks.length - 1, 1);
      const out = [];
      let x = picks.length > 1 ? xl : xl + (span - picks[0].w) / 2;
      for (const p of picks) {
        out.push({ idx: p.idx, x, w: p.w });
        x += p.w + gap;
      }
      return out;
    }

    const LAYOUT = { 0: [], 1: [] };
    const kBase = TEXT_PX / sprites[0].h;
    const minBandY = Math.floor(CY - 0.47 * WIDTH);
    const maxBandY = Math.floor(CY + 0.46 * WIDTH);
    const halfTextPx = Math.floor(TEXT_PX / 2);

    let rIdx = 0;
    for (let y = minBandY; y < maxBandY; y += PITCH, rIdx++) {
      const y0 = Math.max(0, y - halfTextPx);
      const y1 = Math.min(H - 1, y + halfTextPx);

      // Find contiguous spans where max(RAD[y0..y1]) < 0.985
      let x = 0;
      while (x < W) {
        let maxR = 0;
        for (let yy = y0; yy < y1; yy++) {
          if (RAD[yy * W + x] > maxR) maxR = RAD[yy * W + x];
        }
        if (maxR < 0.985) {
          const runStart = x;
          while (x < W) {
            let mr = 0;
            for (let yy = y0; yy < y1; yy++) {
              if (RAD[yy * W + x] > mr) mr = RAD[yy * W + x];
            }
            if (mr < 0.985) x++;
            else break;
          }
          const runEnd = x - 1;
          if (runEnd - runStart + 1 >= Math.round(20 * SCALE)) {
            for (let side = 0; side <= 1; side++) {
              const first = rIdx * 13 + side * 29 + runStart;
              const items = fitRow(runStart, runEnd, first, kBase);
              for (let j = 0; j < items.length; j++) {
                const it = items[j];
                const start = 0.1 + ((rIdx * 7919 + j * 104729 + side * 31) % 997) / 997 * (BUILD - 0.6);
                LAYOUT[side].push({
                  idx: it.idx,
                  x: it.x + it.w / 2,
                  y,
                  start,
                  rtl: RTL.has(phrases[it.idx][0])
                });
              }
            }
          }
        } else {
          x++;
        }
      }
    }

    // Side walls layout
    const WD = Math.round(2 * WALL + 8 * SCALE);
    const sideRowsSet = new Set(LAYOUT[0].map(it => it.y));
    const SIDE_ROWS = Array.from(sideRowsSet).sort((a, b) => a - b);
    const SIDE_LAYOUT = [[], []];

    for (let end = 0; end <= 1; end++) {
      for (let r = 0; r < SIDE_ROWS.length; r++) {
        const y = SIDE_ROWS[r];
        let chosenIdx = (r * 17 + end * 41) % N;
        let ks = kBase;
        for (let tries = 0; tries < N; tries++) {
          const idx = (r * 17 + end * 41 + tries * 3) % N;
          ks = Math.min(kBase, (WD - 6 * SCALE) / sprites[idx].w);
          chosenIdx = idx;
          if (ks >= kBase * 0.55) break;
        }
        const start = 0.1 + ((r * 6007 + end * 911) % 997) / 997 * (BUILD - 0.6);
        const sp = getSprite(sprites, chosenIdx, ks);
        const x0 = Math.floor(WD / 2 - sp.w / 2);
        const y0 = Math.floor(y - sp.h / 2);
        if (y0 >= 0 && y0 + sp.h <= H && x0 >= 0) {
          SIDE_LAYOUT[end].push({ sp, x0, y0, start });
        }
      }
    }

    // Texture buffers
    const frontTex = new Float32Array(W * H);
    const backTex = new Float32Array(W * H);
    const sideTex = [new Float32Array(H * WD), new Float32Array(H * WD)];
    let texBuiltComplete = false;
    let lastPhraseCount = 0;

    function stampPhrase(layer, item, shown) {
      const a = getSprite(sprites, item.idx, kBase);
      const sw = a.w;
      const sh = a.h;
      const cut = shown < 1 ? Math.floor(sw * shown) : sw;

      const x0 = Math.floor(item.x - sw / 2);
      const y0 = Math.floor(item.y - sh / 2);
      const cx0 = Math.max(0, x0);
      const cy0 = Math.max(0, y0);
      const cx1 = Math.min(W, x0 + sw);
      const cy1 = Math.min(H, y0 + sh);

      for (let cy = cy0; cy < cy1; cy++) {
        const sy = cy - y0;
        const dstRow = cy * W;
        const srcRow = sy * sw;
        for (let cx = cx0; cx < cx1; cx++) {
          const sx = cx - x0;
          if (shown < 1) {
            if (item.rtl) {
              if (sx < sw - cut) continue;
            } else {
              if (sx >= cut) continue;
            }
          }
          const val = a.data[srcRow + sx];
          if (val > layer[dstRow + cx]) {
            layer[dstRow + cx] = val;
          }
        }
      }
    }

    function updateTextures(t) {
      if (t >= BUILD && texBuiltComplete) {
        return lastPhraseCount;
      }

      frontTex.fill(0);
      backTex.fill(0);
      sideTex[0].fill(0);
      sideTex[1].fill(0);

      let count = 0;
      const allDone = t >= BUILD;

      for (let side = 0; side <= 1; side++) {
        const layer = side === 0 ? frontTex : backTex;
        const items = LAYOUT[side];
        for (let i = 0; i < items.length; i++) {
          const it = items[i];
          const shown = smooth((t - it.start) / 0.3);
          if (shown > 0) {
            stampPhrase(layer, it, shown);
            count++;
          }
        }
      }

      for (let end = 0; end <= 1; end++) {
        const tex = sideTex[end];
        const items = SIDE_LAYOUT[end];
        for (let i = 0; i < items.length; i++) {
          const it = items[i];
          const shown = smooth((t - it.start) / 0.3);
          if (shown > 0) {
            const { sp, x0, y0 } = it;
            for (let sy = 0; sy < sp.h; sy++) {
              const dstRow = (y0 + sy) * WD + x0;
              const srcRow = sy * sp.w;
              for (let sx = 0; sx < sp.w; sx++) {
                const v = sp.data[srcRow + sx];
                if (v > tex[dstRow + sx]) tex[dstRow + sx] = v;
              }
            }
            count++;
          }
        }
      }

      lastPhraseCount = count;
      if (allDone) texBuiltComplete = true;
      return count;
    }

    // Per-frame render buffers
    const outR = new Float32Array(W * H);
    const outG = new Float32Array(W * H);
    const outB = new Float32Array(W * H);
    const trailR = new Float32Array(W * H);
    const trailG = new Float32Array(W * H);
    const trailB = new Float32Array(W * H);
    const zbuf = new Float32Array(W);

    const offCanvas = document.createElement('canvas');
    offCanvas.width = W;
    offCanvas.height = H;
    const offCtx = offCanvas.getContext('2d');
    const imgData = offCtx.createImageData(W, H);
    const pixels = imgData.data;

    // Chrome shader helper
    function shadeAndWrite(col, rowOff, depth, nzr, ny, nxr, texVal, isWall) {
      if (col < 0 || col >= W || nzr <= -0.05) return;
      if (depth < zbuf[col]) return;

      zbuf[col] = depth;
      const idx = rowOff + col;
      if (texVal <= 0.0005) {
        outR[idx] = 0;
        outG[idx] = 0;
        outB[idx] = 0;
        return;
      }

      const ry = isWall ? 0.25 : 2 * nzr * ny;
      const rx = 2 * nzr * nxr;

      const sky = smooth((ry - 0.12) / 0.3);
      const floor = smooth((-ry - 0.05) / 0.4);
      const mid = 1 - sky - floor;

      const streakExp = (rx + 0.35) / 0.08;
      const streak = Math.exp(-(streakExp * streakExp)) * smooth((ry + 0.1) / 0.3) * 0.5;

      const cR = BAND[0] * mid + SKY[0] * sky + FLOOR[0] * floor + streak;
      const cG = BAND[1] * mid + SKY[1] * sky + FLOOR[1] * floor + streak;
      const cB = BAND[2] * mid + SKY[2] * sky + FLOOR[2] * floor + streak;

      let rim = 1 - Math.abs(nzr);
      if (rim < 0) rim = 0;
      else if (rim > 1) rim = 1;

      const intensity = texVal * (0.95 + 0.8 * rim);
      outR[idx] = cR * intensity;
      outG[idx] = cG * intensity;
      outB[idx] = cB * intensity;
    }

    function renderFrame(t) {
      const phraseCount = updateTextures(t);
      outR.fill(0);
      outG.fill(0);
      outB.fill(0);

      const th = (2 * Math.PI * t) / TURN;
      const c = Math.cos(th);
      const s = Math.sin(th);
      const wallStep = 0.7 * SCALE;

      for (let rIdx = 0; rIdx < RUNS.length; rIdx++) {
        const { y, xStart, xEnd } = RUNS[rIdx];
        const rowOff = y * W;
        zbuf.fill(-1e9);

        // Front & Back faces along run
        for (let px = xStart; px <= xEnd; px++) {
          const x = px - CX;
          const idx = rowOff + px;
          const z = Z[idx];
          const zx = ZX[idx];
          const zy = ZY[idx];
          const invN = INV_NORM[idx];

          const ny = zy * invN;

          // Front (nx = -zx*invN, nz = invN, D = z)
          const nxF = -zx * invN;
          const nzF = invN;
          const sxF = Math.round(x * c + z * s + CX);
          const dF = -x * s + z * c;
          const nxrF = nxF * c + nzF * s;
          const nzrF = -nxF * s + nzF * c;
          shadeAndWrite(sxF, rowOff, dF, nzrF, ny, nxrF, frontTex[idx], false);

          // Back (nx = zx*invN, nz = -invN, D = -z)
          const nxB = zx * invN;
          const nzB = -invN;
          const sxB = Math.round(x * c - z * s + CX);
          const dB = -x * s - z * c;
          const nxrB = nxB * c + nzB * s;
          const nzrB = -nxB * s + nzB * c;
          const bx = Math.min(W - 1, Math.max(0, 2 * CX - px));
          shadeAndWrite(sxB, rowOff, dB, nzrB, ny, nxrB, backTex[rowOff + bx], false);
        }

        // Side walls at both ends of the run
        for (let end = 0; end <= 1; end++) {
          const xe = end === 0 ? xStart : xEnd;
          const ze = Math.max(Z[rowOff + xe], WALL * 0.8);
          const xWall = xe - CX;
          const nxW = end === 0 ? -1.0 : 1.0;
          const nxrW = nxW * c;
          const nzrW = -nxW * s;
          const sideOff = y * WD;

          for (let zs = -ze; zs < ze; zs += wallStep) {
            const uFrac = end === 0 ? (ze - zs) / (2 * ze) : (zs + ze) / (2 * ze);
            const u = Math.min(WD - 1, Math.max(0, Math.floor(uFrac * (WD - 1))));
            const sxW = Math.round(xWall * c + zs * s + CX);
            const dW = -xWall * s + zs * c;
            shadeAndWrite(sxW, rowOff, dW, nzrW, 0.12, nxrW, sideTex[end][sideOff + u], true);
          }
        }
      }

      return phraseCount;
    }

    // -------------------------------------------------------------------------
    // 4. ANIMATION LOOP, BLOOM & INTERACTIVE CONTROLS
    // -------------------------------------------------------------------------
    const canvas = document.getElementById('heart-canvas');
    const ctx = canvas.getContext('2d', { alpha: false });

    let t = 0.0;
    let paused = false;
    let hasFirstFrame = false;
    let lastTime = performance.now();
    let phraseCount = 0;
    let accum = 0;
    const STEP = 1 / 30; // Locked 30fps logic cadence like i_love_you.py

    function drawComposite() {
      // Push trail buffer -> offCanvas
      for (let i = 0; i < W * H; i++) {
        const p4 = i * 4;
        pixels[p4] = Math.min(255, Math.round(trailR[i] * 255));
        pixels[p4 + 1] = Math.min(255, Math.round(trailG[i] * 255));
        pixels[p4 + 2] = Math.min(255, Math.round(trailB[i] * 255));
        pixels[p4 + 3] = 255;
      }
      offCtx.putImageData(imgData, 0, 0);

      // Base frame + dual-radius glow pass
      ctx.save();
      ctx.globalCompositeOperation = 'source-over';
      ctx.filter = 'none';
      ctx.globalAlpha = 1.0;
      ctx.drawImage(offCanvas, 0, 0);

      ctx.globalCompositeOperation = 'lighter';
      ctx.filter = `blur(${(5 * SCALE).toFixed(1)}px)`;
      ctx.globalAlpha = 0.75;
      ctx.drawImage(offCanvas, 0, 0);

      ctx.filter = `blur(${(20 * SCALE).toFixed(1)}px)`;
      ctx.globalAlpha = 0.45;
      ctx.drawImage(offCanvas, 0, 0);
      ctx.restore();

      // Exact HUD overlay matching i_love_you.py
      ctx.save();
      ctx.font = `${Math.round(17 * SCALE)}px Consolas, Menlo, "DejaVu Sans Mono", monospace`;
      ctx.textBaseline = 'top';

      const hx = Math.round(64 * SCALE);
      const hy = H - Math.round(70 * SCALE);
      const stepY = Math.round(26 * SCALE);

      ctx.fillStyle = 'rgb(120, 112, 128)';
      ctx.fillText('@jin_22ee · 2026', hx, hy - stepY);
      ctx.fillText(`languages ${N}   phrases ${phraseCount}`, hx, hy);
      ctx.fillText(`letters ${String(phraseCount).padStart(5, '0').replace(/(\d{2})(\d{3})/, '$1,$2')}`, hx, hy + stepY);

      const dot = Math.floor(t * 2) % 2 === 0 ? '●' : ' ';
      const timeStr = `${dot} t ${t.toFixed(2).padStart(5, '0')}s`;
      ctx.fillStyle = 'rgb(255, 122, 182)';
      const tw = ctx.measureText(timeStr).width;
      ctx.fillText(timeStr, W - hx - tw, Math.round(30 * SCALE));
      ctx.restore();
    }

    function stepSimulation(dtSec, forceUpdate = false) {
      if (!paused) {
        t += Math.min(dtSec, 1 / 15);
        if (t > LOOP) t -= LOOP;
      }

      if (!paused || !hasFirstFrame || forceUpdate) {
        phraseCount = renderFrame(t);
        if (!hasFirstFrame || forceUpdate) {
          trailR.set(outR);
          trailG.set(outG);
          trailB.set(outB);
          hasFirstFrame = true;
        } else {
          for (let i = 0; i < W * H; i++) {
            const tr = trailR[i] * TRAIL;
            const tg = trailG[i] * TRAIL;
            const tb = trailB[i] * TRAIL;
            trailR[i] = outR[i] > tr ? outR[i] : tr;
            trailG[i] = outG[i] > tg ? outG[i] : tg;
            trailB[i] = outB[i] > tb ? outB[i] : tb;
          }
        }
        drawComposite();
      }
    }

    function animate(now) {
      const elapsed = Math.min(0.1, (now - lastTime) / 1000);
      lastTime = now;

      if (!paused) {
        accum += elapsed;
        if (accum >= STEP) {
          stepSimulation(accum);
          accum = 0;
        }
      }
      requestAnimationFrame(animate);
    }

    // Controls wiring
    const btnPause = document.getElementById('btn-pause');
    const iconPause = document.getElementById('icon-pause');
    const iconPlay = document.getElementById('icon-play');
    const lblPause = document.getElementById('lbl-pause');

    function togglePause() {
      paused = !paused;
      iconPause.style.display = paused ? 'none' : 'block';
      iconPlay.style.display = paused ? 'block' : 'none';
      lblPause.textContent = paused ? 'Play' : 'Pause';
      btnPause.classList.toggle('active', paused);
    }

    function restartAnim() {
      t = 0.0;
      hasFirstFrame = false;
      texBuiltComplete = false;
      stepSimulation(0, true);
    }

    function saveSnapshot() {
      const a = document.createElement('a');
      a.download = `i_love_you_${Math.floor(Date.now() / 1000)}.png`;
      a.href = canvas.toDataURL('image/png');
      a.click();
    }

    btnPause.addEventListener('click', togglePause);
    document.getElementById('btn-restart').addEventListener('click', restartAnim);
    document.getElementById('btn-shot').addEventListener('click', saveSnapshot);

    // Drag canvas horizontally to rotate manually
    let dragging = false;
    let dragStartX = 0;
    let dragStartT = 0;

    canvas.addEventListener('pointerdown', (e) => {
      dragging = true;
      dragStartX = e.clientX;
      dragStartT = t;
      canvas.setPointerCapture(e.pointerId);
    });

    canvas.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      const dx = e.clientX - dragStartX;
      t = (dragStartT + (dx / canvas.clientWidth) * TURN + LOOP) % LOOP;
      stepSimulation(0, true);
    });

    const endDrag = () => { dragging = false; };
    canvas.addEventListener('pointerup', endDrag);
    canvas.addEventListener('pointercancel', endDrag);

    // Keyboard shortcuts matching i_love_you.py
    window.addEventListener('keydown', (e) => {
      if (document.activeElement && document.activeElement.tagName === 'INPUT') return;
      if (e.code === 'Space') {
        e.preventDefault();
        togglePause();
      } else if (e.key === 'r' || e.key === 'R') {
        restartAnim();
      } else if (e.key === 's' || e.key === 'S') {
        saveSnapshot();
      }
    });

    // 114 Languages Drawer
    const drawer = document.getElementById('lang-drawer');
    const langList = document.getElementById('lang-list');
    const langSearch = document.getElementById('lang-search');
    const btnLangs = document.getElementById('btn-languages');
    const btnCloseDrawer = document.getElementById('btn-close-drawer');

    function renderLangList(filter = '') {
      const q = filter.trim().toLowerCase();
      const filtered = phrases.filter(([lang, text]) =>
        !q || lang.toLowerCase().includes(q) || text.toLowerCase().includes(q)
      );
      langList.innerHTML = filtered.map(([lang, text]) => `
        <div class="lang-row">
          <span class="lang-name">${lang}</span>
          <span class="lang-phrase">${text}</span>
        </div>
      `).join('');
    }

    renderLangList();

    btnLangs.addEventListener('click', () => {
      const open = drawer.classList.toggle('open');
      drawer.setAttribute('aria-hidden', String(!open));
      btnLangs.classList.toggle('active', open);
    });

    btnCloseDrawer.addEventListener('click', () => {
      drawer.classList.remove('open');
      drawer.setAttribute('aria-hidden', 'true');
      btnLangs.classList.remove('active');
    });

    langSearch.addEventListener('input', () => renderLangList(langSearch.value));

    // Kick off first render and hide loader
    stepSimulation(0, true);
    const veil = document.getElementById('loader-veil');
    if (veil) veil.classList.add('hidden');
    requestAnimationFrame(animate);
  }

  // Bootstrap
  const loaderText = document.getElementById('loader-text');
  loadAllSprites((loaded, total) => {
    if (loaderText) {
      const pct = Math.round((loaded / total) * 100);
      loaderText.textContent = `loading ${total} languages · ${pct}%`;
    }
  }).then(({ phrases, sprites }) => {
    initApp(phrases, sprites);
  }).catch(err => {
    console.error(err);
    if (loaderText) loaderText.textContent = 'failed to load sprites — please reload';
  });
})();
