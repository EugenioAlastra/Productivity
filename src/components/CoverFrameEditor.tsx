import type React from "react";
import { useRef } from "react";
import { Move, ZoomIn } from "lucide-react";
import type { Locale } from "../app/shared";
import {
  type CoverFrame,
  coverFrame,
  coverStyle,
  DEFAULT_FRAME,
  MAX_ZOOM,
  panFrame,
} from "../coverFrame";
import { tx } from "../i18n/copy";

const KEY_STEP = 12;
const KEYS: Record<string, [number, number]> = {
  ArrowLeft: [KEY_STEP, 0],
  ArrowRight: [-KEY_STEP, 0],
  ArrowUp: [0, KEY_STEP],
  ArrowDown: [0, -KEY_STEP],
};

/** Drag to place, pinch or slider to zoom, arrow keys as an alternative. */
export function CoverFrameEditor({
  locale,
  src,
  title,
  value,
  onChange,
}: {
  locale: Locale;
  src: string;
  title: string;
  value: CoverFrame;
  onChange: (frame: CoverFrame) => void;
}) {
  const imageRef = useRef<HTMLImageElement>(null);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  // Several moves can arrive before the next render.
  const latest = useRef(value);
  latest.current = value;
  const apply = (next: CoverFrame) => {
    latest.current = coverFrame(next);
    onChange(latest.current);
  };
  const pan = (dx: number, dy: number) => {
    const image = imageRef.current;
    const space = image?.parentElement;
    if (!image || !space) return;
    apply(
      panFrame(
        latest.current,
        dx,
        dy,
        { width: space.clientWidth, height: space.clientHeight },
        { width: image.naturalWidth, height: image.naturalHeight },
      ),
    );
  };
  const gesture = () => {
    const [a, b] = [...pointers.current.values()];
    return b
      ? {
          x: (a.x + b.x) / 2,
          y: (a.y + b.y) / 2,
          distance: Math.hypot(a.x - b.x, a.y - b.y),
        }
      : { ...a, distance: 0 };
  };
  const move = (event: React.PointerEvent) => {
    if (!pointers.current.has(event.pointerId)) return;
    const before = gesture();
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    const after = gesture();
    if (before.distance && after.distance)
      apply({
        ...latest.current,
        zoom: (latest.current.zoom * after.distance) / before.distance,
      });
    pan(after.x - before.x, after.y - before.y);
  };
  const release = (event: React.PointerEvent) =>
    pointers.current.delete(event.pointerId);
  const style = coverStyle(value);
  return (
    <div className="cover-editor">
      <small className="cover-editor-help">
        <Move aria-hidden="true" />
        {tx(locale, "framePhotoHelp")}
      </small>
      <div
        className="area-cover cover-editor-space"
        role="group"
        tabIndex={0}
        aria-label={tx(locale, "framePhoto")}
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId);
          pointers.current.set(event.pointerId, {
            x: event.clientX,
            y: event.clientY,
          });
        }}
        onPointerMove={move}
        onPointerUp={release}
        onPointerCancel={release}
        onLostPointerCapture={release}
        onKeyDown={(event) => {
          const step = KEYS[event.key];
          if (!step) return;
          event.preventDefault();
          pan(...step);
        }}
      >
        <img ref={imageRef} src={src} alt="" draggable={false} style={style} />
        <strong>{title}</strong>
      </div>
      <div className="cover-editor-zoom">
        <ZoomIn aria-hidden="true" />
        <input
          type="range"
          min="1"
          max={MAX_ZOOM}
          step="0.01"
          value={value.zoom}
          aria-label={tx(locale, "photoZoom")}
          onChange={(event) =>
            apply({ ...latest.current, zoom: Number(event.target.value) })
          }
        />
        <button
          type="button"
          className="text-button"
          onClick={() => apply(DEFAULT_FRAME)}
        >
          {tx(locale, "resetFrame")}
        </button>
      </div>
      <small>{tx(locale, "photoWidePreview")}</small>
      <div className="area-cover cover-editor-wide" aria-hidden="true">
        <img src={src} alt="" style={style} />
      </div>
    </div>
  );
}
