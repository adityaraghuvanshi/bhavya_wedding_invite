import { useEffect, useLayoutEffect, useRef } from 'react';
import { usePresence } from 'motion/react';

/**
 * A shower of petals and flowers falling from the top of the screen, drawn on one canvas.
 * It runs while the curtain is opening (`go`) (usePresence keeps the loader on screen until
 * the last petal has fallen), then lets it go. Each petal sways, spins and flips in 3D on its
 * own; the blossoms and marigolds are painted once into small sprites and re-used.
 */
const PETAL_COLORS = [
  ['#fde4ec', '#f19ab7'],
  ['#f9c3d3', '#e0729a'],
  ['#fff9f0', '#f3d9c8'],
  ['#ffe1a8', '#f5a623'],
  ['#f7a8bd', '#d94f78'],
];
const FLOWER_KINDS = ['blossom', 'blossom', 'marigold', 'marigold', 'rose'];

const rand = (min, max) => min + Math.random() * (max - min);
const pick = (list) => list[Math.floor(Math.random() * list.length)];

function petalPath(ctx, r) {
  ctx.beginPath();
  ctx.moveTo(0, -r);
  ctx.bezierCurveTo(r * 0.95, -r * 0.55, r * 0.8, r * 0.55, 0, r);
  ctx.bezierCurveTo(-r * 0.8, r * 0.55, -r * 0.95, -r * 0.55, 0, -r);
  ctx.closePath();
}

function paintPetal(ctx, r, [light, deep]) {
  petalPath(ctx, r);
  const g = ctx.createLinearGradient(0, -r, 0, r);
  g.addColorStop(0, light);
  g.addColorStop(1, deep);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.lineWidth = Math.max(0.6, r * 0.04);
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath();
  ctx.moveTo(0, -r * 0.7);
  ctx.lineTo(0, r * 0.7);
  ctx.stroke();
}

/** A round sprite of `size` px (times `scale` for sharpness). */
function makeSprite(kind, scale, colors) {
  const size = 96;
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(size * scale);
  canvas.height = Math.ceil(size * scale);
  const ctx = canvas.getContext('2d');
  ctx.scale(scale, scale);
  ctx.translate(size / 2, size / 2);
  if (kind === 'petal') {
    ctx.rotate(Math.PI / 2 - Math.PI / 2);
    paintPetal(ctx, size * 0.42, colors);
  } else if (kind === 'blossom') {
    for (let i = 0; i < 5; i += 1) {
      ctx.save();
      ctx.rotate((i * Math.PI * 2) / 5);
      ctx.translate(0, -size * 0.2);
      paintPetal(ctx, size * 0.26, colors);
      ctx.restore();
    }
    const c = ctx.createRadialGradient(0, 0, 0, 0, 0, size * 0.1);
    c.addColorStop(0, '#fff2a8');
    c.addColorStop(1, '#e8a317');
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.arc(0, 0, size * 0.085, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'marigold') {
    [
      [14, 0.4, ['#ffcf4d', '#f08c00']],
      [11, 0.3, ['#ffb830', '#e07b00']],
      [8, 0.2, ['#ffa31a', '#cc6a00']],
    ].forEach(([count, ring, pair]) => {
      for (let i = 0; i < count; i += 1) {
        ctx.save();
        ctx.rotate((i * Math.PI * 2) / count + ring);
        ctx.translate(0, -size * ring * 0.7);
        ctx.scale(0.62, 1);
        paintPetal(ctx, size * ring * 0.55, pair);
        ctx.restore();
      }
    });
    ctx.fillStyle = '#b45f06';
    ctx.beginPath();
    ctx.arc(0, 0, size * 0.05, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // rose: spiral of overlapping petals
    for (let ring = 3; ring >= 1; ring -= 1) {
      const n = 4 + ring;
      for (let i = 0; i < n; i += 1) {
        ctx.save();
        ctx.rotate((i * Math.PI * 2) / n + ring);
        ctx.translate(0, -size * 0.05 * ring);
        ctx.scale(0.8, 1);
        paintPetal(ctx, size * (0.1 + ring * 0.09), colors);
        ctx.restore();
      }
    }
  }
  return canvas;
}

/**
 * Everything that is slow to make: the sprites (painted large enough to stay sharp at the
 * biggest size they are drawn) and a slightly blurred copy of each, for the nearest petals
 * (depth of field, where the browser can blur a canvas). Done while the curtain waits, so
 * nothing is built at the moment the curtain opens.
 */
function prepare(W, H) {
  // Sharp on dense screens, but never a canvas of more than ~4 million pixels (4K desktops).
  const dpr = Math.max(1, Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(4_000_000 / (W * H))));
  const sharp = dpr * 1.35;
  const sprites = {
    petal: PETAL_COLORS.map((c) => makeSprite('petal', sharp, c)),
    blossom: PETAL_COLORS.slice(0, 3).map((c) => makeSprite('blossom', sharp, c)),
    marigold: [makeSprite('marigold', sharp)],
    rose: [makeSprite('rose', sharp, PETAL_COLORS[4]), makeSprite('rose', sharp, PETAL_COLORS[1])],
  };
  const canBlur = 'filter' in document.createElement('canvas').getContext('2d');
  const softOf = new Map();
  if (canBlur) {
    Object.values(sprites).flat().forEach((sprite) => {
      const copy = document.createElement('canvas');
      copy.width = sprite.width;
      copy.height = sprite.height;
      const c2 = copy.getContext('2d');
      c2.filter = `blur(${Math.max(1.5, sprite.width * 0.022)}px)`;
      c2.drawImage(sprite, 0, 0);
      softOf.set(sprite, copy);
    });
  }
  return { dpr, sprites, soft: (sprite) => softOf.get(sprite) ?? sprite };
}

export default function PetalFall({ level = 'full', startDelay = 0, go = true }) {
  const canvasRef = useRef(null);
  const [isPresent, safeToRemove] = usePresence();
  const started = useRef(false);
  const prepared = useRef(null);
  // `safeToRemove` changes identity between renders; the shower must not restart or stop for that.
  const latest = useRef({ level, safeToRemove, startDelay });
  useLayoutEffect(() => {
    latest.current = { level, safeToRemove, startDelay };
  });

  // Prepare during idle time while the curtain is closed.
  useEffect(() => {
    if (level === 'none') return undefined;
    const run = () => {
      prepared.current ??= prepare(window.innerWidth, window.innerHeight);
    };
    if (typeof window.requestIdleCallback === 'function') {
      const id = window.requestIdleCallback(run, { timeout: 1200 });
      return () => window.cancelIdleCallback(id);
    }
    const id = setTimeout(run, 300);
    return () => clearTimeout(id);
  }, [level]);

  useEffect(() => {
    if (isPresent || !go || started.current) return undefined;
    started.current = true;
    const { level: lvl, startDelay: delayS } = latest.current;
    const done = () => latest.current.safeToRemove?.();
    const canvas = canvasRef.current;
    if (!canvas || lvl === 'none' || typeof canvas.getContext !== 'function') {
      done();
      return undefined;
    }
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    const W = window.innerWidth;
    const H = window.innerHeight;
    const { dpr, sprites, soft } = prepared.current ?? prepare(W, H);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);

    const lite = lvl === 'lite';
    // Petals grow a little on large screens so the shower reads the same everywhere.
    const sizeScale = Math.min(Math.max(Math.min(W, H * 0.9) / 400, 0.9), 1.5);
    const widthFactor = Math.min(Math.max(W / 480, 0.75), 1.7);
    const petalCount = Math.round((lite ? 38 : 84) * widthFactor);
    const flowerCount = Math.round((lite ? 8 : 16) * widthFactor);

    const make = (kind, depth) => {
      const near = depth; // 0 far … 1 near
      const size = kind === 'petal' ? (rand(20, 34) + near * 20) * sizeScale : (rand(40, 56) + near * 24) * sizeScale;
      const duration = rand(1.7, 2.4) - near * 0.4;
      return {
        sprite: near > 0.86 ? soft(kind === 'petal' ? pick(sprites.petal) : pick(sprites[kind])) : kind === 'petal' ? pick(sprites.petal) : pick(sprites[kind]),
        size,
        x0: rand(-0.05, 1.05) * W,
        delay: rand(0, 0.8),
        duration,
        drift: rand(-40, 40),
        sway: rand(14, 42),
        swayFreq: rand(1.4, 2.8),
        phase: rand(0, Math.PI * 2),
        rot0: rand(0, Math.PI * 2),
        spin: rand(-2.4, 2.4),
        flip: rand(2, 5),
        flipPhase: rand(0, Math.PI * 2),
        alpha: 0.7 + near * 0.3,
        bob: rand(2, 7),
        flat: kind !== 'petal',
      };
    };
    const particles = [
      ...Array.from({ length: petalCount }, () => make('petal', Math.random())),
      ...Array.from({ length: flowerCount }, () => make(pick(FLOWER_KINDS), Math.random())),
    ].sort((a, b) => a.size - b.size);
    const total = Math.max(...particles.map((p) => p.delay + p.duration));

    let raf = 0;
    const start = performance.now() + delayS * 1000; // the shower begins as the curtain is drawn
    const frame = (now) => {
      const t = (now - start) / 1000;
      if (t < 0) {
        raf = requestAnimationFrame(frame);
        return;
      }
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      particles.forEach((p) => {
        const local = t - p.delay;
        if (local < 0 || local > p.duration) return;
        const k = local / p.duration; // 0 → 1 down the screen
        const y = -p.size + k * (H + p.size * 2) + Math.sin(local * p.swayFreq * 2 + p.phase) * p.bob;
        const x = p.x0 + p.drift * local + Math.sin(local * p.swayFreq + p.phase) * p.sway;
        const flipY = p.flat ? 1 : Math.max(0.18, Math.abs(Math.cos(p.flipPhase + local * p.flip)));
        const rot = p.rot0 + local * p.spin;
        const fadeIn = Math.min(local / 0.25, 1);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.globalAlpha = p.alpha * fadeIn;
        ctx.translate(x, y);
        ctx.rotate(rot);
        ctx.scale(1, flipY);
        ctx.drawImage(p.sprite, -p.size / 2, -p.size / 2, p.size, p.size);
      });
      if (t < total) raf = requestAnimationFrame(frame);
      else {
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        done();
      }
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [isPresent, go]);

  return <canvas ref={canvasRef} aria-hidden="true" className="pk-petalfall" />;
}
