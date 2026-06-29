import { createContext, useCallback, useContext, useState } from 'react';

const ToastContext = createContext(null);

let nextId = 1;

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const remove = useCallback((id) => {
    setToasts((t) => t.filter((x) => x.id !== id));
  }, []);

  const push = useCallback((toast) => {
    const id = nextId++;
    const t = { id, variant: 'info', timeout: 4500, ...toast };
    setToasts((cur) => [...cur, t]);
    if (t.timeout > 0) setTimeout(() => remove(id), t.timeout);
    return id;
  }, [remove]);

  const success = (message) => push({ variant: 'success', message });
  const error   = (message) => push({ variant: 'danger',  message });
  const warn    = (message) => push({ variant: 'warning', message });
  const info    = (message) => push({ variant: 'info',    message });

  return (
    <ToastContext.Provider value={{ push, success, error, warn, info, remove }}>
      {children}
      <div
        className="position-fixed top-0 end-0 p-3"
        style={{ zIndex: 1080, maxWidth: 380 }}
        aria-live="polite"
        aria-atomic="true"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`toast show align-items-center text-white border-0 mb-2 bg-${t.variant} shadow-lg`}
            role="alert"
          >
            <div className="d-flex">
              <div className="toast-body fw-medium">{t.message}</div>
              <button
                type="button"
                className="btn-close btn-close-white me-2 m-auto"
                onClick={() => remove(t.id)}
                aria-label="Close"
              />
            </div>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used inside ToastProvider');
  return ctx;
}
