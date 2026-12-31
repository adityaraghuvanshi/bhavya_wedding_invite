import { useEffect, useState } from 'react';
import { decodeAhead } from './useImagesReady';

const MIN_LOADER_MS = 2400; // long enough for the curtain loader's ring to be seen turning

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      const size = { width: img.naturalWidth, height: img.naturalHeight };
      (img.decode ? img.decode() : Promise.resolve()).catch(() => {}).then(() => resolve(size));
    };
    img.onerror = reject;
    img.src = src;
  });
}

/**
 * Waits for the first page's artwork (never longer than timeoutMs), and reports the
 * artwork's real aspect ratio so the frame matches it exactly: no stretching or cropping.
 */
export function usePatrikaLoader({ firstImage, fallbackAspectRatio, timeoutMs }) {
  const [ready, setReady] = useState(false);
  const [aspectRatio, setAspectRatio] = useState(fallbackAspectRatio);

  useEffect(() => {
    let cancelled = false;
    const startedAt = performance.now();
    const finish = () => {
      const wait = Math.max(0, MIN_LOADER_MS - (performance.now() - startedAt));
      setTimeout(() => !cancelled && setReady(true), wait);
    };
    const timeout = setTimeout(finish, timeoutMs);

    loadImage(firstImage)
      .then(({ width, height }) => {
        if (cancelled) return;
        if (width > 0 && height > 0) setAspectRatio(width / height);
        clearTimeout(timeout);
        finish();
      })
      .catch(() => {
        clearTimeout(timeout);
        if (!cancelled) finish();
      });

    return () => {
      cancelled = true;
      clearTimeout(timeout);
    };
  }, [firstImage, timeoutMs]);

  return { ready, aspectRatio };
}

/**
 * Warms the cache for the pages around the current one so swipes never wait.
 * Each entry is one page's image, or a list of them (artwork plus its motion layers); an
 * image is a URL or `{ src, srcSet, sizes }` (see startImage).
 */
export function usePreloadNeighbours(images, index) {
  useEffect(() => {
    // Two pages ahead (guests mostly go forward) and one back. Fetched and decoded ahead,
    // nearest first, so a page always arrives with its finished artwork.
    const neighbours = [images[index + 1], images[index - 1], images[index + 2]].filter(Boolean).flat();
    neighbours.reduce((chain, source) => chain.then(() => decodeAhead(source)), Promise.resolve());
  }, [images, index]);
}
