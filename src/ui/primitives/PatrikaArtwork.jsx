import { useImagesReady } from '../../logic/useImagesReady';
import { layerImages, POP_KINDS } from '../../constants/artworkLayers';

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
          '--pk-pop-src': `url("${item.src}")`,
        }}
      >
        <div className="pk-pop__lift">
          <img src={item.src} alt="" draggable={false} decoding="async" className="pk-pop__shadow" />
          <div className="pk-pop__body">
            <img src={item.src} alt="" draggable={false} decoding="async" className="pk-pop__figure" />
            <div className="pk-pop__sheen" />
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
 * `children` are drawn over the artwork, in the same box (e.g. the Sangeet disco lights).
 */
export default function PatrikaArtwork({ src, alt, priority = false, widthPct = 100, layers = null, motionLevel = 'full', children = null }) {
  const ready = useImagesReady(layers ? layerImages(layers) : null);

  return (
    <div className="pk-art pointer-events-none absolute top-0 left-0 h-full select-none" style={{ width: `${widthPct}%` }}>
      <img
        src={src}
        alt={alt}
        draggable={false}
        decoding="async"
        fetchPriority={priority ? 'high' : 'auto'}
        className="pk-art__flat"
      />
      {layers && (
        <div aria-hidden="true" className="pk-art__box" data-ready={ready || undefined} data-motion={motionLevel} style={{ '--pk-art-ar': layers.aspect }}>
          <img src={layers.base} alt="" draggable={false} decoding="async" className="pk-art__base" />
          {layers.items.map((item) => (
            <ArtworkLayer key={item.src} item={item} />
          ))}
        </div>
      )}
      {children}
    </div>
  );
}
