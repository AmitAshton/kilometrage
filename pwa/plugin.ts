// Vite plugin: at build time, emits manifest.webmanifest and sw.js (precaching
// every built file) and links the manifest + Apple touch icon from index.html.
// Build-only, so the dev server never runs a caching service worker.
import type { Plugin } from 'vite';
import { createManifest, ICON_FILES } from './manifest';
import { createServiceWorker } from './serviceWorker';

export function pwa(): Plugin {
  let base = '/';
  return {
    name: 'kilometrage-pwa',
    apply: 'build',
    configResolved(config) {
      base = config.base;
    },
    transformIndexHtml() {
      return [
        {
          tag: 'link',
          attrs: { rel: 'manifest', href: `${base}manifest.webmanifest` },
          injectTo: 'head',
        },
        {
          tag: 'link',
          attrs: {
            rel: 'apple-touch-icon',
            href: `${base}icons/apple-touch-icon.png`,
          },
          injectTo: 'head',
        },
      ];
    },
    // Run last so Vite's own index.html is already in the bundle.
    generateBundle: {
      order: 'post',
      handler(_options, bundle) {
        const manifest = JSON.stringify(createManifest(base), null, 2);
        this.emitFile({
          type: 'asset',
          fileName: 'manifest.webmanifest',
          source: manifest,
        });
        const files = [...Object.keys(bundle), 'manifest.webmanifest', ...ICON_FILES];
        const html = bundle['index.html'];
        const revision = (html?.type === 'asset' ? String(html.source) : '') + manifest;
        this.emitFile({
          type: 'asset',
          fileName: 'sw.js',
          source: createServiceWorker({ base, files, revision }),
        });
      },
    },
  };
}
