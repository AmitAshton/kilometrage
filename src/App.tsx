import { useState } from 'react';
import { analyzeLease } from './domain';
import { loadState, saveState, type AppState } from './storage';
import { Dashboard } from './ui/Dashboard';
import { FirstReadingScreen } from './ui/FirstReadingScreen';
import { SettingsScreen } from './ui/SettingsScreen';
import { SetupScreen } from './ui/SetupScreen';

type View = 'main' | 'settings';

export function App() {
  const [state, setState] = useState<AppState | undefined>(() => loadState());
  const [view, setView] = useState<View>('main');

  function update(next: AppState) {
    saveState(next);
    setState(next);
  }

  return (
    <div className="app">
      <header className="app-header">
        <h1>קילומטראז׳</h1>
        {state && view === 'main' && (
          <button type="button" className="button-link" onClick={() => setView('settings')}>
            הגדרות
          </button>
        )}
      </header>
      <main className="app-content">
        {state && view === 'settings' ? (
          <SettingsScreen state={state} onChange={update} onBack={() => setView('main')} />
        ) : (
          <Screen state={state} onChange={update} />
        )}
      </main>
    </div>
  );
}

function Screen({ state, onChange }: { state: AppState | undefined; onChange: (s: AppState) => void }) {
  if (!state) return <SetupScreen onSubmit={(lease) => onChange({ lease, readings: [] })} onRestore={onChange} />;
  const snapshot = analyzeLease(state.lease, state.readings);
  if (!snapshot) {
    return (
      <FirstReadingScreen lease={state.lease} onSubmit={(reading) => onChange({ ...state, readings: [reading] })} />
    );
  }
  return <Dashboard snapshot={snapshot} />;
}
