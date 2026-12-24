/** Longest side of a stored cover photo, in pixels. */
export const IMAGE_MAX_SIDE = 1600;
/** Target size of the stored data URL (about 250 KB of image), sharp enough to zoom in. */
export const IMAGE_MAX_CHARS = 340_000;

export function fitWithin(width: number, height: number, maxSide: number) {
  const scale = Math.min(1, maxSide / Math.max(width, height));
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}

/** Only embedded pictures are shown, never remote addresses from a backup. */
export function isImageDataUrl(value: unknown): value is string {
  return (
    typeof value === "string" &&
    /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(value)
  );
}

/** Shrinks until it fits the size limit, first in quality and then in pixels. */
export function compressToLimit(
  render: (maxSide: number, quality: number) => string,
  maxChars = IMAGE_MAX_CHARS,
) {
  let result = "";
  for (const side of [IMAGE_MAX_SIDE, 1300, 1000, 800, 600, 400])
    for (const quality of [0.82, 0.7, 0.55]) {
      result = render(side, quality);
      if (result.length <= maxChars) return result;
    }
  return result;
}

/** Reads a photo from the device and returns a small JPEG data URL. */
export async function readCoverImage(file: Blob): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d");
    if (!context || !image.naturalWidth) throw new Error("invalid-image");
    const result = compressToLimit((side, quality) => {
      const size = fitWithin(image.naturalWidth, image.naturalHeight, side);
      canvas.width = size.width;
      canvas.height = size.height;
      // JPEG has no transparency: avoid a black background.
      context.fillStyle = "#fff";
      context.fillRect(0, 0, size.width, size.height);
      context.drawImage(image, 0, 0, size.width, size.height);
      return canvas.toDataURL("image/jpeg", quality);
    });
    if (!isImageDataUrl(result)) throw new Error("invalid-image");
    return result;
  } finally {
    URL.revokeObjectURL(url);
  }
}
