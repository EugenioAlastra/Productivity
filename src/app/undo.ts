import { showToast } from "../components/toast";
import { tx } from "../i18n/copy";
import type { Locale } from "./shared";

/**
 * Runs a reversible action right away and offers "Undo" in a toast instead of
 * asking for confirmation first. `perform` returns the function that restores
 * the previous state.
 */
export async function runWithUndo(
  locale: Locale,
  message: string,
  perform: () => Promise<() => Promise<unknown>>,
) {
  const restore = await perform();
  showToast({
    message,
    actionLabel: tx(locale, "undo"),
    onAction: async () => {
      await restore();
      showToast({ message: tx(locale, "undone"), duration: 2500 });
    },
  });
}
