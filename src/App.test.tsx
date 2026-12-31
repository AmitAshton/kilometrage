import { render, screen } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { App } from './App';

describe('app shell', () => {
  it('shows the app title in a header and an empty card', () => {
    render(<App />);
    expect(screen.getByRole('banner')).toHaveTextContent('קילומטראז׳');
    expect(screen.getByRole('region', { name: 'סקירה' })).toBeInTheDocument();
  });

  it('declares the document as Hebrew, right-to-left', () => {
    const html = readFileSync(resolve(__dirname, '../index.html'), 'utf8');
    expect(html).toMatch(/<html[^>]*lang="he"/);
    expect(html).toMatch(/<html[^>]*dir="rtl"/);
  });
});
