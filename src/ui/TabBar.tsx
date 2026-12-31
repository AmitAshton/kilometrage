export type View = 'dashboard' | 'readings' | 'settings';

const TABS: { view: View; label: string }[] = [
  { view: 'dashboard', label: 'לוח בקרה' },
  { view: 'readings', label: 'יומן קריאות' },
  { view: 'settings', label: 'הגדרות' },
];

/** iOS-style bottom tab bar switching between screens. */
export function TabBar({ view, onChange }: { view: View; onChange: (view: View) => void }) {
  return (
    <nav className="tab-bar" aria-label="ניווט">
      {TABS.map((tab) => (
        <button
          key={tab.view}
          type="button"
          className="tab"
          aria-current={tab.view === view ? 'page' : undefined}
          onClick={() => onChange(tab.view)}
        >
          {tab.label}
        </button>
      ))}
    </nav>
  );
}
