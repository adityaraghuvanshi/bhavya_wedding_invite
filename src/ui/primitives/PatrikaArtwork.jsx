import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useImagesReady } from '../../logic/useImagesReady';
import { layerImages, POP_KINDS } from '../../constants/artworkLayers';
import { swingName, tailSwayName } from '../../animations/generatedKeyframes';

/** One moving part of the artwork, placed by % of the page artwork. */
function ArtworkLayer({ item }) {
  const box = { left: `${item.left}%`, top: `${item.top}%`, width: `${item.width}%`, height: `${item.height}%` };

  if (POP_KINDS.has(item.kind)) {
    // Tilt (mouse parallax) › lift (pops off the page) › cast shadow + figure (slow 3D turn).
    return (
      <div
        className={`pk-pop pk-pop--${item.kind}`}
        style={{
          ...box,
          '--pk-pop-ox': `${item.originX ?? 50}%`,
          '--pk-pop-oy': `${item.originY ?? 100}%`,
          '--pk-pop-dur': `${item.duration}s`,
          '--pk-pop-delay': `${item.delay}s`,
          '--pk-pop-src': `url("${item.mask ?? item.src}")`,
        }}
      >
        <div className="pk-pop__lift">
          <img
            src={item.shadow ?? item.src}
            alt=""
            draggable={false}
            decoding="async"
            className={`pk-pop__shadow ${item.shadow ? 'pk-pop__shadow--baked' : ''}`}
            // A baked shadow is larger than its figure by the blur's margin.
            style={
              item.shadowMargin
                ? {
                    top: `-${item.shadowMargin.y}%`,
                    left: `-${item.shadowMargin.x}%`,
                    width: `${100 + 2 * item.shadowMargin.x}%`,
                    height: `${100 + 2 * item.shadowMargin.y}%`,
                  }
                : undefined
            }
          />
          <div className="pk-pop__body">
            <img src={item.src} alt="" draggable={false} decoding="async" className="pk-pop__figure" />
            <div className="pk-pop__sheen" />
            {/* A lamp's flames: a warm glow each, flickering out of step. */}
            {item.glows?.map(([x, y], i) => (
              <span key={i} className="pk-pop__glow" style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${-((i * 0.83) % 2.7).toFixed(2)}s` }} />
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <img
      src={item.src}
      alt=""
      draggable={false}
      decoding="async"
      className={`pk-sway pk-sway--${item.kind}`}
      style={{
        ...box,
        transformOrigin: `${item.originX}% ${item.originY}%`,
        '--pk-sway-amp': `${item.amp}deg`,
        '--pk-sway-name': item.kind === 'tail' ? tailSwayName(item.amp) : swingName(item.amp),
        '--pk-sway-dur': `${item.duration}s`,
      }}
    />
  );
}

/**
 * Full-bleed page artwork. On phones it covers the whole screen (trimming a little of the
 * decorative sides, see the frame's data-fit="cover"); elsewhere the page already has the
 * artwork's aspect ratio and it is shown whole. It is never distorted.
 * On landscape phones it occupies only the left `widthPct` of the page (text panel beside it).
 *
 * With `layers`, the flat artwork is replaced, once every layer image has loaded, by the
 * same picture in parts: a base with the moving parts painted out, the couples and peacocks
 * popped off the page in 3D, floating lotuses, and swaying lanterns / flowers / tails. Until
 * then (or if a layer fails to load) the flat artwork shows, which looks identical at rest.
 *
 * Until the picture has downloaded, `preview` (a tiny blurred copy, inlined) stands in for it,
 * so a page never appears empty; the picture then fades in over it.
 *
 * On phones the artwork is wider than the screen: `focus` (0 left … 0.5 centre … 1 right,
 * from logic/coverFocus) slides the crop so the couple is never cut off. On screens wider
 * than it (desktop cards, iPads) a little of its top and bottom is trimmed: `focusY` (0 keep
 * the top … 0.5 even … 1 keep the bottom) says where, for a figure at the very bottom.
 *
 * `children` are drawn over the artwork, in the same box (e.g. the Sangeet disco lights).
 *
 * With `paper` (a colour), the artwork is never cropped: it is shown whole on every screen,
 * on that colour, and its edges fade softly into it (for a design that reaches its edges).
 */
export default function PatrikaArtwork({ src, alt, priority = false, widthPct = 100, focus = 0.5, focusY = 0.5, preview = null, layers = null, motionLevel = 'full', paper = null, children = null }) {
  const ready = useImagesReady(layers ? layerImages(layers) : null);
  // Decoded ahead of time: the layers show at once, without fading in over the blurred preview.
  const [instant] = useState(ready);
  const flatRef = useRef(null);
  const [loaded, setLoaded] = useState(false);
  // With moving parts, the flat picture is only a fallback: showing it first and then
  // swapping in the layers makes the couple jump (its cut-out is drawn larger than the
  // painted one). The blurred preview stands in until the layers are ready; the flat
  // picture appears only if they take unusually long (or fail).
  const [giveUp, setGiveUp] = useState(false);
  useEffect(() => {
    if (!layers || ready) return undefined;
    const timer = setTimeout(() => setGiveUp(true), 4000);
    return () => clearTimeout(timer);
  }, [layers, ready]);
  const showFlat = !layers || (giveUp && !ready);

  // Already in the browser's cache (e.g. preloaded as a neighbour): no fade needed.
  useLayoutEffect(() => {
    const img = flatRef.current;
    if (img?.complete && img.naturalWidth > 0) setLoaded(true);
  }, []);

  return (
    <div
      className="pk-art pointer-events-none absolute top-0 left-0 h-full select-none"
      style={{ width: `${widthPct}%`, '--pk-focus': focus, '--pk-focus-y': focusY, ...(paper && { '--pk-art-paper': paper }) }}
      data-loaded={(loaded && showFlat) || undefined}
      data-layered={ready || undefined}
      data-whole={paper ? true : undefined}
    >
      {preview && <div aria-hidden="true" className="pk-art__preview" style={{ backgroundImage: `url("${preview}")` }} />}
      {/* Pages with moving parts describe their picture to screen readers from here. */}
      {!showFlat && <span role="img" aria-label={alt} className="sr-only" />}
      {showFlat && (
        <img
          ref={flatRef}
          src={src}
          alt={alt}
          draggable={false}
          decoding="async"
          fetchPriority={priority ? 'high' : 'auto'}
          className="pk-art__flat"
          onLoad={() => setLoaded(true)}
          onError={() => setLoaded(true)}
        />
      )}
      {layers && (
        <div aria-hidden="true" className="pk-art__box" data-ready={ready || undefined} data-instant={instant || undefined} data-motion={motionLevel} style={{ '--pk-art-ar': layers.aspect }}>
          {typeof layers.base === 'string' ? (
            <img src={layers.base} alt="" draggable={false} decoding="async" className="pk-art__base" />
          ) : (
            <img src={layers.base.src} srcSet={layers.base.srcSet} sizes={layers.base.sizes} alt="" draggable={false} decoding="async" className="pk-art__base" />
          )}
          {layers.items.map((item) => (
            <ArtworkLayer key={item.src} item={item} />
          ))}
          {paper && <div className="pk-art__fade" />}
        </div>
      )}
      {children}
    </div>
  );
}
