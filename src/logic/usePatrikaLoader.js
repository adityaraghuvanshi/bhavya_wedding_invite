import { useEffect, useState } from 'react';
import { decodeAhead } from './useImagesReady';

const MIN_LOADER_MS = 600; // the curtain itself holds its closed moment (see PatrikaLoader)

function measure(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => resolve({ width: img.naturalWidth, height: img.naturalHeight });
    img.onerror = reject;
    img.src = src;
  });
}

/**
 * Waits for exactly what the first page shows (its layers, or its flat picture on weak
 * devices) to be fetched and decoded, never longer than timeoutMs, and reports the
 * artwork's aspect ratio so the frame matches it exactly: no stretching or cropping.
 * The ratio is known in advance for layered pages; a flat picture is measured.
 */
export function usePatrikaLoader({ firstImages, knownAspect, fallbackAspectRatio, timeoutMs }) {
  const [ready, setReady] = useState(false);
  const [aspectRatio, setAspectRatio] = useState(knownAspect ?? fallbackAspectRatio);
  const [images] = useState(firstImages);

  useEffect(() => {
    let cancelled = false;
    const startedAt = performance.now();
    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      const wait = Math.max(0, MIN_LOADER_MS - (performance.now() - startedAt));
      setTimeout(() => !cancelled && setReady(true), wait);
    };
    const timeout = setTimeout(finish, timeoutMs);
    const sizing = knownAspect
      ? Promise.resolve()
      : measure(typeof images[0] === 'string' ? images[0] : images[0].src).then(({ width, height }) => {
          if (!cancelled && width > 0 && height > 0) setAspectRatio(width / height);
        }, () => {});
    Promise.all([sizing, ...images.map(decodeAhead)]).then(() => {
      clearTimeout(timeout);
      if (!cancelled) finish();
    });

    return () => {
      cancelled = true;
      clearTimeout(timeout);
    };
  }, [images, knownAspect, timeoutMs]);

  return { ready, aspectRatio };
}

/**
 * Warms the cache for the pages around the current one so swipes never wait.
 * Each entry is one page's image, or a list of them (artwork plus its motion layers); an
 * image is a URL or `{ src, srcSet, sizes }` (see startImage).
 */
export function usePreloadNeighbours(images, index, enabled = true) {
  useEffect(() => {
    if (!enabled) return;
    // Two pages ahead (guests mostly go forward) and one back. Fetched and decoded ahead,
    // nearest first, so a page always arrives with its finished artwork.
    const neighbours = [images[index + 1], images[index - 1], images[index + 2]].filter(Boolean).flat();
    neighbours.reduce((chain, source) => chain.then(() => decodeAhead(source)), Promise.resolve());
  }, [images, index, enabled]);
}
