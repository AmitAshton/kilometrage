// Web app manifest for home-screen install. Paths are built from Vite's `base`
// so the app works from the GitHub Pages project path (/kilometrage/).

export const APP_NAME = 'קילומטראז׳';
/** Matches --color-accent (light) in src/styles.css; used for the icon and splash. */
export const THEME_COLOR = '#007aff';
export const BACKGROUND_COLOR = '#f2f2f7';

/** Icons referenced by the manifest and index.html, relative to `base`. */
export const ICON_FILES = [
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/icon-maskable-512.png',
  'icons/apple-touch-icon.png',
] as const;

export function createManifest(base: string) {
  return {
    name: APP_NAME,
    short_name: APP_NAME,
    description: 'מעקב אחר מכסת הקילומטרים בליסינג',
    lang: 'he',
    dir: 'rtl',
    start_url: base,
    scope: base,
    display: 'standalone',
    orientation: 'portrait',
    theme_color: THEME_COLOR,
    background_color: BACKGROUND_COLOR,
    icons: [
      {
        src: `${base}icons/icon-192.png`,
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: `${base}icons/icon-512.png`,
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: `${base}icons/icon-maskable-512.png`,
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
  };
}
