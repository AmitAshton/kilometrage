import { render, screen } from '@testing-library/react';
import { analyzeLease, type Lease } from '../domain';
import { Dashboard } from './Dashboard';

// Synthetic reference fixture from the spec (never real lease values).
const lease: Lease = {
  leaseStart: '2025-03-01',
  leaseEnd: '2028-02-29',
  freeAllowance: 45_000,
  overageRate: 0.5,
  startingReading: 0,
};
const renderAt = (date: string, odometer: number) =>
  render(<Dashboard snapshot={analyzeLease(lease, [{ date, odometer }])!} />);

describe('Dashboard pace and projection cards', () => {
  it('shows paces with one decimal and the Pace Status as a label', () => {
    renderAt('2025-04-10', 2_000);
    const pace = screen.getByRole('region', { name: 'קצב' });
    expect(pace).toHaveTextContent('הרבה מעל קצב היעד');
    expect(pace).toHaveTextContent('50.0');
    expect(pace).toHaveTextContent('41.1');
    expect(pace).toHaveTextContent('40.7');
  });

  it('shows the Overage Cost in whole ILS, labelled before CPI indexation and VAT changes', () => {
    renderAt('2025-04-10', 2_000);
    const projection = screen.getByRole('region', { name: 'תחזית' });
    expect(projection).toHaveTextContent('54,800');
    expect(projection).toHaveTextContent('9,800');
    expect(projection).toHaveTextContent(/4,900\s*\u200f?₪/);
    expect(projection).toHaveTextContent('לפני הצמדה למדד ושינויי מע״מ');
    expect(projection).toHaveTextContent('18 באוגוסט 2027');
  });

  it('shows Spare Kilometers instead of an Overage Cost when under the Free Allowance', () => {
    renderAt('2025-04-10', 1_200);
    const projection = screen.getByRole('region', { name: 'תחזית' });
    expect(projection).toHaveTextContent('ק״מ פנויים');
    expect(projection).toHaveTextContent('12,120');
    expect(projection).not.toHaveTextContent('עלות חריגה');
  });

  it('never shows NaN or Infinity on Lease Start day', () => {
    const { container } = renderAt('2025-03-01', 0);
    expect(container).not.toHaveTextContent(/NaN|Infinity|∞/);
    expect(screen.getByRole('region', { name: 'קצב' })).not.toHaveTextContent('קצב נוכחי');
  });

  it('shows Recent Pace with one decimal next to Current Pace', () => {
    // 650 km over the 15 days from 2025-03-26 to 2025-04-10 → 43.3 km/day.
    const snapshot = analyzeLease(lease, [
      { date: '2025-03-26', odometer: 1_350 },
      { date: '2025-04-10', odometer: 2_000 },
    ])!;
    render(<Dashboard snapshot={snapshot} />);
    const pace = screen.getByRole('region', { name: 'קצב' });
    expect(pace).toHaveTextContent('קצב אחרון');
    expect(pace).toHaveTextContent('43.3');
  });

  it('hides Recent Pace when there is not enough data', () => {
    renderAt('2025-04-10', 2_000);
    expect(screen.getByRole('region', { name: 'קצב' })).not.toHaveTextContent('קצב אחרון');
  });
});
