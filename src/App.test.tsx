import { render, screen } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { App } from './App';
import { saveState } from './storage';

// Synthetic reference fixture (never real lease values).
const lease = {
  leaseStart: '2025-03-01',
  leaseEnd: '2028-02-29',
  freeAllowance: 45_000,
  overageRate: 0.5,
  startingReading: 0,
};

describe('app shell', () => {
  beforeEach(() => localStorage.clear());

  it('shows the app title and the Setup screen when no Lease is stored', () => {
    render(<App />);
    expect(screen.getByRole('banner')).toHaveTextContent('קילומטראז׳');
    expect(screen.getByRole('heading', { name: 'הגדרת הליסינג' })).toBeInTheDocument();
  });

  it('asks for the first Odometer Reading once a Lease is stored', () => {
    saveState({ lease, readings: [] });
    render(<App />);
    expect(screen.getByRole('heading', { name: 'קריאת מונה ראשונה' })).toBeInTheDocument();
  });

  it('shows the Dashboard from stored data', () => {
    saveState({ lease, readings: [{ date: '2025-04-10', odometer: 2_000 }] });
    render(<App />);
    const overview = screen.getByRole('region', { name: 'סקירה' });
    expect(overview).toHaveTextContent('2,000');
    expect(overview).toHaveTextContent('43,000');
    expect(screen.getByRole('img')).toHaveAccessibleName(/4\.4%.*3\.6%/);
  });

  it('declares the document as Hebrew, right-to-left', () => {
    const html = readFileSync(resolve(__dirname, '../index.html'), 'utf8');
    expect(html).toMatch(/<html[^>]*lang="he"/);
    expect(html).toMatch(/<html[^>]*dir="rtl"/);
  });
});
