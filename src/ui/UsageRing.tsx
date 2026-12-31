import { formatPercent } from '../format';

interface UsageRingProps {
  percentAllowanceUsed: number;
  /** 0–100, already capped by the snapshot. */
  meterPercentAllowanceUsed: number;
  /** 0–100. */
  percentLeaseTermElapsed: number;
}

const SIZE = 132;
const STROKE = 12;
const GAP = 4;

/**
 * Two concentric circular meters: Free Allowance used (outer, accent) and
 * Lease Term elapsed (inner, neutral). Each track is a lighter step of its
 * arc's color. Values and names are printed beside the ring, so identity is
 * never carried by color alone.
 */
export function UsageRing({ percentAllowanceUsed, meterPercentAllowanceUsed, percentLeaseTermElapsed }: UsageRingProps) {
  const used = formatPercent(percentAllowanceUsed);
  const elapsed = formatPercent(percentLeaseTermElapsed);
  return (
    <div className="usage-ring">
      <svg
        viewBox={`0 0 ${SIZE} ${SIZE}`}
        width={SIZE}
        height={SIZE}
        role="img"
        aria-label={`נוצלו ${used} מהמכסה, חלפו ${elapsed} מתקופת הליסינג`}
      >
        <Arc radius={SIZE / 2 - STROKE / 2} percent={meterPercentAllowanceUsed} className="ring-used" />
        <Arc
          radius={SIZE / 2 - STROKE * 1.5 - GAP}
          percent={percentLeaseTermElapsed}
          className="ring-elapsed"
        />
      </svg>
      <dl className="ring-legend">
        <div>
          <dt>
            <span className="swatch ring-used" aria-hidden="true" />
            נוצל מהמכסה
          </dt>
          <dd>{used}</dd>
        </div>
        <div>
          <dt>
            <span className="swatch ring-elapsed" aria-hidden="true" />
            חלף מהתקופה
          </dt>
          <dd>{elapsed}</dd>
        </div>
      </dl>
    </div>
  );
}

function Arc({ radius, percent, className }: { radius: number; percent: number; className: string }) {
  // Geometry only: map the snapshot's 0–100 percentage onto the circle.
  const circumference = 2 * Math.PI * radius;
  const filled = (percent / 100) * circumference;
  const center = SIZE / 2;
  return (
    <g className={className}>
      <circle className="ring-track" cx={center} cy={center} r={radius} fill="none" strokeWidth={STROKE} />
      {filled > 0 && (
        <circle
          className="ring-fill"
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          strokeWidth={STROKE}
          strokeLinecap="round"
          strokeDasharray={`${filled} ${circumference}`}
          transform={`rotate(-90 ${center} ${center})`}
        />
      )}
    </g>
  );
}
