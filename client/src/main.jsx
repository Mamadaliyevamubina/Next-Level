import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { AuthProvider } from './auth.jsx';
import { applyAppearance, savedAppearance } from './theme.js';
import App from './App.jsx';
import ErrorBoundary, { reloadOnceForNewVersion } from './components/ErrorBoundary.jsx';
import './styles.css';
import './site.css';
import './revise.css';
import './study.css';
import './fresh.css';

applyAppearance(savedAppearance());
// Vite fires this when a lazy chunk can't be loaded (usually: a new version was deployed while the tab was open).
window.addEventListener('vite:preloadError', (e) => { if (reloadOnceForNewVersion()) e.preventDefault(); });
window.__bootGuard?.(); // the app is starting: the "could not start" message in index.html is no longer needed

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <ErrorBoundary>
          <App />
        </ErrorBoundary>
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>,
);
