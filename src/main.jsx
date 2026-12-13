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

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
