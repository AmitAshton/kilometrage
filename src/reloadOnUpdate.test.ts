import { reloadOnUpdate } from './reloadOnUpdate';

function setup({ controlled = true } = {}) {
  const serviceWorker = Object.assign(new EventTarget(), { controller: controlled ? {} : null });
  const reload = vi.fn();
  let time = 0;
  reloadOnUpdate({ serviceWorker, reload, now: () => time });
  return {
    reload,
    after: (ms: number) => (time += ms),
    takeOver: () => serviceWorker.dispatchEvent(new Event('controllerchange')),
  };
}

describe('reloadOnUpdate', () => {
  afterEach(() => (document.body.innerHTML = ''));

  it('reloads into a new deployment that takes over right after launch', () => {
    const app = setup();
    app.after(2_000);
    app.takeOver();
    expect(app.reload).toHaveBeenCalledOnce();
  });

  it('never reloads once a form has been touched, so no input is lost', () => {
    const app = setup();
    document.body.innerHTML = '<form><input /></form>';
    document.querySelector('input')!.dispatchEvent(new Event('input', { bubbles: true }));
    app.takeOver();
    expect(app.reload).not.toHaveBeenCalled();
  });

  it('leaves a long-running session alone; the update shows on the next launch', () => {
    const app = setup();
    app.after(60_000);
    app.takeOver();
    expect(app.reload).not.toHaveBeenCalled();
  });

  it('does not reload on the very first install', () => {
    const app = setup({ controlled: false });
    app.takeOver();
    expect(app.reload).not.toHaveBeenCalled();
  });
});
