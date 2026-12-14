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
const FIRST_PAGE_ART = 'page-01-welcome.jpg';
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
 *  - preloads the welcome artwork and its fonts from index.html, so the browser fetches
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
        const art = assets.find((item) => (item.originalFileNames ?? []).some((name) => name.endsWith(`/${FIRST_PAGE_ART}`)));
        const fonts = assets.filter((item) => FIRST_PAGE_FONTS.some((re) => re.test(baseName(item.fileName))));
        return [
          ...(art ? [{ tag: 'link', attrs: { rel: 'preload', as: 'image', href: base + art.fileName, fetchpriority: 'high' }, injectTo: 'head' }] : []),
          ...fonts.map((font) => ({
            tag: 'link',
            attrs: { rel: 'preload', as: 'font', type: 'font/woff2', href: base + font.fileName, crossorigin: '' },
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
