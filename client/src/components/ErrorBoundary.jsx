import { api } from '../lib/api.js';
import { forgetLogin } from '../lib/session.js';
import { Component } from 'react';

// After a new version is deployed the old page's lazy chunks no longer exist, so a tab left open from before
// fails to load the next page. One reload fetches the new version; the timestamp stops a reload loop when the
// real cause is the network being down.
const CHUNK_ERROR = /dynamically imported module|importing a module script failed|loading chunk|loading css chunk/i;
export function reloadOnceForNewVersion() {
  try {
    const last = Number(sessionStorage.getItem('nl-chunk-reload') || 0);
    if (Date.now() - last < 30000) return false;
    sessionStorage.setItem('nl-chunk-reload', String(Date.now()));
  } catch { /* storage blocked: reload anyway, once per page load below */ }
  window.location.reload();
  return true;
}

// Catches a crash in any page, so the visitor sees a message and a way out instead of a white screen.
export default class ErrorBoundary extends Component {
  state = { failed: false, stale: false };

  static getDerivedStateFromError(error) {
    return { failed: true, stale: CHUNK_ERROR.test(String(error?.message || error)) };
  }

  componentDidCatch(error, info) {
    console.error('Next Level crashed:', error, info?.componentStack);
    if (CHUNK_ERROR.test(String(error?.message || error))) reloadOnceForNewVersion();
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <main className="crash" role="alert" style={{ maxWidth: 520, margin: '12vh auto', padding: '0 20px', fontFamily: 'system-ui, sans-serif' }}>
        <h1>{this.state.stale ? 'Next Level was updated' : 'Something went wrong on this page'}</h1>
        <p>{this.state.stale
          ? 'A new version is available. Reload the page to get it; your answers are safe.'
          : 'Your answers are safe. Reload the page; if it happens again, tell your teacher which page you were on.'}</p>
        <p>
          <button type="button" onClick={() => window.location.reload()}>Reload the page</button>{' '}
          <button type="button" onClick={() => { api('/auth/logout', { method: 'POST', keepalive: true }).catch(() => {}); forgetLogin({ tellTabs: true }); window.location.assign('/login'); }}>Log out and start again</button>
        </p>
      </main>
    );
  }
}
