import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { AuthProvider } from './lib/auth.jsx';
import AskHost from './components/Ask.jsx';
import CalculatorHost from './components/Calculator.jsx';
import { applyAppearance, savedAppearance } from './lib/theme.js';
import App from './App.jsx';
import ConfirmPassword from './components/ConfirmPassword.jsx';
import ErrorBoundary, { reloadOnceForNewVersion } from './components/ErrorBoundary.jsx';
// The order matters: theme.css sets the final look, so it comes last.
import './styles/base.css';
import './styles/visitor.css';
import './styles/learn.css';
import './styles/study.css';
import './styles/draw.css';
import './styles/theme.css';
import './styles/home.css';
import './styles/profile.css';
import './styles/quiz.css';
import './styles/calculator.css';
import './styles/stats.css';

// Another website must not show Next Level inside itself, under its own buttons, to catch clicks and passwords.
if (window.top !== window.self) {
  document.body.textContent = 'Open Next Level at next-level.uz';
  throw new Error('Next Level does not run inside another page');
}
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
          <ConfirmPassword />
          <AskHost />
          <CalculatorHost />
        </ErrorBoundary>
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>,
);
