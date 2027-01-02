import { AnimatePresence, LazyMotion, MotionConfig } from 'motion/react';
import { usePatrika } from '../logic/usePatrika';
import { lazyMotionProps, motionConfigProps } from '../animations/motionConfig';
import PatrikaDeck from './PatrikaDeck';
import PatrikaLoader from './primitives/PatrikaLoader';

/** Top-level composition: motion setup, landmarks, the patrika deck and the loader. */
export default function App() {
  const patrika = usePatrika();
  const { loader, perf, setIntroDone, setCurtainOpen } = patrika;

  return (
    <LazyMotion {...lazyMotionProps}>
      <MotionConfig {...motionConfigProps}>
        <main aria-busy={!loader.ready}>
          <PatrikaDeck patrika={patrika} />
        </main>
        <AnimatePresence onExitComplete={() => setIntroDone(true)}>
          {!loader.ready && <PatrikaLoader key="loader" level={perf.motionLevel} onOpen={() => setCurtainOpen(true)} />}
        </AnimatePresence>
      </MotionConfig>
    </LazyMotion>
  );
}
