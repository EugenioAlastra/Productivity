import type { CoverImage } from "./domain";

/** How a cover photo sits inside its space. */
export interface CoverFrame {
  /** Visible part, from 0 (left/top edge) to 100 (right/bottom edge). */
  x: number;
  y: number;
  /** 1 fills the space exactly; it never goes below, so no gaps appear. */
  zoom: number;
}
export interface Size {
  width: number;
  height: number;
}

export const DEFAULT_FRAME: CoverFrame = { x: 50, y: 50, zoom: 1 };
export const MAX_ZOOM = 4;

function clamp(value: unknown, min: number, max: number, fallback: number) {
  return typeof value === "number" && Number.isFinite(value)
    ? Math.min(max, Math.max(min, value))
    : fallback;
}

/** Fills missing or invalid values (older photos, edited backups). */
export function coverFrame(
  image?: Partial<Pick<CoverImage, "x" | "y" | "zoom">>,
): CoverFrame {
  return {
    x: clamp(image?.x, 0, 100, DEFAULT_FRAME.x),
    y: clamp(image?.y, 0, 100, DEFAULT_FRAME.y),
    zoom: clamp(image?.zoom, 1, MAX_ZOOM, DEFAULT_FRAME.zoom),
  };
}

/**
 * Scaling from the same point used to align the photo keeps every edge
 * outside the space, whatever its proportions are on each screen.
 */
export function coverStyle({ x, y, zoom }: CoverFrame) {
  const point = `${x}% ${y}%`;
  return {
    objectPosition: point,
    transformOrigin: point,
    transform: `scale(${zoom})`,
  };
}

/** Moves the photo with the finger: `dx`/`dy` are screen pixels. */
export function panFrame(
  frame: CoverFrame,
  dx: number,
  dy: number,
  space: Size,
  photo: Size,
): CoverFrame {
  if (!photo.width || !photo.height) return frame;
  const scale =
    Math.max(space.width / photo.width, space.height / photo.height) *
    frame.zoom;
  const hiddenX = photo.width * scale - space.width;
  const hiddenY = photo.height * scale - space.height;
  return coverFrame({
    // Without hidden part on an axis there is nothing to move there.
    x: hiddenX > 0.5 ? frame.x - (dx / hiddenX) * 100 : frame.x,
    y: hiddenY > 0.5 ? frame.y - (dy / hiddenY) * 100 : frame.y,
    zoom: frame.zoom,
  });
}
