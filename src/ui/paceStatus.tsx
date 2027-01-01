import type { PaceStatus } from '../domain';
import { Icon, type IconName } from './Icon';

/** Hebrew label and icon per Pace Status; colour comes from the `status-*` class. */
export const PACE_STATUS: Record<PaceStatus, { label: string; icon: IconName }> = {
  'on-track': { label: 'בקצב תקין', icon: 'check' },
  'slightly-over': { label: 'מעט מעל קצב היעד', icon: 'trendUp' },
  'well-over': { label: 'הרבה מעל קצב היעד', icon: 'alert' },
};

/** The coloured Pace Status badge. Decorative: always shown next to a text label. */
export function StatusIcon({ status }: { status: PaceStatus }) {
  return (
    <span className={`status-icon status-${status}`} aria-hidden="true">
      <Icon name={PACE_STATUS[status].icon} size={14} />
    </span>
  );
}
