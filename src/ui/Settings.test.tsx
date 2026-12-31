import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { App } from '../App';
import { loadState, saveState } from '../storage';

// Synthetic reference fixture (never real lease values).
const lease = {
  leaseStart: '2025-03-01',
  leaseEnd: '2028-02-29',
  freeAllowance: 45_000,
  overageRate: 0.5,
  startingReading: 0,
};
const readings = [
  { date: '2025-03-20', odometer: 900 },
  { date: '2025-04-10', odometer: 2_000 },
];

function openSettings() {
  render(<App />);
  fireEvent.click(within(screen.getByRole('navigation')).getByRole('button', { name: 'הגדרות' }));
}

function importFile(text: string) {
  const file = new File([text], 'backup.json', { type: 'application/json' });
  fireEvent.change(screen.getByLabelText('ייבוא מגיבוי'), { target: { files: [file] } });
}

describe('Settings', () => {
  beforeEach(() => {
    localStorage.clear();
    saveState({ lease, readings });
  });

  it('opens from the Dashboard and returns to it', () => {
    openSettings();
    expect(screen.getByRole('heading', { name: 'הגדרות' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'לוח בקרה' }));
    expect(screen.getByRole('region', { name: 'סקירה' })).toBeInTheDocument();
  });

  it('saves edited Lease parameters and the Dashboard follows', () => {
    openSettings();
    fireEvent.change(screen.getByLabelText('מכסת ק״מ חופשית'), { target: { value: '40000' } });
    fireEvent.click(screen.getByRole('button', { name: 'שמירת פרטי הליסינג' }));
    expect(loadState()?.lease.freeAllowance).toBe(40_000);
    fireEvent.click(screen.getByRole('button', { name: 'לוח בקרה' }));
    expect(screen.getByRole('region', { name: 'סקירה' })).toHaveTextContent('38,000');
  });

  it('refuses invalid Lease parameters with a Hebrew error', () => {
    openSettings();
    fireEvent.change(screen.getByLabelText('סיום הליסינג (כולל)'), { target: { value: '2024-01-01' } });
    fireEvent.click(screen.getByRole('button', { name: 'שמירת פרטי הליסינג' }));
    expect(screen.getByRole('alert')).toHaveTextContent('סיום הליסינג חייב להיות באותו יום או אחרי תחילתו');
    expect(loadState()?.lease).toEqual(lease);
  });

  it('surfaces readings that no longer fit after moving Lease Start, keeping them', () => {
    openSettings();
    fireEvent.change(screen.getByLabelText('תחילת הליסינג'), { target: { value: '2025-04-01' } });
    fireEvent.click(screen.getByRole('button', { name: 'שמירת פרטי הליסינג' }));
    expect(screen.getByRole('region', { name: 'קריאות שאינן תואמות' })).toHaveTextContent('900');
    expect(loadState()?.readings).toEqual(readings);
  });

  it('restores data from a valid backup file', async () => {
    openSettings();
    const restored = { lease: { ...lease, freeAllowance: 30_000 }, readings: [readings[0]] };
    importFile(JSON.stringify({ version: 1, ...restored }));
    await waitFor(() => expect(loadState()).toEqual(restored));
    expect(screen.getByRole('status')).toHaveTextContent('הנתונים שוחזרו מהגיבוי');
  });

  it('keeps existing data and explains in Hebrew when the backup is invalid', async () => {
    openSettings();
    importFile('not a backup');
    expect(await screen.findByRole('alert')).toHaveTextContent('הקובץ אינו קובץ גיבוי תקין.');
    expect(loadState()).toEqual({ lease, readings });
  });

  it('rejects a backup with two readings on one date, naming the date in Hebrew', async () => {
    openSettings();
    const duplicated = [
      { date: '2025-04-10', odometer: 2_000 },
      { date: '2025-04-10', odometer: 2_100 },
    ];
    importFile(JSON.stringify({ version: 1, lease, readings: duplicated }));
    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('בקובץ הגיבוי יש שתי קריאות בתאריך 10 באפריל 2025.');
    expect(alert).not.toHaveTextContent('יומן הקריאות');
    expect(loadState()).toEqual({ lease, readings });
  });
});

describe('Settings before the first reading', () => {
  beforeEach(() => {
    localStorage.clear();
    saveState({ lease, readings: [] });
  });

  it('is reachable from the tab bar while the first reading is still missing', () => {
    openSettings();
    expect(screen.getByRole('heading', { name: 'הגדרות' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'לוח בקרה' }));
    expect(screen.getByRole('heading', { name: 'קריאת מונה ראשונה' })).toBeInTheDocument();
  });
});

describe('restore on first launch', () => {
  beforeEach(() => localStorage.clear());

  it('restores a backup from the Setup screen', async () => {
    render(<App />);
    importFile(JSON.stringify({ version: 1, lease, readings }));
    expect(await screen.findByRole('region', { name: 'סקירה' })).toHaveTextContent('2,000');
    expect(loadState()).toEqual({ lease, readings });
  });
});
