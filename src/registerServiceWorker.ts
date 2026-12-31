import { reloadOnUpdate } from './reloadOnUpdate';

// Registers the build-generated service worker (see pwa/) for offline use.
// Production only: the dev server has no sw.js and must never serve stale code.
export function registerServiceWorker() {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  // A deployment found on this launch replaces the page at once, unless the user has started typing.
  reloadOnUpdate({ serviceWorker: navigator.serviceWorker, reload: () => window.location.reload() });
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register(`${import.meta.env.BASE_URL}sw.js`, {
        scope: import.meta.env.BASE_URL,
      })
      .then((registration) => {
        // An iOS home-screen app often resumes instead of relaunching; check for
        // a new deployment whenever it comes back to the foreground.
        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState === 'visible') registration.update().catch(() => {});
        });
      })
      .catch(() => {});
  });
}
