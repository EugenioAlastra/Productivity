import { useRef, useState } from "react";
import { createId, db } from "../db";
import { type Profile, quarterFor } from "../domain";
import { SETUP_VERSION, colors, withTimeout } from "../app/shared";
import { tx } from "../i18n/copy";

export function Onboarding({ profile }: { profile: Profile }) {
  const locale = profile.language;
  const quarter = quarterFor();
  const [nickname, setNickname] = useState(profile.nickname);
  const [areaName, setAreaName] = useState("");
  const [desiredState, setDesiredState] = useState("");
  const [areaId] = useState(createId);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const savingRef = useRef(false);
  const finish = async () => {
    if (savingRef.current) return;
    savingRef.current = true;
    setSaving(true);
    setSaveError("");
    const now = new Date().toISOString();
    try {
      await withTimeout(
        db.transaction(
          "rw",
          [db.profiles, db.quarters, db.areas],
          async () => {
            await db.quarters.put({
              ...quarter,
              reviewCompleted: false,
              createdAt: now,
            });
            if (areaName.trim())
              await db.areas.put({
                id: areaId,
                quarterId: quarter.id,
                year: Number(quarter.id.slice(0, 4)),
                name: areaName.trim(),
                desiredState: desiredState.trim(),
                color: colors[0],
                archived: false,
                createdAt: now,
              });
            await db.profiles.put({
              ...profile,
              nickname: nickname.trim(),
              onboardingDone: true,
              setupVersion: SETUP_VERSION,
            });
          },
        ),
        12_000,
      );
      setSaving(false);
      savingRef.current = false;
    } catch (error) {
      if (import.meta.env.DEV)
        console.error("Onboarding save failed", {
          type: error instanceof Error ? error.name : "UnknownError",
          message: error instanceof Error ? error.message : String(error),
        });
      setSaveError(
        locale === "es"
          ? "No pudimos guardar la configuración. Intentá nuevamente."
          : "We couldn't save your setup. Please try again.",
      );
      setSaving(false);
      savingRef.current = false;
    }
  };
  return (
    <main className="setup-shell compact-setup">
      <div className="brand-row">
        <img
          className="brand-small"
          src="/assets/productivity-symbol-ui-v2.png"
          alt=""
        />
        <strong>Productivity</strong>
      </div>
      <section className="setup-card">
        <h1>
          {locale === "es" ? "Prepará tu trimestre" : "Set up your quarter"}
        </h1>
        <p>
          {locale === "es"
            ? "Empezá con tu nombre y una primera área. Podrás completar el resto después."
            : "Start with your name and one area. You can complete the rest later."}
        </p>
        <label>
          {locale === "es" ? "Nombre o apodo" : "Name or nickname"}
          <input
            autoFocus
            value={nickname}
            onChange={(event) => setNickname(event.target.value)}
          />
        </label>
        <label>
          {locale === "es" ? "Primera área" : "First area"}
          <input
            placeholder={locale === "es" ? "Ej.: Estudios" : "E.g. Studies"}
            value={areaName}
            onChange={(event) => setAreaName(event.target.value)}
          />
        </label>
        <label>
          {tx(locale, "desiredState")}
          <textarea
            value={desiredState}
            onChange={(event) => setDesiredState(event.target.value)}
          />
        </label>
        <button
          type="button"
          className="primary"
          disabled={!nickname.trim() || saving}
          aria-busy={saving}
          onClick={() => void finish()}
        >
          {saving
            ? locale === "es"
              ? "Guardando…"
              : "Saving…"
            : locale === "es"
              ? "Entrar a Productivity"
              : "Enter Productivity"}
        </button>
        {saveError && (
          <p className="setup-error" role="alert">
            {saveError}
          </p>
        )}
      </section>
    </main>
  );
}
