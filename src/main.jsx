import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

// Self-hosted fonts: only the weights and scripts the theme uses.
import '@fontsource/cinzel/latin-600.css';
import '@fontsource/great-vibes/latin-400.css';
import '@fontsource/cormorant-garamond/latin-500.css';
import '@fontsource/cormorant-garamond/latin-600.css';
import '@fontsource/cormorant-garamond/latin-600-italic.css';
import '@fontsource/tiro-devanagari-hindi/devanagari-400.css';

import './index.css';
import { applyThemeCssVariables } from './constants/theme';
import App from './ui/App';

// Sync every theme token to CSS custom properties before the first paint.
applyThemeCssVariables();

// Offline copy and instant reopening (built site only; see scripts/sw.template.js). Registered
// well after the page has loaded and the opening has played, so its background download of
// every page's artwork never competes with what the guest is looking at.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    setTimeout(() => navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => {}), 10000);
  });
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
