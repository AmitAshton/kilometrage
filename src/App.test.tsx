import { fireEvent, render, screen, within } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { App } from './App';
import { loadState, saveState } from './storage';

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

describe('Readings Log', () => {
  beforeEach(() => {
    localStorage.clear();
    saveState({ lease, readings: [{ date: '2025-04-10', odometer: 2_000 }] });
  });

  function openReadingsLog() {
    render(<App />);
    fireEvent.click(within(screen.getByRole('navigation')).getByRole('button', { name: 'יומן קריאות' }));
  }

  function submitReading(form: HTMLElement, odometer: string, date: string, submit: string) {
    fireEvent.change(within(form).getByLabelText('קריאת מונה (ק״מ)'), { target: { value: odometer } });
    fireEvent.change(within(form).getByLabelText('תאריך'), { target: { value: date } });
    fireEvent.click(within(form).getByRole('button', { name: submit }));
  }

  const addForm = () => screen.getByRole('button', { name: 'הוספת קריאה' }).closest('form')!;
  const readingList = () => screen.getByRole('list', { name: 'קריאות מונה' });

  it('adds a reading, persists it, and the Dashboard shows it', () => {
    openReadingsLog();
    submitReading(addForm(), '3000', '2025-05-01', 'הוספת קריאה');
    expect(within(readingList()).getAllByRole('listitem')).toHaveLength(2);
    expect(loadState()?.readings).toEqual([
      { date: '2025-04-10', odometer: 2_000 },
      { date: '2025-05-01', odometer: 3_000 },
    ]);
    fireEvent.click(screen.getByRole('button', { name: 'לוח בקרה' }));
    expect(screen.getByRole('region', { name: 'סקירה' })).toHaveTextContent('3,000');
  });

  it('shows a Hebrew message when a reading is rejected', () => {
    openReadingsLog();
    submitReading(addForm(), '1500', '2025-05-01', 'הוספת קריאה');
    expect(screen.getByRole('alert')).toHaveTextContent('הקריאה נמוכה מקריאה מוקדמת יותר');
    expect(loadState()?.readings).toHaveLength(1);
  });

  it('edits a reading', () => {
    openReadingsLog();
    fireEvent.click(screen.getByRole('button', { name: /^עריכת הקריאה/ }));
    submitReading(screen.getByRole('button', { name: 'שמירת שינויים' }).closest('form')!, '2100', '2025-04-10', 'שמירת שינויים');
    expect(loadState()?.readings).toEqual([{ date: '2025-04-10', odometer: 2_100 }]);
    expect(readingList()).toHaveTextContent('2,100');
  });

  it('deletes a reading after confirmation', () => {
    saveState({
      lease,
      readings: [
        { date: '2025-04-10', odometer: 2_000 },
        { date: '2025-05-01', odometer: 3_000 },
      ],
    });
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    openReadingsLog();
    fireEvent.click(screen.getAllByRole('button', { name: /^מחיקת הקריאה/ })[0]);
    expect(loadState()?.readings).toEqual([{ date: '2025-04-10', odometer: 2_000 }]);
  });

  it('keeps the log reachable when every reading conflicts with the Lease', () => {
    saveState({ lease: { ...lease, startingReading: 5_000 }, readings: [{ date: '2025-04-10', odometer: 2_000 }] });
    openReadingsLog();
    expect(within(readingList()).getAllByRole('listitem')).toHaveLength(1);
  });
});

describe('first reading', () => {
  beforeEach(() => {
    localStorage.clear();
    saveState({ lease, readings: [] });
  });

  it('rejects a first reading dated before Lease Start with a Hebrew message', () => {
    render(<App />);
    fireEvent.change(screen.getByLabelText('קריאת מונה (ק״מ)'), { target: { value: '100' } });
    fireEvent.change(screen.getByLabelText('תאריך'), { target: { value: '2025-02-01' } });
    fireEvent.click(screen.getByRole('button', { name: 'שמירה' }));
    expect(screen.getByRole('alert')).toHaveTextContent('התאריך מוקדם מתחילת הליסינג');
  });
});
