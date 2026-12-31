/** How long after launch a new deployment may still replace the page. */
const JUST_LAUNCHED_MS = 10_000;

interface Options {
  serviceWorker: EventTarget & { controller: unknown };
  reload: () => void;
  now?: () => number;
}

/**
 * The new service worker takes over as soon as it installs (skipWaiting +
 * clients.claim), but the page still runs the old code. Reload into the new
 * version when that happens right after launch and the user has not touched a
 * form yet; otherwise keep the page, and the new version shows on the next launch.
 */
export function reloadOnUpdate({ serviceWorker, reload, now = Date.now }: Options) {
  // No controller yet: this is the first install, and the page is already current.
  if (!serviceWorker.controller) return;
  const launchedAt = now();
  let formTouched = false;
  const touch = () => (formTouched = true);
  document.addEventListener('input', touch, true);
  document.addEventListener('change', touch, true);
  serviceWorker.addEventListener('controllerchange', () => {
    if (!formTouched && now() - launchedAt <= JUST_LAUNCHED_MS) reload();
  });
}
