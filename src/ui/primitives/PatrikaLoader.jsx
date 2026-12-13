import { m } from 'motion/react';
import { motifSizes, textStyles } from '../../constants/theme';
import { loaderVariants } from '../../animations/motifVariants';
import DiyaMotif from './DiyaMotif';

/** Brief, gentle loading veil while the first page's artwork arrives. */
export default function PatrikaLoader({ invocation, flicker }) {
  return (
    <m.div className="pk-loader" variants={loaderVariants} initial="visible" animate="visible" exit="exit">
      <DiyaMotif size={motifSizes.diyaLoader} flicker={flicker} />
      <p lang={invocation.lang} style={textStyles.invocationDevanagari}>
        {invocation.devanagari}
      </p>
      <p role="status" style={textStyles.loader}>
        Preparing your patrika…
      </p>
    </m.div>
  );
}
