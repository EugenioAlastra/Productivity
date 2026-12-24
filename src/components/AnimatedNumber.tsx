import { useEffect, useRef, useState } from "react";

const DURATION_MS = 650;

function motionAllowed() {
  return (
    document.documentElement.dataset.motion !== "off" &&
    typeof matchMedia === "function" &&
    !matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

/** Whole number that counts up or down to its new value instead of jumping. */
export function AnimatedNumber({ value }: { value: number }) {
  const [shown, setShown] = useState(value);
  const current = useRef(value);
  useEffect(() => {
    const from = current.current;
    if (from === value) return;
    let frame = 0;
    const startedAt = performance.now();
    const animate = motionAllowed();
    const step = (now: number) => {
      const progress = animate
        ? Math.min(1, Math.max(0, (now - startedAt) / DURATION_MS))
        : 1;
      const eased = 1 - (1 - progress) ** 3;
      current.current = Math.round(from + (value - from) * eased);
      setShown(current.current);
      if (progress < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [value]);
  return <>{shown}</>;
}
