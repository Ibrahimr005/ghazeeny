/* eslint-disable */
// Generates Ghazeeny's app icon set: a clean "leaf" mark in the brand green.
// Pure-JS (pngjs) so it runs with no native image deps. Re-run after tweaking:
//   node scripts/generate-icons.js
const fs = require('fs');
const path = require('path');
const { PNG } = require('pngjs');

const GREEN = [0, 200, 150]; // #00C896
const GREEN_DARK = [0, 165, 123]; // vein
const WHITE = [255, 255, 255];
const SS = 3; // supersample factor for anti-aliasing

// Leaf = intersection ("lens") of two circles, rotated 45deg.
// All geometry expressed in a 1024-space then scaled to the target size.
function rotated(x, y, cx, cy) {
  const a = Math.PI / 4;
  const dx = x - cx;
  const dy = y - cy;
  return [dx * Math.cos(a) - dy * Math.sin(a), dx * Math.sin(a) + dy * Math.cos(a)];
}

function onLeaf(rx, ry, scale) {
  const d = 170 * scale;
  const r = 330 * scale;
  const inA = (rx + d) * (rx + d) + ry * ry <= r * r;
  const inB = (rx - d) * (rx - d) + ry * ry <= r * r;
  return inA && inB;
}

function onVein(rx, ry, scale) {
  return Math.abs(rx) <= 7 * scale && Math.abs(ry) <= 300 * scale;
}

function render({ size, file, bg, leaf, vein, scale = 1 }) {
  const big = size * SS;
  const png = new PNG({ width: size, height: size });
  const cx = big / 2;
  const cy = big / 2;
  const s = scale * (big / 1024);

  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      let sumR = 0, sumG = 0, sumB = 0, covered = 0;
      for (let sy = 0; sy < SS; sy++) {
        for (let sx = 0; sx < SS; sx++) {
          const bx = px * SS + sx + 0.5;
          const by = py * SS + sy + 0.5;
          const [rx, ry] = rotated(bx, by, cx, cy);
          let col = bg; // [r,g,b] or null => transparent
          if (onLeaf(rx, ry, s)) {
            col = vein && onVein(rx, ry, s) ? vein : leaf;
          }
          if (col) {
            sumR += col[0]; sumG += col[1]; sumB += col[2]; covered++;
          }
        }
      }
      const n = SS * SS;
      const idx = (size * py + px) << 2;
      png.data[idx] = covered ? Math.round(sumR / covered) : 0;
      png.data[idx + 1] = covered ? Math.round(sumG / covered) : 0;
      png.data[idx + 2] = covered ? Math.round(sumB / covered) : 0;
      png.data[idx + 3] = Math.round((covered / n) * 255);
    }
  }
  const out = path.join(__dirname, '..', 'assets', file);
  fs.writeFileSync(out, PNG.sync.write(png));
  console.log('wrote', file, `${size}x${size}`);
}

// iOS icon: opaque green background, white leaf with a subtle vein.
render({ size: 1024, file: 'icon.png', bg: GREEN, leaf: WHITE, vein: GREEN_DARK });
// Android adaptive foreground: transparent, white leaf (bg green set in app.json).
render({ size: 1024, file: 'adaptive-icon.png', bg: null, leaf: WHITE, vein: GREEN_DARK, scale: 0.72 });
// Splash: transparent canvas, green leaf (splash bg is #F8FAFB, resizeMode contain).
render({ size: 1024, file: 'splash.png', bg: null, leaf: GREEN, scale: 1 });
// Web favicon: opaque green, white leaf.
render({ size: 64, file: 'favicon.png', bg: GREEN, leaf: WHITE });
