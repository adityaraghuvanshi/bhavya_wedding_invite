import ringArt from '../../assets/patrika/logo-ring-dark.webp';
import monogramArt from '../../assets/patrika/logo-monogram-dark.webp';

/** The couple's monogram; its outer ring turns clockwise and the lettering inside turns the other way. Drawn over the artwork (see PatrikaArtwork `children`). */
export default function CoupleLogo({ className = '' }) {
  return (
    <div aria-hidden="true" className={`pk-welcome-logo ${className}`}>
      <img src={ringArt} alt="" draggable={false} className="pk-welcome-logo__ring" />
      <img src={monogramArt} alt="" draggable={false} className="pk-welcome-logo__mono" />
    </div>
  );
}
