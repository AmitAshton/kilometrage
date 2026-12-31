import type { LeaseSnapshot, Pace, PaceStatus } from '../domain';
import { formatPace } from '../format';

const STATUS: Record<PaceStatus, { label: string; icon: string }> = {
  'on-track': { label: 'בקצב תקין', icon: '✓' },
  'slightly-over': { label: 'מעט מעל קצב היעד', icon: '!' },
  'well-over': { label: 'הרבה מעל קצב היעד', icon: '!!' },
};

/**
 * Current Pace, Recent Pace (when there is enough data), Target Pace and Remaining Target Pace as stat rows, headed by
 * the Pace Status. Status is icon + label + colour, never colour alone.
 */
export function PaceCard({ snapshot }: { snapshot: LeaseSnapshot }) {
  const { paceStatus, currentPace, recentPace, targetPace, remainingTargetPace } = snapshot;
  return (
    <section className="card" aria-label="קצב">
      <h2 className="card-title">קצב</h2>
      {paceStatus ? (
        <p className={`pace-status status-${paceStatus}`}>
          <span className="status-icon" aria-hidden="true">
            {STATUS[paceStatus].icon}
          </span>
          {STATUS[paceStatus].label}
        </p>
      ) : (
        <p className="card-note">הקצב הנוכחי יוצג החל מהיום השני של הליסינג.</p>
      )}
      <dl className="stat-list">
        {currentPace && <PaceRow label="קצב נוכחי" pace={currentPace} />}
        {recentPace && <PaceRow label="קצב אחרון (30 יום)" pace={recentPace} />}
        <PaceRow label="קצב יעד" pace={targetPace} />
        {remainingTargetPace && <PaceRow label="קצב יעד להמשך" pace={remainingTargetPace} />}
      </dl>
    </section>
  );
}

function PaceRow({ label, pace }: { label: string; pace: Pace }) {
  return (
    <div className="stat-row">
      <dt>{label}</dt>
      <dd>
        <span className="stat-value">{formatPace(pace.kmPerDay)}</span> <span className="unit">ק״מ ליום</span>
        <span className="stat-secondary">{formatPace(pace.kmPerMonth)} ק״מ לחודש</span>
      </dd>
    </div>
  );
}
