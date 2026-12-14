import { useRef, useState } from "react";
import { createId, db } from "../db";
import { type Profile, quarterFor } from "../domain";
import { DateInput } from "../components/ui";
import {
  SETUP_VERSION,
  colors,
  rebalanceGoalWeights,
  withTimeout,
} from "../app/shared";
import { tx } from "../i18n/copy";

export function Onboarding({ profile }: { profile: Profile }) {
  const locale = profile.language;
  const quarter = quarterFor();
  const [nickname, setNickname] = useState(profile.nickname);
  const [areaName, setAreaName] = useState("");
  const [desiredState, setDesiredState] = useState("");
  const [areaId] = useState(createId);
  const [step, setStep] = useState<1 | 2>(1);
  const [goalName, setGoalName] = useState("");
  const [goalDate, setGoalDate] = useState(quarter.endsAt);
  const [habitNames, setHabitNames] = useState(["", "", ""]);
  const goalDateValid =
    goalDate >= quarter.startsAt && goalDate <= quarter.endsAt;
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
          [db.profiles, db.quarters, db.areas, db.projects, db.habits],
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
            if (areaName.trim() && goalName.trim() && goalDateValid)
              await db.projects.put({
                id: createId(),
                areaId,
                name: goalName.trim(),
                endDate: goalDate,
                originalEndDate: goalDate,
                measurableResult: "",
                completionCriteria: "",
                progressOverride: 0,
                completed: false,
                archived: false,
                weight: 100,
                quarterIds: [quarter.id],
                createdAt: now,
              });
            if (areaName.trim())
              for (const name of habitNames.map((value) => value.trim()).filter(Boolean))
                await db.habits.put({
                  id: createId(),
                  name,
                  areaId,
                  frequency: "daily",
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
      if (areaName.trim() && goalName.trim())
        await rebalanceGoalWeights(areaId, quarter.id).catch(() => undefined);
      setSaving(false);
      savingRef.current = false;
    } catch (error) {
      if (import.meta.env.DEV)
        console.error("Onboarding save failed", {
          type: error instanceof Error ? error.name : "UnknownError",
          message: error instanceof Error ? error.message : String(error),
        });
      setSaveError(
        tx(locale, "onboardingSaveError"),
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
      {step === 2 ? (
        <section className="setup-card">
          <p className="eyebrow">{tx(locale, "onboardingStep2")}</p>
          <h1>{tx(locale, "onboardingStartTitle")}</h1>
          <p>{tx(locale, "onboardingStartHint")}</p>
          <label>
            {tx(locale, "firstGoalOptional")}
            <input
              autoFocus
              placeholder={tx(locale, "firstGoalPlaceholder")}
              value={goalName}
              onChange={(event) => setGoalName(event.target.value)}
            />
          </label>
          {goalName.trim() && (
            <label>
              {tx(locale, "deadline")}
              <DateInput value={goalDate} onChange={setGoalDate} />
            </label>
          )}
          <fieldset className="onboarding-habits">
            <legend>{tx(locale, "firstHabitsOptional")}</legend>
            {habitNames.map((value, index) => (
              <input
                key={index}
                aria-label={`${tx(locale, "habit")} ${index + 1}`}
                placeholder={tx(locale, `habitExample${index + 1}` as "habitExample1")}
                value={value}
                onChange={(event) =>
                  setHabitNames((current) =>
                    current.map((item, position) =>
                      position === index ? event.target.value : item,
                    ),
                  )
                }
              />
            ))}
          </fieldset>
          <div className="toolbar-actions">
            <button type="button" className="ghost" onClick={() => setStep(1)}>
              {tx(locale, "back")}
            </button>
            <button
              type="button"
              className="primary"
              disabled={saving || (Boolean(goalName.trim()) && !goalDateValid)}
              aria-busy={saving}
              onClick={() => void finish()}
            >
              {saving
                ? tx(locale, "savingSetup")
                : tx(locale, "enterProductivity")}
            </button>
          </div>
          {saveError && (
            <p className="setup-error" role="alert">
              {saveError}
            </p>
          )}
        </section>
      ) : (
      <section className="setup-card">
        <h1>
          {tx(locale, "setupQuarterTitle")}
        </h1>
        <p>
          {tx(locale, "setupQuarterHint")}
        </p>
        <label>
          {tx(locale, "nameOrNickname")}
          <input
            autoFocus
            value={nickname}
            onChange={(event) => setNickname(event.target.value)}
          />
        </label>
        <label>
          {tx(locale, "firstArea")}
          <input
            placeholder={tx(locale, "firstAreaPlaceholder")}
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
          onClick={() => (areaName.trim() ? setStep(2) : void finish())}
        >
          {saving
            ? tx(locale, "savingSetup")
            : areaName.trim()
              ? tx(locale, "continue")
              : tx(locale, "enterProductivity")}
        </button>
        {saveError && (
          <p className="setup-error" role="alert">
            {saveError}
          </p>
        )}
      </section>
      )}
    </main>
  );
}
