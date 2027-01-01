import type { LeaseChart, LeaseSnapshot } from '../domain';
import { formatDate, formatKm } from '../format';
import { Icon } from './Icon';
import { PaceCard } from './PaceCard';
import { PACE_STATUS, StatusIcon } from './paceStatus';
import { ProjectionCard } from './ProjectionCard';
import { ReadingsChart } from './ReadingsChart';
import { UsageRing } from './UsageRing';
import { useCountUp } from './useCountUp';

/** Renders only snapshot values; no arithmetic here (the count-up only animates the display). */
export function Dashboard({ snapshot, chart }: { snapshot: LeaseSnapshot; chart?: LeaseChart }) {
  const shownKm = useCountUp(snapshot.leaseKilometers);
  const status = snapshot.paceStatus;
  return (
    <>
      <section className={`card hero ${status ? `hero-${status}` : ''}`} aria-label="סקירה">
        <div className="hero-top">
          <p className="hero-label">ק״מ בליסינג</p>
          {status && (
            <span className={`status-pill status-${status}`}>
              <StatusIcon status={status} />
              {PACE_STATUS[status].label}
            </span>
          )}
        </div>
        <p className="hero-value">
          <span className="visually-hidden">{formatKm(snapshot.leaseKilometers)}</span>
          <span aria-hidden="true">{formatKm(Math.round(shownKm))}</span> <span className="unit">ק״מ</span>
        </p>
        <p className="hero-caption">
          <Icon name="calendar" size={14} /> נכון ל־{formatDate(snapshot.asOf)}
        </p>
        <UsageRing
          percentAllowanceUsed={snapshot.percentAllowanceUsed}
          meterPercentAllowanceUsed={snapshot.meterPercentAllowanceUsed}
          percentLeaseTermElapsed={snapshot.percentLeaseTermElapsed}
        />
        <p className="hero-secondary">
          נותרו <strong>{formatKm(snapshot.remainingKilometers)}</strong> ק״מ במכסה
        </p>
      </section>
      <PaceCard snapshot={snapshot} />
      <ProjectionCard snapshot={snapshot} />
      {chart && (
        <section className="card" aria-label="גרף קריאות">
          <ReadingsChart chart={chart} />
        </section>
      )}
    </>
  );
}
