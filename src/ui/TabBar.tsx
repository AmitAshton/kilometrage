import { Icon, type IconName } from './Icon';

export type View = 'dashboard' | 'readings' | 'settings';

const TABS: { view: View; label: string; icon: IconName }[] = [
  { view: 'dashboard', label: 'לוח בקרה', icon: 'gauge' },
  { view: 'readings', label: 'יומן קריאות', icon: 'list' },
  { view: 'settings', label: 'הגדרות', icon: 'settings' },
];

/** Floating bottom tab bar; a pill slides behind the active tab. */
export function TabBar({ view, onChange }: { view: View; onChange: (view: View) => void }) {
  const index = TABS.findIndex((t) => t.view === view);
  return (
    <nav className="tab-bar" aria-label="ניווט">
      <div className="tab-bar-inner" style={{ ['--tab-index' as string]: index, ['--tab-count' as string]: TABS.length }}>
        <span className="tab-indicator" aria-hidden="true" />
        {TABS.map((tab) => (
          <button
            key={tab.view}
            type="button"
            className="tab"
            aria-current={tab.view === view ? 'page' : undefined}
            onClick={() => onChange(tab.view)}
          >
            <Icon name={tab.icon} size={22} />
            <span>{tab.label}</span>
          </button>
        ))}
      </div>
    </nav>
  );
}
