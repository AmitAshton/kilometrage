import { useState } from 'react';
import { analyzeLease } from './domain';
import { loadState, saveState, type AppState } from './storage';
import { Dashboard } from './ui/Dashboard';
import { FirstReadingScreen } from './ui/FirstReadingScreen';
import { SetupScreen } from './ui/SetupScreen';

export function App() {
  const [state, setState] = useState<AppState | undefined>(() => loadState());

  function update(next: AppState) {
    saveState(next);
    setState(next);
  }

  return (
    <div className="app">
      <header className="app-header">
        <h1>קילומטראז׳</h1>
      </header>
      <main className="app-content">
        <Screen state={state} onChange={update} />
      </main>
    </div>
  );
}

function Screen({ state, onChange }: { state: AppState | undefined; onChange: (s: AppState) => void }) {
  if (!state) return <SetupScreen onSubmit={(lease) => onChange({ lease, readings: [] })} />;
  const snapshot = analyzeLease(state.lease, state.readings);
  if (!snapshot) {
    return (
      <FirstReadingScreen lease={state.lease} onSubmit={(reading) => onChange({ ...state, readings: [reading] })} />
    );
  }
  return <Dashboard snapshot={snapshot} />;
}
