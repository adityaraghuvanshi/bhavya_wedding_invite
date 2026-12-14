/**
 * The Sangeet disco lights are code-split: only one page uses them, so their code is
 * fetched when that page is next door (see PatrikaDeck), never on the first load.
 */
export const loadDiscoLights = () => import('./DiscoLights');
