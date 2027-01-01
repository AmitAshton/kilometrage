import { useEffect } from 'react';
import { Icon } from './Icon';

/** A short confirmation that slides up above the tab bar and dismisses itself. */
export function Toast({ message, onDone }: { message: string | undefined; onDone: () => void }) {
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(onDone, 2400);
    return () => clearTimeout(timer);
  }, [message, onDone]);
  return (
    <div className="toast-region" aria-live="polite">
      {message && (
        <div key={message} className="toast">
          <Icon name="check" size={18} />
          {message}
        </div>
      )}
    </div>
  );
}
