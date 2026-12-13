import { AnimatePresence, LazyMotion, MotionConfig } from 'motion/react';
import { usePatrika } from '../logic/usePatrika';
import { getAmbient, lazyMotionProps, motionConfigProps } from '../animations/motionConfig';
import PatrikaDeck from './PatrikaDeck';
import PatrikaLoader from './primitives/PatrikaLoader';

/** Top-level composition: motion setup, landmarks, the patrika deck and the loader. */
export default function App() {
  const patrika = usePatrika();
  const { loader, invocation, perf } = patrika;

  return (
    <LazyMotion {...lazyMotionProps}>
      <MotionConfig {...motionConfigProps}>
        <a href="#patrika-nav" className="pk-skip-link">
          Skip to page navigation
        </a>
        <main aria-busy={!loader.ready}>
          <PatrikaDeck patrika={patrika} />
        </main>
        <AnimatePresence>
          {!loader.ready && <PatrikaLoader key="loader" invocation={invocation} flicker={getAmbient(perf.motionLevel).diyaFlicker} />}
        </AnimatePresence>
      </MotionConfig>
    </LazyMotion>
  );
}
