/** Registers the service worker (production builds only) and keeps it up to date. */
export function registerServiceWorker() {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' }).then((reg) => {
      // Look for a new deploy whenever the app comes back to the foreground
      document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') reg.update().catch(() => {}); });
    }).catch((err) => console.warn('[pwa] service worker not registered', err));
  });
  // A new worker took over: reload once to show the new version. Not on the first install, and never
  // in the dashboard, where a reload would throw away unsaved edits.
  let hadController = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (hadController && !location.pathname.startsWith('/admin')) location.reload();
    hadController = true;
  });
}

// No install banner over the page; the browser menu can still install the site
addEventListener('beforeinstallprompt', (e) => e.preventDefault());
