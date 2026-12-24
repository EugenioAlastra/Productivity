import { useState } from "react";
import { ImagePlus } from "lucide-react";
import type { Locale } from "../app/shared";
import { isImageDataUrl, readCoverImage } from "../coverImage";
import { type CoverFrame, DEFAULT_FRAME } from "../coverFrame";
import { tx } from "../i18n/copy";
import { CoverFrameEditor } from "./CoverFrameEditor";

export function CoverImageField({
  locale,
  title,
  value,
  frame,
  onChange,
  onFrame,
}: {
  locale: Locale;
  title: string;
  value?: string;
  frame: CoverFrame;
  onChange: (value?: string) => void;
  onFrame: (frame: CoverFrame) => void;
}) {
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);
  return (
    <div className="cover-image-field">
      {isImageDataUrl(value) && (
        <CoverFrameEditor
          locale={locale}
          src={value}
          title={title}
          value={frame}
          onChange={onFrame}
        />
      )}
      <div className="toolbar-actions">
        <label className="ghost cover-image-button" aria-busy={busy}>
          <ImagePlus aria-hidden="true" />
          {tx(locale, value ? "changePhoto" : "addPhoto")}
          <input
            type="file"
            accept="image/*"
            disabled={busy}
            onChange={async (event) => {
              const input = event.target;
              const file = input.files?.[0];
              if (!file) return;
              setBusy(true);
              setError(false);
              try {
                onChange(await readCoverImage(file));
                onFrame(DEFAULT_FRAME);
              } catch {
                setError(true);
              } finally {
                setBusy(false);
                input.value = "";
              }
            }}
          />
        </label>
        {value && (
          <button
            type="button"
            className="text-button"
            onClick={() => onChange(undefined)}
          >
            {tx(locale, "removePhoto")}
          </button>
        )}
      </div>
      {error && (
        <p className="field-error" role="alert">
          {tx(locale, "photoError")}
        </p>
      )}
    </div>
  );
}
