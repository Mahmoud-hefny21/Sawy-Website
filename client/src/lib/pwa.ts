import { useEffect, useState } from 'react';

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

type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }> };
let deferred: InstallEvent | null = null;
const listeners = new Set<() => void>();
if (typeof window !== 'undefined') {
  addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferred = e as InstallEvent; listeners.forEach((l) => l()); });
  addEventListener('appinstalled', () => { deferred = null; listeners.forEach((l) => l()); });
}

/** True when the browser offers installation (Chrome, Edge, Android). iOS uses Share → Add to Home Screen. */
export function useInstallPrompt() {
  const [canInstall, setCanInstall] = useState(!!deferred);
  useEffect(() => { const l = () => setCanInstall(!!deferred); listeners.add(l); return () => { listeners.delete(l); }; }, []);
  const install = async () => {
    if (!deferred) return;
    await deferred.prompt();
    await deferred.userChoice;
    deferred = null; setCanInstall(false);
  };
  return { canInstall, install };
}
