// @vitest-environment node
import { runInNewContext } from 'node:vm';
import { createServiceWorker } from './serviceWorker';

const ORIGIN = 'https://example.github.io';
const BASE = '/kilometrage/';

/** A minimal stand-in for the browser's service worker global scope. */
function bootServiceWorker(source: string, opts: { online: boolean; caches?: FakeCaches }) {
  const listeners: Record<string, (event: unknown) => void> = {};
  const caches = opts.caches ?? new FakeCaches();
  const network = { online: opts.online, requests: [] as string[] };
  const self = {
    location: { origin: ORIGIN },
    addEventListener: (type: string, fn: (event: unknown) => void) => (listeners[type] = fn),
    skipWaiting: () => Promise.resolve(),
    clients: { claim: () => Promise.resolve() },
  };
  const fetch = async (input: string | Request) => {
    const url = new URL(typeof input === 'string' ? input : input.url, ORIGIN).href;
    network.requests.push(url);
    if (!network.online) throw new TypeError('Failed to fetch');
    return new Response(`network:${url}`);
  };
  runInNewContext(source, {
    self,
    caches,
    fetch,
    URL,
    Response,
    Request,
    Promise,
  });

  async function dispatch(type: string, extra: object = {}) {
    let pending: Promise<unknown> = Promise.resolve();
    let response: Promise<Response> | undefined;
    listeners[type]?.({
      ...extra,
      waitUntil: (p: Promise<unknown>) => (pending = p),
      respondWith: (r: Promise<Response>) => (response = r),
    });
    await pending;
    return response;
  }

  return {
    caches,
    network,
    install: () => dispatch('install'),
    activate: () => dispatch('activate'),
    fetch: (path: string, mode: RequestMode = 'no-cors') => {
      const request = { url: new URL(path, ORIGIN).href, method: 'GET', mode };
      return dispatch('fetch', { request });
    },
  };
}

class FakeCaches {
  stores = new Map<string, Map<string, Response>>();
  async open(name: string) {
    const store = this.stores.get(name) ?? new Map<string, Response>();
    this.stores.set(name, store);
    return {
      addAll: async (urls: string[]) => {
        for (const u of urls) store.set(new URL(u, ORIGIN).href, new Response(`cached:${u}`));
      },
      match: async (req: string | { url: string }) =>
        store.get(new URL(typeof req === 'string' ? req : req.url, ORIGIN).href)?.clone(),
    };
  }
  async keys() {
    return [...this.stores.keys()];
  }
  async delete(name: string) {
    return this.stores.delete(name);
  }
}

const FILES = [
  'index.html',
  'assets/index-abc123.js',
  'assets/index-def456.css',
  'icons/icon-192.png',
];

describe('service worker', () => {
  it('precaches the app shell and every built file on install', async () => {
    const sw = bootServiceWorker(createServiceWorker({ base: BASE, files: FILES }), {
      online: true,
    });
    await sw.install();

    const cached = [...sw.caches.stores.values()].flatMap((s) => [...s.keys()]);
    expect(cached).toEqual(
      expect.arrayContaining([
        `${ORIGIN}/kilometrage/`,
        `${ORIGIN}/kilometrage/assets/index-abc123.js`,
        `${ORIGIN}/kilometrage/assets/index-def456.css`,
        `${ORIGIN}/kilometrage/icons/icon-192.png`,
      ]),
    );
  });

  it('serves the app offline after install', async () => {
    const caches = new FakeCaches();
    const source = createServiceWorker({ base: BASE, files: FILES });
    await bootServiceWorker(source, { online: true, caches }).install();

    const offline = bootServiceWorker(source, { online: false, caches });
    const page = await offline.fetch('/kilometrage/', 'navigate');
    const script = await offline.fetch('/kilometrage/assets/index-abc123.js');

    expect(await page!.text()).toBe('cached:/kilometrage/');
    expect(await script!.text()).toBe('cached:/kilometrage/assets/index-abc123.js');
  });

  it('serves any in-scope navigation from the cached shell', async () => {
    const caches = new FakeCaches();
    const source = createServiceWorker({ base: BASE, files: FILES });
    await bootServiceWorker(source, { online: true, caches }).install();

    const page = await bootServiceWorker(source, {
      online: false,
      caches,
    }).fetch('/kilometrage/index.html?source=pwa', 'navigate');
    expect(await page!.text()).toBe('cached:/kilometrage/');
  });

  it('leaves other-origin requests to the network', async () => {
    const sw = bootServiceWorker(createServiceWorker({ base: BASE, files: FILES }), {
      online: true,
    });
    await sw.install();
    expect(await sw.fetch('https://other.example/x.js')).toBeUndefined();
  });

  it('produces a different worker when the build changes, so new deployments are detected', () => {
    const v1 = createServiceWorker({ base: BASE, files: FILES });
    const v2 = createServiceWorker({
      base: BASE,
      files: ['index.html', 'assets/index-zzz999.js'],
    });
    expect(v2).not.toBe(v1);
    expect(createServiceWorker({ base: BASE, files: [...FILES].reverse() })).toBe(v1);
  });

  it('produces a different worker when un-fingerprinted content changes (e.g. index.html)', () => {
    const v1 = createServiceWorker({
      base: BASE,
      files: FILES,
      revision: '<html>v1</html>',
    });
    const v2 = createServiceWorker({
      base: BASE,
      files: FILES,
      revision: '<html>v2</html>',
    });
    expect(v2).not.toBe(v1);
  });

  it('drops caches from earlier deployments on activate', async () => {
    const caches = new FakeCaches();
    await bootServiceWorker(createServiceWorker({ base: BASE, files: FILES }), {
      online: true,
      caches,
    }).install();
    const next = bootServiceWorker(
      createServiceWorker({
        base: BASE,
        files: ['index.html', 'assets/index-zzz999.js'],
      }),
      { online: true, caches },
    );
    await next.install();
    await next.activate();

    expect(caches.stores.size).toBe(1);
    const page = await next.fetch('/kilometrage/assets/index-zzz999.js');
    expect(await page!.text()).toBe('cached:/kilometrage/assets/index-zzz999.js');
  });
});
