import { useEffect, useState } from 'react';

/**
 * An image to load: a URL, or `{ src, srcSet, sizes }` when there are 1x / 2x copies (the
 * browser then picks the one this screen needs, exactly as the page's <img> will).
 */
export function startImage(source) {
  const img = new Image();
  img.decoding = 'async';
  if (typeof source === 'string') {
    img.src = source;
  } else {
    // sizes and srcset before src, or the browser may start on the wrong copy.
    if (source.sizes) img.sizes = source.sizes;
    if (source.srcSet) img.srcset = source.srcSet;
    img.src = source.src;
  }
  return img;
}

// One line per image; srcset images as JSON, so the effect can rebuild them from the key alone.
const toKey = (source) => (typeof source === 'string' ? source : JSON.stringify(source));
const fromKey = (line) => (line.startsWith('{') ? JSON.parse(line) : line);

/** Pictures already fetched and decoded in this visit (keys as produced by toKey). */
const decoded = new Set();

function decodeImage(source) {
  return new Promise((resolve, reject) => {
    const img = startImage(source);
    const done = () =>
      (img.decode ? img.decode() : Promise.resolve())
        .catch(() => {})
        .then(() => {
          decoded.add(toKey(source));
          resolve();
        });
    if (img.complete && img.naturalWidth > 0) done();
    else {
      img.onload = done;
      img.onerror = reject;
    }
  });
}

/**
 * Fetches and decodes a picture ahead of time (a page the guest is about to reach), and
 * remembers it, so the page can show its finished artwork the moment it is built: no
 * blurred stand-in, no fade.
 */
export function decodeAhead(source) {
  if (decoded.has(toKey(source))) return Promise.resolve();
  return decodeImage(source).catch(() => {});
}

/**
 * True once every image in `sources` has loaded and decoded (immediately, when they all
 * were decoded ahead). Stays false if any fails,
 * so callers can keep showing a safe fallback (the flat artwork) instead of a gap.
 */
export function useImagesReady(sources) {
  const key = sources?.length ? sources.map(toKey).join('\n') : '';
  const [readyKey, setReadyKey] = useState(() => (key && key.split('\n').every((k) => decoded.has(k)) ? key : null));

  useEffect(() => {
    if (!key) return undefined;
    let cancelled = false;
    Promise.all(key.split('\n').map(fromKey).map(decodeImage))
      .then(() => !cancelled && setReadyKey(key))
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [key]);

  return key !== '' && readyKey === key;
}
