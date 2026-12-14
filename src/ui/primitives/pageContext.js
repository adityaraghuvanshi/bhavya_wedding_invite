import { createContext } from 'react';

/**
 * Whether the page's words are shown (true) or waiting, hidden, to rise in when the page is
 * turned to (false). Provided by each deck page and read by its PatrikaTextZone only, so
 * turning a page re-renders that one small component, never the whole page.
 */
export const PageShownContext = createContext(true);
