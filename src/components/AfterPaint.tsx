import type React from "react";
import { startTransition, useEffect, useState } from "react";

/**
 * Content below the first screen: it is drawn right after the first frame, in
 * small pieces, so the section opens at once and touches are never blocked.
 */
export function AfterPaint({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const frame = requestAnimationFrame(() =>
      startTransition(() => setReady(true)),
    );
    return () => cancelAnimationFrame(frame);
  }, []);
  return ready ? <>{children}</> : null;
}
