import { useImagesReady } from '../../logic/useImagesReady';
import { layerImages } from '../../constants/artworkLayers';

/** One moving part of the artwork, placed by % of the page artwork. */
function ArtworkLayer({ item }) {
  const box = { left: `${item.left}%`, top: `${item.top}%`, width: `${item.width}%`, height: `${item.height}%` };

  if (item.kind === 'couple') {
    // Tilt (mouse parallax) › lift (pops off the page) › cast shadow + figure (gentle sway).
    return (
      <div className="pk-pop" style={box}>
        <div className="pk-pop__lift">
          <img src={item.src} alt="" draggable={false} decoding="async" className="pk-pop__shadow" />
          <img src={item.src} alt="" draggable={false} decoding="async" className="pk-pop__figure" />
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
 * Full-bleed page artwork. The frame already matches the artwork's aspect ratio, and
 * object-contain guarantees it is never cropped or distorted if one image differs.
 * On landscape phones it occupies only the left `widthPct` of the page (text panel beside it).
 *
 * With `layers`, the flat artwork is replaced, once every layer image has loaded, by the
 * same picture in parts: a base with the moving parts painted out, the couple popped off
 * the page in 3D, and swaying lanterns / peacock tails. Until then (or if a layer fails to
 * load) the flat artwork shows, which looks identical at rest.
 */
export default function PatrikaArtwork({ src, alt, priority = false, widthPct = 100, layers = null, motionLevel = 'full' }) {
  const ready = useImagesReady(layers ? layerImages(layers) : null);

  return (
    <div className="pk-art pointer-events-none absolute top-0 left-0 h-full select-none" style={{ width: `${widthPct}%` }}>
      <img
        src={src}
        alt={alt}
        draggable={false}
        decoding="async"
        fetchPriority={priority ? 'high' : 'auto'}
        className="absolute inset-0 h-full w-full object-contain"
      />
      {layers && (
        <div aria-hidden="true" className="pk-art__box" data-ready={ready || undefined} data-motion={motionLevel} style={{ '--pk-art-ar': layers.aspect }}>
          <img src={layers.base} alt="" draggable={false} decoding="async" className="pk-art__base" />
          {layers.items.map((item) => (
            <ArtworkLayer key={item.src} item={item} />
          ))}
        </div>
      )}
    </div>
  );
}
