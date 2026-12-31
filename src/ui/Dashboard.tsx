import type { LeaseChart, LeaseSnapshot } from '../domain';
import { formatDate, formatKm } from '../format';
import { ReadingsChart } from './ReadingsChart';
import { UsageRing } from './UsageRing';

/** Renders only snapshot values; no arithmetic here. */
export function Dashboard({ snapshot, chart }: { snapshot: LeaseSnapshot; chart?: LeaseChart }) {
  return (
    <>
      <section className="card hero" aria-label="סקירה">
        <p className="hero-label">ק״מ בליסינג</p>
        <p className="hero-value">
          {formatKm(snapshot.leaseKilometers)} <span className="unit">ק״מ</span>
        </p>
        <p className="hero-caption">נכון ל־{formatDate(snapshot.asOf)}</p>
        <p className="hero-secondary">
          נותרו <strong>{formatKm(snapshot.remainingKilometers)}</strong> ק״מ במכסה
        </p>
      </section>
      <section className="card" aria-label="ניצול המכסה">
        <UsageRing
          percentAllowanceUsed={snapshot.percentAllowanceUsed}
          percentLeaseTermElapsed={snapshot.percentLeaseTermElapsed}
        />
      </section>
      {chart && (
        <section className="card" aria-label="גרף קריאות">
          <ReadingsChart chart={chart} />
        </section>
      )}
    </>
  );
}
