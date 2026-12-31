import { createManifest } from './manifest';

describe('createManifest', () => {
  const manifest = createManifest('/kilometrage/');

  it('names the app in Hebrew, right-to-left', () => {
    expect(manifest.name).toBe('קילומטראז׳');
    expect(manifest.short_name).toBe('קילומטראז׳');
    expect(manifest.lang).toBe('he');
    expect(manifest.dir).toBe('rtl');
  });

  it('opens standalone within the base path', () => {
    expect(manifest.display).toBe('standalone');
    expect(manifest.start_url).toBe('/kilometrage/');
    expect(manifest.scope).toBe('/kilometrage/');
  });

  it('declares theme colours', () => {
    expect(manifest.theme_color).toMatch(/^#[0-9a-f]{6}$/i);
    expect(manifest.background_color).toMatch(/^#[0-9a-f]{6}$/i);
  });

  it('lists 192px, 512px and maskable icons under the base path', () => {
    expect(manifest.icons).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          src: '/kilometrage/icons/icon-192.png',
          sizes: '192x192',
        }),
        expect.objectContaining({
          src: '/kilometrage/icons/icon-512.png',
          sizes: '512x512',
        }),
        expect.objectContaining({ purpose: 'maskable' }),
      ]),
    );
  });
});
