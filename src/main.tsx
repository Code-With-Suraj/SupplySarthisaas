import React from 'react';
import ReactDOM from 'react-dom/client';
import { App } from './App';
import './index.css';

// Recover once if a mobile browser has a stale cached HTML referencing a missing hashed CSS/JS chunk after a deploy
const RECOVERY_KEY = 'ss_asset_reload_once';

function recoverFromStaleAssets() {
  try {
    if (window.sessionStorage.getItem(RECOVERY_KEY) === '1') return;
    window.sessionStorage.setItem(RECOVERY_KEY, '1');
  } catch {
    return;
  }

  const cleanupAndReload = async () => {
    try {
      if ('caches' in window) {
        const keys = await window.caches.keys();
        await Promise.all(keys.map((k) => window.caches.delete(k)));
      }
      if ('serviceWorker' in navigator) {
        const regs = await navigator.serviceWorker.getRegistrations();
        await Promise.all(regs.map((r) => r.unregister()));
      }
    } catch {
      // Ignore cleanup errors and still reload
    }
    window.location.reload();
  };

  void cleanupAndReload();
}

window.addEventListener('vite:preloadError', (event) => {
  event.preventDefault();
  recoverFromStaleAssets();
});

window.addEventListener(
  'error',
  (event) => {
    const target = event.target as HTMLElement | null;
    if (target && target.tagName === 'LINK') {
      const link = target as HTMLLinkElement;
      if (link.rel === 'stylesheet' && link.href.includes('/assets/')) {
        recoverFromStaleAssets();
      }
    }
  },
  true
);

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
