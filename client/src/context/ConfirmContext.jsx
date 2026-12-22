import { createContext, useCallback, useContext, useEffect, useState } from 'react';

const ConfirmContext = createContext(null);

/** Provider dialog konfirmasi bergaya DOLAN sebagai pengganti window.confirm bawaan browser. */
export function ConfirmProvider({ children }) {
  const [state, setState] = useState(null);

  const confirm = useCallback((options) => {
    const config = typeof options === 'string' ? { message: options } : options || {};
    return new Promise((resolve) => {
      setState({
        title: config.title || 'Konfirmasi',
        message: config.message || 'Lanjutkan tindakan ini?',
        confirmLabel: config.confirmLabel || 'Ya, lanjutkan',
        cancelLabel: config.cancelLabel || 'Batal',
        danger: Boolean(config.danger),
        resolve,
      });
    });
  }, []);

  const tutup = useCallback(
    (hasil) => {
      if (state) state.resolve(hasil);
      setState(null);
    },
    [state],
  );

  useEffect(() => {
    if (!state) return;
    const onKey = (e) => {
      if (e.key === 'Escape') tutup(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [state, tutup]);

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      {state && (
        <div
          className="dash-modal-backdrop dash-confirm-backdrop"
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="dash-confirm-title"
          aria-describedby="dash-confirm-msg"
          onClick={(e) => e.target === e.currentTarget && tutup(false)}
        >
          <div className="dash-modal dash-confirm-modal">
            <div className="dash-confirm-body">
              <h2 id="dash-confirm-title" className="dash-confirm-title">
                {state.title}
              </h2>
              <p id="dash-confirm-msg" className="dash-confirm-msg">
                {state.message}
              </p>
            </div>
            <div className="dash-confirm-actions">
              <button type="button" className="dash-btn dash-btn-secondary" onClick={() => tutup(false)}>
                {state.cancelLabel}
              </button>
              <button
                type="button"
                className={`dash-btn ${state.danger ? 'dash-btn-danger-solid' : 'dash-btn-primary'}`}
                onClick={() => tutup(true)}
                autoFocus
              >
                {state.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}
    </ConfirmContext.Provider>
  );
}

export function useConfirm() {
  const ctx = useContext(ConfirmContext);
  if (!ctx) throw new Error('useConfirm harus dipakai di dalam ConfirmProvider');
  return ctx;
}
