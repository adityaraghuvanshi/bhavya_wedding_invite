import { m } from 'motion/react';
import { textStyles } from '../../constants/theme';
import PatrikaArtwork from '../primitives/PatrikaArtwork';
import PatrikaTextZone from '../primitives/PatrikaTextZone';
import PatrikaText from '../primitives/PatrikaText';
import OrnamentDivider from '../primitives/OrnamentDivider';
import CoupleLogo from '../primitives/CoupleLogo';

/**
 * Last page: a warm closing invitation (Hindi heading) with “Groom weds Bride” and a
 * sign-off from both families.
 */
export default function ClosingPatrikaPage({ page, couple, reveal, flicker, showZones, priority, layoutZone, artworkPct, motionLevel, focus }) {
  const [first, second] = couple.order.map((who) => couple[who].name);

  return (
    <>
      <PatrikaArtwork src={page.image} alt={page.imageAlt} priority={priority} widthPct={artworkPct} preview={page.preview} focus={focus} layers={page.layers} motionLevel={motionLevel}>
        <CoupleLogo className="pk-welcome-logo--low" />
      </PatrikaArtwork>
      <PatrikaTextZone zone={layoutZone ?? page.textZone} revealVariants={reveal.container} showOutline={showZones} className="gap-[calc(var(--pk-s)*2.2)]">
        <m.h2 variants={reveal.item} data-page-heading tabIndex={-1} lang="hi" className="flex flex-col items-center rounded-lg px-2">
          <PatrikaText as="span" variant="eventTitleHindi">
            {page.titleDevanagari}
          </PatrikaText>
        </m.h2>

        <OrnamentDivider revealVariants={reveal.item} withDiyas flicker={flicker} />

        <PatrikaText variant="body" revealVariants={reveal.item}>
          {page.message}
        </PatrikaText>

        {/* Each name stays on one line; the pair wraps around the joiner if the screen is narrow. */}
        <PatrikaText variant="namesInline" revealVariants={reveal.item} className="flex flex-wrap items-baseline justify-center gap-x-[0.3em]">
          <span className="whitespace-nowrap">{first}</span>
          <span style={textStyles.weds}>{couple.joiner}</span>
          <span className="whitespace-nowrap">{second}</span>
        </PatrikaText>

        <PatrikaText variant="hint" revealVariants={reveal.item}>
          {page.signOff}
        </PatrikaText>
      </PatrikaTextZone>
    </>
  );
}
