import { useState } from "react";
import { ImagePlus } from "lucide-react";
import type { Locale } from "../app/shared";
import { isImageDataUrl, readCoverImage } from "../coverImage";
import { tx } from "../i18n/copy";

export function CoverImageField({
  locale,
  value,
  onChange,
}: {
  locale: Locale;
  value?: string;
  onChange: (value?: string) => void;
}) {
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);
  return (
    <div className="cover-image-field">
      {isImageDataUrl(value) && <img src={value} alt="" />}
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
