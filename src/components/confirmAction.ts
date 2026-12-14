export interface ConfirmOptions {
  message: string;
  /** Label of the confirming button; defaults to "Confirm". */
  confirmLabel?: string;
  /** Destructive actions use the danger style. */
  danger?: boolean;
}

export interface ConfirmRequest extends ConfirmOptions {
  resolve: (confirmed: boolean) => void;
}

let host: ((request: ConfirmRequest) => void) | undefined;

/** Registers the mounted <ConfirmHost>. Returns the unregister function. */
export function registerConfirmHost(listener: (request: ConfirmRequest) => void) {
  host = listener;
  return () => {
    if (host === listener) host = undefined;
  };
}

/**
 * Asks the user to confirm an action with the app's own dialog. Falls back to
 * the browser dialog only if no host is mounted (e.g. outside the workspace).
 */
export function confirmAction(options: ConfirmOptions): Promise<boolean> {
  if (!host) return Promise.resolve(window.confirm(options.message));
  const current = host;
  return new Promise((resolve) => current({ ...options, resolve }));
}
