import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const PUBLIC_DIR = 'public';
/** Fonts the first page needs straight away: names, जय जिनेन्द्र, welcome line, dates. */
const FIRST_PAGE_FONTS = [
  /^great-vibes-latin-400-normal-.*\.woff2$/,
  /^tiro-devanagari-hindi-devanagari-400-normal-.*\.woff2$/,
  /^cormorant-garamond-latin-600-italic-.*\.woff2$/,
  /^cinzel-latin-600-normal-.*\.woff2$/,
];
/** Seen first: the curtain loader (fetched at top priority), then the welcome page's layers. */
const CURTAIN_ART = [/\/curtain\/panel\.webp$/, /\/curtain\/valance-(left|mid|right)\.webp$/, /\/loader-(ring|monogram)\.webp$/];
const FIRST_PAGE = 'page-01-welcome';
const LAYERS = JSON.parse(readFileSync('src/assets/patrika/layers/layers.json', 'utf8'));
const MOTION_LIB = /node_modules[\\/](motion|motion-dom|motion-utils|framer-motion)[\\/]/;
const MOTION_FEATURES = /[\\/](features|gestures)[\\/]|features-animation/;

const baseName = (fileName) => fileName.split('/').pop();
const isAudio = (name) => /\.(mp3|m4a|ogg|wav)$/i.test(name);
const isArtwork = (name) => /\.(jpe?g|png|webp)$/i.test(name) && !name.startsWith('icons/');

function listPublicFiles(dir = PUBLIC_DIR) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    return entry.isDirectory() ? listPublicFiles(path) : [relative(PUBLIC_DIR, path).replaceAll('\\', '/')];
  });
}

/**
 * Smooth first load and offline use (build only):
 *  - preloads the curtain loader, the welcome page's layers and its fonts from index.html, so the browser fetches
 *    them before the app's code has even run;
 *  - writes dist/sw.js (from scripts/sw.template.js) with the list of every built file.
 */
function patrikaOffline() {
  let base = '/';
  return {
    name: 'patrika-offline',
    apply: 'build',
    configResolved(config) {
      base = config.base;
    },
    transformIndexHtml: {
      order: 'post',
      handler(html, ctx) {
        if (!ctx.bundle) return html;
        const assets = Object.values(ctx.bundle).filter((item) => item.type === 'asset');
        const find = (test) => assets.find((item) => (item.originalFileNames ?? []).some(test));
        const curtain = CURTAIN_ART.flatMap((re) => assets.filter((item) => (item.originalFileNames ?? []).some((n) => re.test(n))));
        const entry = LAYERS[FIRST_PAGE];
        const baseArt = find((n) => n.endsWith(`/layers/${entry.base}`));
        const hiresArt = find((n) => n.endsWith(`/layers/${entry.base.replace(/\.jpg$/, '@2x.webp')}`));
        const layerArt = entry.layers.map((layer) => find((n) => n.endsWith(`/layers/${layer.src}`))).filter(Boolean);
        const fonts = assets.filter((item) => FIRST_PAGE_FONTS.some((re) => re.test(baseName(item.fileName))));
        const image = (item, extra = {}) => ({ tag: 'link', attrs: { rel: 'preload', as: 'image', href: base + item.fileName, ...extra }, injectTo: 'head' });
        return [
          ...curtain.map((item) => image(item, { fetchpriority: 'high' })),
          // The welcome page's background: the browser picks the 1x or 2x copy, as the page will.
          ...(baseArt
            ? [image(baseArt, { fetchpriority: 'low', ...(hiresArt ? { imagesrcset: `${base + baseArt.fileName} ${entry.width}w, ${base + hiresArt.fileName} ${entry.width * 2}w`, imagesizes: 'min(100vw, 64vh)' } : {}) })]
            : []),
          // Needed only once the curtain opens: fetched right away, but after the curtain.
          ...layerArt.map((item) => image(item, { fetchpriority: 'low' })),
          ...fonts.map((font) => ({
            tag: 'link',
            attrs: { rel: 'preload', as: 'font', type: 'font/woff2', href: base + font.fileName, crossorigin: '', fetchpriority: 'low' },
            injectTo: 'head',
          })),
        ];
      },
    },
    generateBundle: {
      order: 'post',
      handler(_options, bundle) {
        const built = Object.keys(bundle).filter((name) => !isAudio(name) && !name.endsWith('.woff') && name !== 'sw.js');
        const files = [...new Set([...built, ...listPublicFiles().filter((name) => name !== '_headers')])].sort();
        const shell = ['./', ...files.filter((name) => name !== 'index.html' && !isArtwork(name))];
        // 2x copies are only for sharp screens: cached as they are viewed, never fetched ahead.
        const artwork = files.filter((name) => isArtwork(name) && !name.includes('@2x'));
        const version = createHash('sha256').update(files.join('\n')).digest('hex').slice(0, 10);
        const source = readFileSync('scripts/sw.template.js', 'utf8')
          .replace('__VERSION__', version)
          .replace('__SHELL__', JSON.stringify(shell))
          .replace('__ARTWORK__', JSON.stringify(artwork));
        this.emitFile({ type: 'asset', fileName: 'sw.js', source });
      },
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), patrikaOffline()],
  build: {
    // Keep the patrika artwork as real files (never base64-inlined) so it can be cached.
    assetsInlineLimit: 0,
    rolldownOptions: {
      output: {
        // React in its own file: it never changes between deploys, so returning guests keep
        // it cached when only the wedding details are updated.
        advancedChunks: {
          groups: [
            { name: 'react', test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/ },
            // The motion library too, except its animation features: those stay in their own
            // file, loaded after the first paint (see animations/motionFeatures.js).
            { name: 'motion', test: (id) => MOTION_LIB.test(id) && !MOTION_FEATURES.test(id) },
          ],
        },
      },
    },
  },
});
