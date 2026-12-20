import React from 'react';
import ReactDOM from 'react-dom/client';
import { App } from './App';
import './index.css';

declare global {
  interface Window {
    __ssRecoverAssets?: () => void;
  }
}

// Recover once if a mobile browser has a stale cached HTML referencing a missing hashed CSS/JS chunk after a deploy.
// Early <link>/<script> failures are caught in index.html before this module runs; vite:preloadError is caught here.
const RECOVERY_KEY = 'ss_asset_reload_once';

async function clearCachesAndReload(resetGuard = false): Promise<void> {
  try {
    if ('caches' in window) {
      const keys = await window.caches.keys();
      await Promise.all(keys.map((k) => window.caches.delete(k)));
    }
    if ('serviceWorker' in navigator) {
      const regs = await navigator.serviceWorker.getRegistrations();
      await Promise.all(regs.map((r) => r.unregister()));
    }
    if (resetGuard) {
      window.sessionStorage.removeItem(RECOVERY_KEY);
    }
  } catch {
    // Ignore cleanup errors and still reload
  }
  window.location.reload();
}

function recoverFromStaleAssets(): void {
  if (typeof window.__ssRecoverAssets === 'function') {
    window.__ssRecoverAssets();
    return;
  }
  try {
    if (window.sessionStorage.getItem(RECOVERY_KEY) === '1') return;
    window.sessionStorage.setItem(RECOVERY_KEY, '1');
  } catch {
    return;
  }
  void clearCachesAndReload();
}

window.addEventListener('vite:preloadError', (event) => {
  try {
    if (window.sessionStorage.getItem(RECOVERY_KEY) !== '1') {
      event.preventDefault();
      recoverFromStaleAssets();
    }
  } catch {
    // Allow error boundary to display the reload button
  }
});

class RootErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; message: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error?.message || 'Unexpected rendering error' };
  }

  componentDidCatch(error: Error) {
    console.error('SupplySarthi root error:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          style={{
            minHeight: '100dvh',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '24px',
            backgroundColor: '#F8FAFC',
            color: '#0F172A',
            fontFamily: 'system-ui, -apple-system, sans-serif',
            textAlign: 'center',
          }}
        >
          <h1 style={{ fontSize: '20px', fontWeight: 700, marginBottom: '8px' }}>
            Unable to load SupplySarthi
          </h1>
          <p style={{ fontSize: '13px', color: '#475569', maxWidth: '340px', marginBottom: '12px' }}>
            Your browser may have an outdated cached copy. Tap below to refresh safely.
          </p>
          <p
            style={{
              fontSize: '11px',
              color: '#B91C1C',
              backgroundColor: '#FEF2F2',
              border: '1px solid #FECACA',
              borderRadius: '8px',
              padding: '8px 12px',
              maxWidth: '360px',
              marginBottom: '16px',
              wordBreak: 'break-word',
            }}
          >
            {this.state.message}
          </p>
          <button
            type="button"
            onClick={() => void clearCachesAndReload(true)}
            style={{
              height: '44px',
              padding: '0 20px',
              borderRadius: '10px',
              border: 'none',
              backgroundColor: '#15803D',
              color: '#FFFFFF',
              fontSize: '14px',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            Clear Cache &amp; Reload
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <RootErrorBoundary>
      <App />
    </RootErrorBoundary>
  </React.StrictMode>
);
