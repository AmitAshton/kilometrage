import type { Lease } from '../domain';
import { LeaseForm } from './LeaseForm';

export function SetupScreen({ onSubmit }: { onSubmit: (lease: Lease) => void }) {
  return (
    <section aria-labelledby="setup-title" className="screen">
      <h2 id="setup-title">הגדרת הליסינג</h2>
      <p className="screen-intro">הזינו את פרטי חוזה הליסינג. אפשר לשנות אותם בהמשך.</p>
      <LeaseForm submitLabel="המשך" onSubmit={onSubmit} />
    </section>
  );
}
