import type { LeaseSnapshot } from '../domain';
import { formatDate, formatIls, formatKm } from '../format';

/**
 * Projected Kilometers at Lease End with the projected Overage and Overage Cost,
 * or Spare Kilometers in green; plus the Allowance Exhaustion Date. After Lease End
 * the figures are actual, and labelled so.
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
  return (
    <section className="card" aria-label="תחזית">
      <h2 className="card-title">{leaseEnded ? 'סוף הליסינג' : 'תחזית לסוף הליסינג'}</h2>
      <dl className="stat-list">
        <div className="stat-row">
          <dt>{leaseEnded ? 'ק״מ בפועל' : 'ק״מ צפויים'}</dt>
          <dd>
            <span className="stat-value">{formatKm(projectedKilometers)}</span> <span className="unit">ק״מ</span>
          </dd>
        </div>
        {outcome.kind === 'overage' ? (
          <>
            <div className="stat-row">
              <dt>
                <span className="status-icon status-well-over" aria-hidden="true">
                  !
                </span>
                {leaseEnded ? 'חריגה' : 'חריגה צפויה'}
              </dt>
              <dd>
                <span className="stat-value">{formatKm(outcome.overageKilometers)}</span>{' '}
                <span className="unit">ק״מ</span>
              </dd>
            </div>
            <div className="stat-row">
              <dt>עלות חריגה</dt>
              <dd>
                <span className="stat-value">{formatIls(outcome.overageCost)}</span>
                <span className="stat-secondary">לפני הצמדה למדד ושינויי מע״מ</span>
              </dd>
            </div>
          </>
        ) : (
          <div className="stat-row">
            <dt>
              <span className="status-icon status-on-track" aria-hidden="true">
                ✓
              </span>
              ק״מ פנויים
            </dt>
            <dd className="spare">
              <span className="stat-value">{formatKm(outcome.spareKilometers)}</span>{' '}
              <span className="unit">ק״מ</span>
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
