import type { PaceStatus } from '../domain';

/** Hebrew label and icon per Pace Status; colour comes from the `status-*` class. */
export const PACE_STATUS: Record<PaceStatus, { label: string; icon: string }> = {
  'on-track': { label: 'בקצב תקין', icon: '✓' },
  'slightly-over': { label: 'מעט מעל קצב היעד', icon: '!' },
  'well-over': { label: 'הרבה מעל קצב היעד', icon: '!!' },
};

/** The coloured Pace Status badge. Decorative: always shown next to a text label. */
export function StatusIcon({ status }: { status: PaceStatus }) {
  return (
    <span className={`status-icon status-${status}`} aria-hidden="true">
      {PACE_STATUS[status].icon}
    </span>
  );
}
