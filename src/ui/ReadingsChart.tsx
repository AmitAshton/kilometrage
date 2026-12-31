import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceDot,
  Tooltip,
  XAxis,
  YAxis,
  type TooltipContentProps,
} from 'recharts';
import type { NameType, ValueType } from 'recharts/types/component/DefaultTooltipContent';
import type { ChartPoint, LeaseChart } from '../domain';
import { formatDate, formatKm } from '../format';

// Short Hebrew month + year for the time axis, e.g. "מרץ 25".
const tickDateFormat = new Intl.DateTimeFormat('he-IL', { month: 'short', year: '2-digit', timeZone: 'UTC' });
const formatTickDate = (date: string) => tickDateFormat.format(new Date(`${date}T00:00:00Z`));

const READINGS_NAME = 'ק״מ בליסינג';
const IDEAL_NAME = 'מסלול אידיאלי';

/**
 * Lease Kilometers per Odometer Reading against the ideal straight line to the
 * Free Allowance. Maps `LeaseChart` to marks; no arithmetic here.
 *
 * Time runs left to right (numbers and dates are LTR in Hebrew too); all
 * labels are Hebrew. Colors come from CSS custom properties, so the chart
 * follows light/dark mode.
 */
export function ReadingsChart({ chart }: { chart: LeaseChart }) {
  const dateOfDay = new Map(chart.ticks.map((t) => [t.day, t.date]));
  return (
    <figure className="readings-chart">
      <figcaption className="chart-title">ק״מ לאורך הליסינג</figcaption>
      <ul className="chart-legend">
        <li>
          <span className="line-key line-key-readings" aria-hidden="true" />
          {READINGS_NAME}
        </li>
        <li>
          <span className="line-key line-key-ideal" aria-hidden="true" />
          {IDEAL_NAME}
        </li>
      </ul>
      <div className="chart-plot" dir="ltr" aria-hidden="true">
        <LineChart
          responsive
          style={{ width: '100%', height: 220 }}
          data={chart.points}
          margin={{ top: 20, right: 24, bottom: 0, left: 0 }}
        >
          <CartesianGrid vertical={false} />
          <XAxis
            dataKey="day"
            type="number"
            domain={[0, chart.lastDay]}
            ticks={chart.ticks.map((t) => t.day)}
            tickFormatter={(day: number) => formatTickDate(dateOfDay.get(day) ?? '')}
            tickLine={false}
            className="chart-axis"
            interval={0}
          />
          <YAxis
            domain={[0, 'auto']}
            tickFormatter={(km: number) => formatKm(km)}
            tickLine={false}
            axisLine={false}
            width={52}
            className="chart-axis"
          />
          <Tooltip content={ChartTooltip} cursor={{ className: 'chart-cursor' }} isAnimationActive={false} />
          <Line
            dataKey="idealKilometers"
            name={IDEAL_NAME}
            type="linear"
            connectNulls
            dot={false}
            activeDot={false}
            className="chart-ideal"
            isAnimationActive={false}
          />
          <Line
            dataKey="leaseKilometers"
            name={READINGS_NAME}
            type="linear"
            connectNulls
            dot={{ r: 4, className: 'chart-dot' }}
            activeDot={{ r: 6, className: 'chart-dot' }}
            className="chart-readings"
            isAnimationActive={false}
          />
          <ReferenceDot
            x={chart.freeAllowance.day}
            y={chart.freeAllowance.kilometers}
            r={0}
            // Below-left of the ideal line's end, clear of the readings label above.
            label={{
              value: formatKm(chart.freeAllowance.kilometers),
              position: 'left',
              dy: 18,
              className: 'chart-end-label',
              fill: 'var(--color-text-secondary)',
            }}
          />
          <ReferenceDot
            x={chart.latest.day}
            y={chart.latest.leaseKilometers}
            r={0}
            label={{
              value: formatKm(chart.latest.leaseKilometers),
              position: 'top',
              className: 'chart-end-label chart-end-label-strong',
              fill: 'var(--color-text)',
            }}
          />
        </LineChart>
      </div>
      <table className="visually-hidden">
        <caption>ק״מ בליסינג מול המסלול האידיאלי</caption>
        <thead>
          <tr>
            <th scope="col">תאריך</th>
            <th scope="col">{READINGS_NAME}</th>
            <th scope="col">{IDEAL_NAME}</th>
          </tr>
        </thead>
        <tbody>
          {chart.points.map((p) => (
            <tr key={p.date}>
              <td>{formatDate(p.date)}</td>
              <td>{p.leaseKilometers === undefined ? '—' : formatKm(p.leaseKilometers)}</td>
              <td>{p.idealKilometers === undefined ? '—' : formatKm(p.idealKilometers)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}

function ChartTooltip({ active, payload }: TooltipContentProps<ValueType, NameType>) {
  const point = payload?.[0]?.payload as ChartPoint | undefined;
  if (!active || !point) return null;
  return (
    <div className="chart-tooltip" dir="rtl">
      <p className="chart-tooltip-date">{formatDate(point.date)}</p>
      {point.leaseKilometers !== undefined && (
        <p>
          <span className="line-key line-key-readings" aria-hidden="true" />
          {READINGS_NAME}: <strong>{formatKm(point.leaseKilometers)}</strong>
        </p>
      )}
      {point.idealKilometers !== undefined && (
        <p>
          <span className="line-key line-key-ideal" aria-hidden="true" />
          {IDEAL_NAME}: <strong>{formatKm(point.idealKilometers)}</strong>
        </p>
      )}
    </div>
  );
}
