import { lazy, Suspense } from 'react';
import { loadDiscoLights } from './discoLightsLoader';

const DiscoLights = lazy(loadDiscoLights);

/** DiscoLights, loaded on demand; nothing shows for the moment it may still be arriving. */
export default function LazyDiscoLights(props) {
  return (
    <Suspense fallback={null}>
      <DiscoLights {...props} />
    </Suspense>
  );
}
