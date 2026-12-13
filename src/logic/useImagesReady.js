import { useEffect, useState } from 'react';

function decodeImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => (img.decode ? img.decode() : Promise.resolve()).catch(() => {}).then(resolve);
    img.onerror = reject;
    img.src = src;
  });
}

/**
 * True once every image in `sources` has loaded and decoded. Stays false if any fails,
 * so callers can keep showing a safe fallback (the flat artwork) instead of a gap.
 */
export function useImagesReady(sources) {
  const key = sources?.length ? sources.join('|') : '';
  const [readyKey, setReadyKey] = useState(null);

  useEffect(() => {
    if (!key) return undefined;
    let cancelled = false;
    Promise.all(key.split('|').map(decodeImage))
      .then(() => !cancelled && setReadyKey(key))
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [key]);

  return key !== '' && readyKey === key;
}
