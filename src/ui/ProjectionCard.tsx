import type { LeaseSnapshot } from '../domain';
import { formatDate, formatIls, formatKm } from '../format';
import { Icon } from './Icon';
import { StatusIcon } from './paceStatus';

/**
 * Projected Kilometers at Lease End with the projected Overage and Overage Cost,
 * or Spare Kilometers in green; plus the Allowance Exhaustion Date. After Lease End
 * the figures are actual, and labelled so. The card is tinted by the Lease Outcome.
 */
export function ProjectionCard({ snapshot }: { snapshot: LeaseSnapshot }) {
  const { projectedKilometers, outcome, allowanceExhaustionDate, leaseEnded } = snapshot;
  if (projectedKilometers === undefined || !outcome) {
    return (
      <section className="card" aria-label="תחזית">
        <h2 className="card-title">תחזית לסוף הליסינג</h2>
        <p className="card-note">התחזית תוצג החל מהיום השני של הליסינג.</p>
      </section>
    );
  }
  const overage = outcome.kind === 'overage';
  return (
    <section className={`card projection ${overage ? 'projection-overage' : 'projection-spare'}`} aria-label="תחזית">
      <h2 className="card-title">
        <Icon name="flag" size={14} /> {leaseEnded ? 'סוף הליסינג' : 'תחזית לסוף הליסינג'}
      </h2>
      {overage ? (
        <div className="projection-headline">
          <span className="projection-headline-label">
            <StatusIcon status="well-over" />
            עלות חריגה
          </span>
          <span className="projection-headline-value">{formatIls(outcome.overageCost)}</span>
          <span className="stat-secondary">לפני הצמדה למדד ושינויי מע״מ</span>
        </div>
      ) : (
        <div className="projection-headline">
          <span className="projection-headline-label">
            <StatusIcon status="on-track" />
            ק״מ פנויים
          </span>
          <span className="projection-headline-value spare">
            {formatKm(outcome.spareKilometers)} <span className="unit">ק״מ</span>
          </span>
        </div>
      )}
      <dl className="stat-list">
        <div className="stat-row">
          <dt>{leaseEnded ? 'ק״מ בפועל' : 'ק״מ צפויים'}</dt>
          <dd>
            <span className="stat-value">{formatKm(projectedKilometers)}</span> <span className="unit">ק״מ</span>
          </dd>
        </div>
        {overage && (
          <div className="stat-row">
            <dt>{leaseEnded ? 'חריגה' : 'חריגה צפויה'}</dt>
            <dd>
              <span className="stat-value">{formatKm(outcome.overageKilometers)}</span> <span className="unit">ק״מ</span>
            </dd>
          </div>
        )}
        {allowanceExhaustionDate && (
          <div className="stat-row">
            <dt>מיצוי המכסה</dt>
            <dd>
              <span className="stat-date">{formatDate(allowanceExhaustionDate)}</span>
              <span className="stat-secondary">בקצב הנוכחי</span>
            </dd>
          </div>
        )}
      </dl>
    </section>
  );
}
