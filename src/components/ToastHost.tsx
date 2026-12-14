import { useCallback, useEffect, useRef, useState } from "react";
import { registerToastHost, type ToastItem } from "./toast";

/** Live region for `showToast`: keeps the latest three, newest last. */
export function ToastHost() {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const timers = useRef(new Map<number, number>());
  const dismiss = useCallback((id: number) => {
    window.clearTimeout(timers.current.get(id));
    timers.current.delete(id);
    setToasts((items) => items.filter((item) => item.id !== id));
  }, []);
  useEffect(() => {
    const pending = timers.current;
    const unregister = registerToastHost((toast) => {
      setToasts((items) => [...items.slice(-2), toast]);
      pending.set(
        toast.id,
        window.setTimeout(
          () => dismiss(toast.id),
          toast.duration ?? (toast.actionLabel ? 6500 : 4000),
        ),
      );
    });
    return () => {
      unregister();
      pending.forEach((timer) => window.clearTimeout(timer));
      pending.clear();
    };
  }, [dismiss]);
  return (
    <div className="toast-region" role="status" aria-live="polite">
      {toasts.map((toast) => (
        <div className={`toast ${toast.tone ?? "default"}`} key={toast.id}>
          <span>{toast.message}</span>
          {toast.actionLabel && (
            <button
              type="button"
              onClick={() => {
                dismiss(toast.id);
                void toast.onAction?.();
              }}
            >
              {toast.actionLabel}
            </button>
          )}
        </div>
      ))}
    </div>
  );
}
