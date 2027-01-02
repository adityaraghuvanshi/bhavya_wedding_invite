import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Background music: tries to start on its own, and where the browser refuses sound before
 * the guest has touched the page, starts on their first touch instead. It comes in quickly
 * (audible at once, then a short swell), pauses while the tab is hidden, and degrades
 * quietly when the file is missing, unsupported or fails to load.
 *
 * status: 'ready' | 'playing' | 'paused' | 'blocked' | 'unavailable'
 */
const MIME_BY_EXTENSION = { mp3: 'audio/mpeg', m4a: 'audio/mp4', ogg: 'audio/ogg', wav: 'audio/wav' };
const EXTENSION_PREFERENCE = ['mp3', 'm4a', 'ogg', 'wav'];

const extensionOf = (path) => path.split('.').pop().toLowerCase();

/** Picks the best playable file from an import.meta.glob map: preferred name first, then by format. */
export function resolveAudioSource(sources = {}, preferredName = '') {
  const probe = typeof Audio === 'undefined' ? null : new Audio();
  const playable = Object.entries(sources).filter(([path]) => {
    const mime = MIME_BY_EXTENSION[extensionOf(path)];
    return mime && (!probe || probe.canPlayType(mime) !== '');
  });
  if (!playable.length) return null;
  const rank = ([path]) =>
    (path.includes(`/${preferredName}.`) ? 0 : 10) + EXTENSION_PREFERENCE.indexOf(extensionOf(path));
  playable.sort((a, b) => rank(a) - rank(b));
  return playable[0][1];
}

/** Starting volume, as a share of the full volume: the music is heard straight away. */
const START_SHARE = 0.6;

export function useAudioPlayer({ sources, preferredName, volume = 0.35, fadeInMs = 700, loop = true }) {
  const [src] = useState(() => resolveAudioSource(sources, preferredName));
  const [status, setStatus] = useState(src ? 'ready' : 'unavailable');
  const audioRef = useRef(null);
  const fadeFrame = useRef(0);
  const wantsPlay = useRef(false); //   the listener's intent, survives tab switches
  const userOptedOut = useRef(false); // they paused it themselves: never auto-start again
  const attempt = useRef(0); //          only the latest play() may report back

  const fadeTo = useCallback((target, durationMs, onDone) => {
    const audio = audioRef.current;
    if (!audio) return;
    cancelAnimationFrame(fadeFrame.current);
    const from = audio.volume;
    const start = performance.now();
    const tick = (now) => {
      const t = durationMs > 0 ? Math.min((now - start) / durationMs, 1) : 1;
      audio.volume = from + (target - from) * t;
      if (t < 1) fadeFrame.current = requestAnimationFrame(tick);
      else onDone?.();
    };
    fadeFrame.current = requestAnimationFrame(tick);
  }, []);

  const ensureAudio = useCallback(() => {
    if (audioRef.current || !src) return audioRef.current;
    const audio = new Audio();
    // Streamed when it plays, never downloaded ahead: the 2.5 MB of music must not compete
    // with the curtain and the first page on a slow connection.
    audio.preload = 'metadata';
    audio.loop = loop;
    audio.volume = 0;
    audio.addEventListener('error', () => {
      wantsPlay.current = false;
      setStatus('unavailable');
    });
    audio.src = src;
    audioRef.current = audio;
    return audio;
  }, [src, loop]);

  const play = useCallback(async () => {
    const audio = ensureAudio();
    if (!audio) return;
    const mine = ++attempt.current;
    wantsPlay.current = true;
    userOptedOut.current = false;
    // Audible from the first moment (a busy phone may be slow to run the swell after it);
    // iPhones ignore volume and simply play at the phone's own volume.
    if (audio.volume < volume * START_SHARE) audio.volume = volume * START_SHARE;
    // audio.play() is called right here, inside the guest's tap (not after an await), which
    // is what lets phones allow the sound.
    const starting = audio.play();
    try {
      await starting;
      if (mine !== attempt.current) return;
      setStatus('playing');
      fadeTo(volume, fadeInMs); // then a short swell up to full volume
    } catch (error) {
      if (mine !== attempt.current) return;
      wantsPlay.current = false;
      if (error?.name === 'NotAllowedError') setStatus('blocked');
      else if (error?.name !== 'AbortError') setStatus('unavailable');
    }
  }, [ensureAudio, fadeTo, volume, fadeInMs]);

  const pause = useCallback(() => {
    attempt.current += 1;
    wantsPlay.current = false;
    userOptedOut.current = true;
    setStatus((s) => (s === 'unavailable' ? s : 'paused'));
    fadeTo(0, 350, () => audioRef.current?.pause());
  }, [fadeTo]);

  const toggle = useCallback(() => {
    if (wantsPlay.current) pause();
    else play();
  }, [play, pause]);

  /** Starts the music unless the guest has turned it off, or it is already playing. A play()
   * still waiting for the browser's answer (an attempt before any touch) does not count:
   * the guest's touch tries again, and that one is allowed. */
  const startIfWelcome = useCallback(() => {
    if (userOptedOut.current) return;
    // A refused play() leaves the element paused; one that is allowed (even if still
    // loading) un-pauses it straight away.
    if (audioRef.current && !audioRef.current.paused) return;
    play();
  }, [play]);

  // Pause while the tab is hidden; resume afterwards if it was playing.
  useEffect(() => {
    const onVisibility = () => {
      const audio = audioRef.current;
      if (!audio) return;
      if (document.hidden) audio.pause();
      else if (wantsPlay.current) audio.play().catch(() => {});
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  // Release the element on unmount.
  useEffect(
    () => () => {
      cancelAnimationFrame(fadeFrame.current);
      const audio = audioRef.current;
      if (audio) {
        audio.pause();
        audio.removeAttribute('src');
        audio.load();
      }
      audioRef.current = null;
    },
    [],
  );

  return {
    status,
    isAvailable: status !== 'unavailable',
    isPlaying: status === 'playing',
    isBlocked: status === 'blocked',
    play,
    pause,
    toggle,
    startIfWelcome,
  };
}
