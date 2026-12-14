import { useEffect, useState } from "react";
import type { Locale } from "../app/shared";
import { tx } from "../i18n/copy";
import { registerConfirmHost, type ConfirmRequest } from "./confirmAction";
import { Modal } from "./ui";

/** Renders the requests made through `confirmAction`, one at a time. */
export function ConfirmHost({ locale }: { locale: Locale }) {
  const [queue, setQueue] = useState<ConfirmRequest[]>([]);
  useEffect(
    () => registerConfirmHost((request) => setQueue((items) => [...items, request])),
    [],
  );
  const current = queue[0];
  if (!current) return null;
  const answer = (confirmed: boolean) => {
    current.resolve(confirmed);
    setQueue((items) => items.slice(1));
  };
  return (
    <Modal role="alertdialog" onClose={() => answer(false)}>
      <div className="confirm-dialog">
        <h2>{current.message}</h2>
        <footer>
          <button type="button" className="ghost" autoFocus onClick={() => answer(false)}>
            {tx(locale, "cancel")}
          </button>
          <button
            type="button"
            className={current.danger ? "danger-button" : "primary"}
            onClick={() => answer(true)}
          >
            {current.confirmLabel ?? tx(locale, "confirm")}
          </button>
        </footer>
      </div>
    </Modal>
  );
}
