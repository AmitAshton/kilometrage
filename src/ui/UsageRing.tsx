import { useId } from 'react';
import { formatPercent } from '../format';

interface UsageRingProps {
  percentAllowanceUsed: number;
  /** 0–100, already capped by the snapshot. */
  meterPercentAllowanceUsed: number;
  /** 0–100. */
  percentLeaseTermElapsed: number;
}

const SIZE = 152;
const STROKE = 14;
const GAP = 6;

/**
 * Two concentric circular meters: Free Allowance used (outer, gradient) and
 * Lease Term elapsed (inner, neutral). The allowance percentage sits in the
 * middle and both values are printed beside the ring, so identity is never
 * carried by color alone. Arcs sweep in on mount.
 */
export function UsageRing({ percentAllowanceUsed, meterPercentAllowanceUsed, percentLeaseTermElapsed }: UsageRingProps) {
  const used = formatPercent(percentAllowanceUsed);
  const elapsed = formatPercent(percentLeaseTermElapsed);
  // SVG url() references need a plain id; React's ids can contain punctuation.
  const gradientId = `ring-grad-${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  return (
    <div className="usage-ring">
      <div className="ring-figure">
        <svg
          viewBox={`0 0 ${SIZE} ${SIZE}`}
          width={SIZE}
          height={SIZE}
          role="img"
          aria-label={`נוצלו ${used} מהמכסה, חלפו ${elapsed} מתקופת הליסינג`}
        >
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="var(--grad-a)" />
              <stop offset="100%" stopColor="var(--grad-b)" />
            </linearGradient>
          </defs>
          <Arc
            radius={SIZE / 2 - STROKE / 2}
            percent={meterPercentAllowanceUsed}
            className="ring-used"
            stroke={`url(#${gradientId})`}
          />
          <Arc radius={SIZE / 2 - STROKE * 1.5 - GAP} percent={percentLeaseTermElapsed} className="ring-elapsed" />
        </svg>
        <div className="ring-center" aria-hidden="true">
          <span className="ring-center-value">{used}</span>
          <span className="ring-center-label">נוצל</span>
        </div>
      </div>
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

function Arc({
  radius,
  percent,
  className,
  stroke,
}: {
  radius: number;
  percent: number;
  className: string;
  stroke?: string;
}) {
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
          stroke={stroke}
          strokeDasharray={`${filled} ${circumference}`}
          style={{ ['--arc-length' as string]: `${circumference}` }}
          transform={`rotate(-90 ${center} ${center})`}
        />
      )}
    </g>
  );
}
