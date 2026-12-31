import { useState, type FormEvent } from 'react';
import type { Lease } from '../domain';

interface LeaseFormProps {
  initial?: Lease;
  submitLabel: string;
  onSubmit: (lease: Lease) => void;
}

/** Lease parameters form. Reusable by Settings (#7). */
export function LeaseForm({ initial, submitLabel, onSubmit }: LeaseFormProps) {
  const [leaseStart, setLeaseStart] = useState(initial?.leaseStart ?? '');
  const [leaseEnd, setLeaseEnd] = useState(initial?.leaseEnd ?? '');
  const [freeAllowance, setFreeAllowance] = useState(initial ? String(initial.freeAllowance) : '');
  const [overageRate, setOverageRate] = useState(initial ? String(initial.overageRate) : '');
  const [startingReading, setStartingReading] = useState(String(initial?.startingReading ?? 0));

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    onSubmit({
      leaseStart,
      leaseEnd,
      freeAllowance: Number(freeAllowance),
      overageRate: Number(overageRate),
      startingReading: Number(startingReading),
    });
  }

  return (
    <form className="form" onSubmit={handleSubmit}>
      <div className="card form-group">
        <label className="field">
          <span>תחילת הליסינג</span>
          <input type="date" required value={leaseStart} onChange={(e) => setLeaseStart(e.target.value)} />
        </label>
        <label className="field">
          <span>סיום הליסינג (כולל)</span>
          <input
            type="date"
            required
            min={leaseStart || undefined}
            value={leaseEnd}
            onChange={(e) => setLeaseEnd(e.target.value)}
          />
        </label>
        <label className="field">
          <span>מכסת ק״מ חופשית</span>
          <input
            type="number"
            inputMode="numeric"
            required
            min={1}
            step={1}
            value={freeAllowance}
            onChange={(e) => setFreeAllowance(e.target.value)}
          />
        </label>
        <label className="field">
          <span>תעריף חריגה (₪ לק״מ)</span>
          <input
            type="number"
            inputMode="decimal"
            required
            min={0}
            step="any"
            value={overageRate}
            onChange={(e) => setOverageRate(e.target.value)}
          />
        </label>
        <label className="field">
          <span>קריאת מונה התחלתית</span>
          <input
            type="number"
            inputMode="numeric"
            required
            min={0}
            step={1}
            value={startingReading}
            onChange={(e) => setStartingReading(e.target.value)}
          />
        </label>
      </div>
      <button type="submit" className="button-primary">
        {submitLabel}
      </button>
    </form>
  );
}
