import type { LeaseSnapshot, Pace } from '../domain';
import { formatPace } from '../format';
import { PACE_STATUS, StatusIcon } from './paceStatus';

/**
 * Current Pace, Recent Pace (when there is enough data), Target Pace and Remaining Target Pace as tiles, headed by
 * the Pace Status and a bar comparing Current Pace with Target Pace. Status is icon + label + colour, never colour alone.
 */
export function PaceCard({ snapshot }: { snapshot: LeaseSnapshot }) {
  const { paceStatus, currentPace, recentPace, targetPace, remainingTargetPace } = snapshot;
  return (
    <section className="card" aria-label="קצב">
      <h2 className="card-title">קצב</h2>
      {paceStatus ? (
        <p className={`pace-status status-${paceStatus}`}>
          <StatusIcon status={paceStatus} />
          {PACE_STATUS[paceStatus].label}
        </p>
      ) : (
        <p className="card-note">הקצב הנוכחי יוצג החל מהיום השני של הליסינג.</p>
      )}
      {currentPace && paceStatus && (
        <PaceBars current={currentPace.kmPerDay} target={targetPace.kmPerDay} status={paceStatus} />
      )}
      <dl className="pace-tiles">
        {currentPace && <PaceTile label="קצב נוכחי" pace={currentPace} highlight />}
        {recentPace && <PaceTile label="קצב אחרון (30 יום)" pace={recentPace} />}
        <PaceTile label="קצב יעד" pace={targetPace} />
        {remainingTargetPace && <PaceTile label="קצב יעד להמשך" pace={remainingTargetPace} />}
      </dl>
    </section>
  );
}

/** Two bars on a shared scale. Geometry only: bar lengths relative to the larger pace. */
function PaceBars({ current, target, status }: { current: number; target: number; status: string }) {
  const max = Math.max(current, target) || 1;
  return (
    <div className="pace-bars" aria-hidden="true">
      <div className="pace-bar-row">
        <span className="pace-bar-label">נוכחי</span>
        <span className="pace-bar-track">
          <span className={`pace-bar-fill status-${status}`} style={{ width: `${(current / max) * 100}%` }} />
        </span>
      </div>
      <div className="pace-bar-row">
        <span className="pace-bar-label">יעד</span>
        <span className="pace-bar-track">
          <span className="pace-bar-fill pace-bar-target" style={{ width: `${(target / max) * 100}%` }} />
        </span>
      </div>
    </div>
  );
}

function PaceTile({ label, pace, highlight }: { label: string; pace: Pace; highlight?: boolean }) {
  return (
    <div className={highlight ? 'pace-tile pace-tile-highlight' : 'pace-tile'}>
      <dt>{label}</dt>
      <dd>
        <span className="stat-value">{formatPace(pace.kmPerDay)}</span> <span className="unit">ק״מ ליום</span>
        <span className="stat-secondary">{formatPace(pace.kmPerMonth)} ק״מ לחודש</span>
      </dd>
    </div>
  );
}
