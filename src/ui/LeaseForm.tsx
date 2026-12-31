import { useState, type FormEvent } from 'react';
import { validateLease, type Lease, type LeaseError } from '../domain';

const LEASE_ERROR_MESSAGES: Record<LeaseError['kind'], string> = {
  'lease-end-before-start': 'סיום הליסינג חייב להיות באותו יום או אחרי תחילתו.',
  'invalid-free-allowance': 'מכסת הק״מ החופשית חייבת להיות מספר שלם וחיובי.',
  'invalid-overage-rate': 'תעריף החריגה חייב להיות 0 או יותר.',
  'invalid-starting-reading': 'קריאת המונה ההתחלתית חייבת להיות 0 או יותר.',
};

interface LeaseFormProps {
  initial?: Lease;
  submitLabel: string;
  onSubmit: (lease: Lease) => void;
}

/** Lease parameters form; validates with `validateLease` before submitting. */
export function LeaseForm({ initial, submitLabel, onSubmit }: LeaseFormProps) {
  const [leaseStart, setLeaseStart] = useState(initial?.leaseStart ?? '');
  const [leaseEnd, setLeaseEnd] = useState(initial?.leaseEnd ?? '');
  const [freeAllowance, setFreeAllowance] = useState(initial ? String(initial.freeAllowance) : '');
  const [overageRate, setOverageRate] = useState(initial ? String(initial.overageRate) : '');
  const [startingReading, setStartingReading] = useState(String(initial?.startingReading ?? 0));
  const [errors, setErrors] = useState<LeaseError[]>([]);

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const lease: Lease = {
      leaseStart,
      leaseEnd,
      freeAllowance: Number(freeAllowance),
      overageRate: Number(overageRate),
      startingReading: Number(startingReading),
    };
    const found = validateLease(lease);
    setErrors(found);
    if (found.length === 0) onSubmit(lease);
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
      {errors.length > 0 && (
        <div role="alert" className="form-errors">
          {errors.map((error) => (
            <p key={error.kind}>{LEASE_ERROR_MESSAGES[error.kind]}</p>
          ))}
        </div>
      )}
      <button type="submit" className="button-primary">
        {submitLabel}
      </button>
    </form>
  );
}
