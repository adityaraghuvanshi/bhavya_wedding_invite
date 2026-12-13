/**
 * Generates PLACEHOLDER artwork + audio so the patrika builds and runs before the
 * real files are dropped in. Replace these files with the real uploads, keeping the
 * exact same file names:
 *
 *   src/assets/patrika/page-01-welcome.jpg … page-06-haldi-lotus.jpg
 *   src/assets/audio/<any-name>.mp3|m4a|ogg|wav   (see AUDIO_CONFIG in weddingData.js)
 *
 * Existing files are never overwritten unless you pass --force. All ten pages now use the
 * real artwork, so do NOT run it with --force: that would replace the real designs.
 *   node scripts/generate-placeholder-assets.mjs [--force]
 *
 * Note: the colours below only paint placeholder pixels; the app's own palette lives
 * in src/constants/theme.js.
 */
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import jpeg from 'jpeg-js';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const FORCE = process.argv.includes('--force');
const W = 720;
const H = 1280;

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));

/** Scalloped arch window test, sized relative to the canvas. */
function makeArch({ top = 0.12, bottom = 0.9, side = 0.1 } = {}) {
  const x0 = W * side;
  const x1 = W * (1 - side);
  const cx = W / 2;
  const r = (x1 - x0) / 2;
  const cy = H * top + r;
  const y1 = H * bottom;
  const scallops = [];
  for (let i = 0; i <= 12; i += 1) {
    const a = Math.PI + (Math.PI * i) / 12;
    scallops.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
  }
  return {
    cx,
    cy,
    r,
    inside(x, y, grow = 0) {
      if (y > y1 + grow) return false;
      if (y >= cy && x >= x0 - grow && x <= x1 + grow) return true;
      if (Math.hypot(x - cx, y - cy) <= r + grow) return true;
      return scallops.some(([sx, sy]) => Math.hypot(x - sx, y - sy) <= r * 0.13 + grow);
    },
  };
}

const PAGES = [
  {
    file: 'page-01-welcome.jpg',
    border: '#E9C3A6', window: '#FBEBDD', trim: '#C9974A', lotus: '#EE8FA8',
    arch: { top: 0.1, bottom: 0.86 }, figures: [], foliage: '#7E9A6B', dome: true,
  },
  {
    file: 'page-02-sangeet.jpg',
    border: '#F2D3DC', window: '#FFF6E6', trim: '#C9974A', lotus: '#F1A7BC',
    arch: { top: 0.1, bottom: 0.9 }, figures: [[0.42, '#2E8C88'], [0.58, '#2B3A63']], peacock: true,
  },
  {
    file: 'page-03-celebration.jpg',
    border: '#EAD2B6', window: '#FCF0E1', trim: '#C9974A', lotus: '#EE8FA8',
    arch: { top: 0.1, bottom: 0.9 }, figures: [[0.66, '#C79B52'], [0.8, '#EFE2C6']], foliage: '#5E8A4E',
  },
  {
    file: 'page-04-engagement.jpg',
    border: '#EBC9C2', window: '#FCEFEA', trim: '#C9974A', lotus: '#EE8FA8',
    arch: { top: 0.1, bottom: 0.9 }, figures: [[0.43, '#E58FA4'], [0.57, '#9C2F45']], bench: true, dome: true,
  },
  {
    file: 'page-05-haldi.jpg',
    border: '#F6D488', window: '#FFF4D6', trim: '#D08A1E', lotus: '#F29C1F',
    arch: { top: 0.16, bottom: 0.94, side: 0.08 }, figures: [[0.43, '#F2C230'], [0.57, '#E9B21C']], lanterns: true,
  },
  {
    file: 'page-06-haldi-lotus.jpg',
    border: '#F3D27A', window: '#FFF6DA', trim: '#C9974A', lotus: '#F08FAF',
    arch: { top: 0.1, bottom: 0.92 }, figures: [[0.42, '#F3C534'], [0.58, '#EDBA22']], water: '#3FB8B0', blossoms: true,
  },
];

function paintPage(spec) {
  const data = Buffer.alloc(W * H * 4);
  const arch = makeArch(spec.arch);
  const border = rgb(spec.border);
  const win = rgb(spec.window);
  const trim = rgb(spec.trim);
  const lotus = rgb(spec.lotus);
  const lotusSpots = [[0.12, 0.06], [0.5, 0.035], [0.88, 0.06], [0.08, 0.5], [0.92, 0.5]];

  for (let y = 0; y < H; y += 1) {
    for (let x = 0; x < W; x += 1) {
      let c = mix(border, [255, 255, 255], 0.15 * (1 - y / H));
      if (arch.inside(x, y, 8)) c = trim;
      if (arch.inside(x, y)) {
        c = win;
        const d = Math.hypot(x - arch.cx, y - H * 0.42);
        // Faint concentric mandala rings.
        if (d < W * 0.3 && Math.abs((d % 34) - 17) < 1.2) c = mix(win, trim, 0.16);
      }
      if (spec.water && y > H * 0.8) c = mix(rgb(spec.water), [255, 255, 255], ((y / H) * 37) % 1 < 0.1 ? 0.3 : 0);
      if (spec.foliage && y > H * 0.8 && (x < W * 0.22 || x > W * 0.78)) c = rgb(spec.foliage);
      if (spec.dome) {
        for (const dx of [0.12, 0.88]) if (Math.hypot(x - W * dx, y - H * 0.84) < W * 0.08 && y < H * 0.84) c = mix(trim, win, 0.4);
      }
      for (const [lx, ly] of lotusSpots) if (Math.hypot(x - W * lx, y - H * ly) < W * 0.05) c = lotus;
      if (spec.blossoms && y < H * 0.18 && Math.sin(x * 0.11) * Math.cos(y * 0.09) > 0.55) c = rgb('#F2C02E');
      if (spec.lanterns) {
        for (const lx of [0.25, 0.5, 0.75]) {
          if (Math.abs(x - W * lx) < 1.5 && y < H * 0.14) c = trim;
          if (Math.hypot((x - W * lx) * 1.3, y - H * 0.17) < W * 0.035) c = rgb('#E3A21A');
        }
      }
      if (spec.peacock && Math.hypot(x - W * 0.12, (y - H * 0.8) * 0.6) < W * 0.07) c = rgb('#1F6E8C');
      if (spec.bench && y > H * 0.86 && y < H * 0.93 && Math.abs(x - W / 2) < W * 0.2) c = rgb('#D96B8A');
      // Couple silhouettes (hatched so they read as "illustration goes here").
      for (const [fx, col] of spec.figures) {
        const headY = H * 0.68;
        const inHead = Math.hypot(x - W * fx, y - headY) < W * 0.035;
        const inBody = y > headY + W * 0.03 && y < H * 0.97 && Math.abs(x - W * fx) < W * (0.045 + ((y - headY) / H) * 0.25);
        if (inHead || inBody) c = (x + y) % 18 < 9 ? rgb(col) : mix(rgb(col), [255, 255, 255], 0.25);
      }
      const i = (y * W + x) * 4;
      data[i] = c[0];
      data[i + 1] = c[1];
      data[i + 2] = c[2];
      data[i + 3] = 255;
    }
  }
  return jpeg.encode({ data, width: W, height: H }, 82).data;
}

/** A seamless 32 s tanpura-style drone (Sa · Pa · Sa' · Sa) with soft bell notes, as 16-bit mono WAV. */
function synthDrone() {
  const rate = 22050;
  const seconds = 32;
  const n = rate * seconds;
  const out = new Float32Array(n);
  const sa = 4186 / seconds; // ≈130.81 Hz, an integer number of cycles per loop
  const pluck = (freq, start, amp) => {
    for (let k = 0; k < rate * 6; k += 1) {
      const t = k / rate;
      let v = 0;
      for (let h = 1; h <= 8; h += 1) v += (Math.sin(2 * Math.PI * freq * h * t) / h) * Math.exp(-t * (0.5 + h * 0.18));
      const idx = (start + k) % n; // wrap the tail so the loop point is seamless
      out[idx] += v * amp * Math.min(1, t * 40);
    }
  };
  const cycle = [sa * 1.5, sa * 2, sa * 2, sa];
  for (let p = 0; p < seconds / 1.25; p += 1) pluck(cycle[p % 4], Math.round(p * 1.25 * rate), 0.22);
  const bells = [2, 2.25, 2.5, 3, 3.375, 3];
  bells.forEach((ratio, i) => {
    const start = Math.round((3 + i * 5) * rate);
    for (let k = 0; k < rate * 4; k += 1) {
      const t = k / rate;
      out[(start + k) % n] += Math.sin(2 * Math.PI * sa * ratio * t) * Math.exp(-t * 1.1) * 0.08 * Math.min(1, t * 30);
    }
  });
  const peak = out.reduce((m, v) => Math.max(m, Math.abs(v)), 0) || 1;
  const pcm = Buffer.alloc(44 + n * 2);
  pcm.write('RIFF', 0);
  pcm.writeUInt32LE(36 + n * 2, 4);
  pcm.write('WAVEfmt ', 8);
  pcm.writeUInt32LE(16, 16);
  pcm.writeUInt16LE(1, 20);
  pcm.writeUInt16LE(1, 22);
  pcm.writeUInt32LE(rate, 24);
  pcm.writeUInt32LE(rate * 2, 28);
  pcm.writeUInt16LE(2, 32);
  pcm.writeUInt16LE(16, 34);
  pcm.write('data', 36);
  pcm.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i += 1) pcm.writeInt16LE(Math.round((out[i] / peak) * 0.55 * 32767), 44 + i * 2);
  return pcm;
}

function writeIfMissing(relPath, makeBytes) {
  const abs = resolve(ROOT, relPath);
  if (existsSync(abs) && !FORCE) {
    console.log(`skip   ${relPath} (exists)`);
    return;
  }
  mkdirSync(dirname(abs), { recursive: true });
  writeFileSync(abs, makeBytes());
  console.log(`wrote  ${relPath}`);
}

for (const page of PAGES) writeIfMissing(`src/assets/patrika/${page.file}`, () => paintPage(page));
writeIfMissing('src/assets/audio/sober-instrumental.wav', synthDrone);
