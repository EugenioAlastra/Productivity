export interface ToastOptions {
  message: string;
  /** Optional action, e.g. "Undo". */
  actionLabel?: string;
  onAction?: () => void | Promise<void>;
  /** Milliseconds visible; default 5000 (6500 with an action). */
  duration?: number;
  tone?: "default" | "celebrate";
}

export interface ToastItem extends ToastOptions {
  id: number;
}

let nextId = 1;
let host: ((toast: ToastItem) => void) | undefined;

export function registerToastHost(listener: (toast: ToastItem) => void) {
  host = listener;
  return () => {
    if (host === listener) host = undefined;
  };
}

/** Shows a non-blocking message at the bottom of the screen. */
export function showToast(options: ToastOptions) {
  host?.({ ...options, id: nextId++ });
}
