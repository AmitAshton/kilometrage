import { useCallback, useState } from 'react';
import { addReading, analyzeLease, buildLeaseChart, deleteReading, editReading, type ReadingLogResult } from './domain';
import { loadState, saveState, type AppState } from './storage';
import { Dashboard } from './ui/Dashboard';
import { FirstReadingScreen } from './ui/FirstReadingScreen';
import { Icon } from './ui/Icon';
import { QuickAddSheet } from './ui/QuickAddSheet';
import { ReadingsLogScreen } from './ui/ReadingsLogScreen';
import { SettingsScreen } from './ui/SettingsScreen';
import { SetupScreen } from './ui/SetupScreen';
import { TabBar, type View } from './ui/TabBar';
import { Toast } from './ui/Toast';

export function App() {
  const [state, setState] = useState<AppState | undefined>(() => loadState());
  const [view, setView] = useState<View>('dashboard');
  const [quickAdd, setQuickAdd] = useState(false);
  const [toast, setToast] = useState<string>();
  const clearToast = useCallback(() => setToast(undefined), []);

  function update(next: AppState) {
    saveState(next);
    setState(next);
  }

  // Settings must be reachable as soon as a Lease exists, even before the first reading.
  const showTabs = state !== undefined;
  const showQuickAdd = state !== undefined && view === 'dashboard' && state.readings.length > 0;

  return (
    <div className={showTabs ? 'app app-with-tabs' : 'app'}>
      <div className="aurora" aria-hidden="true" />
      <header className="app-header">
        <h1>קילומטראז׳</h1>
      </header>
      <main className="app-content" key={state ? view : 'setup'}>
        <Screen state={state} view={view} onChange={update} onReadingAdded={() => setToast('הקריאה נשמרה')} />
      </main>
      {showQuickAdd && (
        <>
          <button type="button" className="fab" onClick={() => setQuickAdd(true)}>
            <Icon name="plus" size={22} />
            <span>קריאה חדשה</span>
          </button>
          <QuickAddSheet
            open={quickAdd}
            onClose={() => setQuickAdd(false)}
            onSubmit={(reading) => {
              const result = addReading(state.lease, state.readings, reading);
              if (!result.ok) return result.error;
              update({ ...state, readings: result.log });
              setToast('הקריאה נשמרה');
              return undefined;
            }}
          />
        </>
      )}
      <Toast message={toast} onDone={clearToast} />
      {showTabs && <TabBar view={view} onChange={setView} />}
    </div>
  );
}

interface ScreenProps {
  state: AppState | undefined;
  view: View;
  onChange: (s: AppState) => void;
  onReadingAdded: () => void;
}

function Screen({ state, view, onChange, onReadingAdded }: ScreenProps) {
  if (!state) return <SetupScreen onSubmit={(lease) => onChange({ lease, readings: [] })} onRestore={onChange} />;
  if (view === 'settings') return <SettingsScreen state={state} onChange={onChange} />;

  /** Saves a new log, or hands the typed error back to the form. */
  function apply(result: ReadingLogResult) {
    if (!result.ok) return result.error;
    onChange({ ...state!, readings: result.log });
    return undefined;
  }
  const add = (reading: Parameters<typeof addReading>[2]) => {
    const error = apply(addReading(state.lease, state.readings, reading));
    if (!error) onReadingAdded();
    return error;
  };

  if (state.readings.length === 0) return <FirstReadingScreen onSubmit={add} />;

  if (view === 'readings') {
    return (
      <ReadingsLogScreen
        readings={state.readings}
        onAdd={add}
        onEdit={(originalDate, reading) => apply(editReading(state.lease, state.readings, originalDate, reading))}
        onDelete={(date) => apply(deleteReading(state.readings, date))}
      />
    );
  }

  // Undefined when every reading conflicts with the Lease (listed in Settings).
  const snapshot = analyzeLease(state.lease, state.readings);
  if (!snapshot) return <FirstReadingScreen onSubmit={add} />;
  return <Dashboard snapshot={snapshot} chart={buildLeaseChart(state.lease, state.readings)} />;
}
