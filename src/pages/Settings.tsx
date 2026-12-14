import { useEffect, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import {
  Archive,
  Download,
  Languages,
  Moon,
  Palette,
  Settings,
  Share2,
  Sparkles,
  Sun,
  Volume2,
} from "lucide-react";
import { db } from "../db";
import { type Profile } from "../domain";
import { normalizeHexColor } from "../color";
import {
  disableGoalPushNotifications,
  enableGoalPushNotifications,
  sendTestGoalPush,
  syncPushSubscriptionSettings,
} from "../pushNotifications";
import { NotificationPrefsControls } from "../components/NotificationPrefsControls";
import { BackupImport } from "../components/BackupImport";
import {
  type Locale,
  exportData,
  rebalanceGoalWeights,
  shareProductivity,
  updateProfile,
} from "../app/shared";
import { ThemeButton } from "../components/ui";
import { tx } from "../i18n/copy";

export function SettingsPage({ profile }: { profile: Profile }) {
  const locale = profile.language;
  const [notificationStatus, setNotificationStatus] = useState<
    NotificationPermission | "unsupported" | "unconfigured"
  >(() =>
    typeof Notification === "undefined"
      ? "unsupported"
      : Notification.permission,
  );
  const [pushTestStatus, setPushTestStatus] = useState<"idle" | "sending" | "sent" | "failed">("idle");
  const archived =
    useLiveQuery(
      () => db.projects.filter((project) => project.archived).toArray(),
      [],
    ) ?? [];
  return (
    <>
      <header className="page-header compact-header">
        <div>
          <p className="eyebrow">{tx(locale, "preferences")}</p>
          <h1>{tx(locale, "settings")}</h1>
        </div>
      </header>
      <div className="settings-grid compact-cards">
        <section className="panel">
          <Palette />
          <h2>{tx(locale, "appearance")}</h2>
          <div className="theme-controls">
            <ThemeButton
              locale={locale}
              value="light"
              current={profile.theme}
              icon={<Sun />}
            />
            <ThemeButton
              locale={locale}
              value="dark"
              current={profile.theme}
              icon={<Moon />}
            />
            <ThemeButton
              locale={locale}
              value="system"
              current={profile.theme}
              icon={<Settings />}
            />
          </div>
          <AppearanceColorControls profile={profile} />
        </section>
        <section className="panel">
          <Languages />
          <h2>{tx(locale, "language")}</h2>
          <select
            aria-label={tx(locale, "language")}
            value={locale}
            onChange={(event) => {
              const language = event.target.value as Locale;
              void updateProfile({ language });
              void syncPushSubscriptionSettings(language).catch(() => undefined);
            }}
          >
            <option value="es">Español</option>
            <option value="en">English</option>
          </select>
        </section>
        <section className="panel">
          <Volume2 />
          <h2>{tx(locale, "notifications")}</h2>
          <p>{tx(locale, "notificationHelp")}</p>
          <label className="toggle-line">
            <input
              type="checkbox"
              checked={
                profile.notificationsEnabled && notificationStatus === "granted"
              }
              onChange={(event) => {
                if (!event.target.checked) {
                  void disableGoalPushNotifications().catch(() => undefined);
                  void updateProfile({ notificationsEnabled: false });
                  return;
                }
                void enableGoalPushNotifications(locale)
                  .then((permission) => {
                    setNotificationStatus(permission);
                    void updateProfile({ notificationsEnabled: permission === "granted" });
                  })
                  .catch(() => {
                    setNotificationStatus("unconfigured");
                    void updateProfile({ notificationsEnabled: false });
                  });
              }}
            />
            {tx(locale, "enableNotifications")}
          </label>
          {notificationStatus === "denied" && (
            <small role="status">{tx(locale, "notificationDenied")}</small>
          )}
          {notificationStatus === "unsupported" && (
            <small role="status">{tx(locale, "notificationUnsupported")}</small>
          )}
          {notificationStatus === "unconfigured" && (
            <small role="status">{tx(locale, "notificationUnconfigured")}</small>
          )}
          {profile.notificationsEnabled && notificationStatus === "granted" && (
            <>
              <small>{tx(locale, "notificationsWhereHelp")}</small>
              <NotificationPrefsControls profile={profile} />
            </>
          )}
          {profile.notificationsEnabled && notificationStatus === "granted" && (
            <button
              type="button"
              className="ghost fit"
              disabled={pushTestStatus === "sending"}
              onClick={() => {
                setPushTestStatus("sending");
                void sendTestGoalPush()
                  .then(() => setPushTestStatus("sent"))
                  .catch(() => setPushTestStatus("failed"));
              }}
            >
              {tx(locale, "testNotification")}
            </button>
          )}
          {pushTestStatus === "sent" && (
            <small role="status">{tx(locale, "testNotificationSent")}</small>
          )}
          {pushTestStatus === "failed" && (
            <small role="alert">{tx(locale, "testNotificationFailed")}</small>
          )}
        </section>
        <section className="panel">
          <Sparkles />
          <h2>{tx(locale, "experience")}</h2>
          <label className="toggle-line">
            <input
              type="checkbox"
              checked={profile.hapticsEnabled !== false}
              onChange={(event) => void updateProfile({ hapticsEnabled: event.target.checked })}
            />
            {tx(locale, "hapticsToggle")}
          </label>
          <label className="toggle-line">
            <input
              type="checkbox"
              checked={profile.animationsEnabled !== false}
              onChange={(event) => void updateProfile({ animationsEnabled: event.target.checked })}
            />
            <span>
              {tx(locale, "animationsToggle")}
              <small>{tx(locale, "animationsHelp")}</small>
            </span>
          </label>
        </section>
        <section className="panel">
          <Download />
          <h2>{tx(locale, "data")}</h2>
          <button className="ghost" onClick={() => void exportData()}>
            <Download />
            {tx(locale, "export")}
          </button>
          <BackupImport locale={locale} />
          <button
            className="ghost"
            onClick={() => void shareProductivity(locale)}
          >
            <Share2 />
            {tx(locale, "share")}
          </button>
        </section>
        {archived.length > 0 && (
          <section className="panel">
            <Archive />
            <h2>{tx(locale, "archivedGoals")}</h2>
            {archived.map((goal) => (
              <div className="stat-row" key={goal.id}>
                <span>{goal.name}</span>
                <button
                  className="text-button"
                  onClick={() =>
                    void db.projects
                      .update(goal.id, { archived: false })
                      .then(() =>
                        rebalanceGoalWeights(goal.areaId, goal.quarterIds?.[0]),
                      )
                  }
                >
                  {tx(locale, "restore")}
                </button>
              </div>
            ))}
          </section>
        )}
      </div>
    </>
  );
}
export function AppearanceColorControls({ profile }: { profile: Profile }) {
  const locale = profile.language;
  const background = profile.background ??
    (profile.theme === "light" ? "#f4f1e9" : "#11120f");

  return (
    <div className="appearance-color-controls">
      <HexColorControl
        id="accent"
        label={tx(locale, "accent")}
        hexLabel={tx(locale, "hexColor")}
        invalidMessage={tx(locale, "invalidHexColor")}
        value={profile.accent}
        placeholder="#c7a75a"
        onCommit={(accent) => void updateProfile({ accent })}
      />
      <HexColorControl
        id="background"
        label={tx(locale, "backgroundColor")}
        hexLabel={tx(locale, "hexColor")}
        invalidMessage={tx(locale, "invalidHexColor")}
        value={background}
        placeholder="#11120f"
        onCommit={(nextBackground) =>
          void updateProfile({ background: nextBackground })
        }
      />
    </div>
  );
}
export function HexColorControl({
  id,
  label,
  hexLabel,
  invalidMessage,
  value,
  placeholder,
  onCommit,
}: {
  id: string;
  label: string;
  hexLabel: string;
  invalidMessage: string;
  value: string;
  placeholder: string;
  onCommit: (value: string) => void;
}) {
  const [hexValue, setHexValue] = useState(value);
  const [invalid, setInvalid] = useState(false);

  useEffect(() => {
    setHexValue(value);
    setInvalid(false);
  }, [value]);

  const commitHexColor = () => {
    const normalized = normalizeHexColor(hexValue);
    if (!normalized) {
      setInvalid(true);
      return;
    }
    setHexValue(normalized);
    setInvalid(false);
    if (normalized !== value) onCommit(normalized);
  };

  return (
    <div className="hex-color-control">
      <label htmlFor={`${id}-color-picker`}>
        {label}
        <input
          id={`${id}-color-picker`}
          type="color"
          value={value}
          onChange={(event) => onCommit(event.target.value)}
        />
      </label>
      <label htmlFor={`${id}-hex-input`}>
        {hexLabel}
        <input
          id={`${id}-hex-input`}
          type="text"
          value={hexValue}
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          maxLength={7}
          placeholder={placeholder}
          aria-invalid={invalid}
          aria-describedby={invalid ? `${id}-hex-error` : undefined}
          onChange={(event) => {
            setHexValue(event.target.value);
            setInvalid(false);
          }}
          onBlur={commitHexColor}
          onKeyDown={(event) => {
            if (event.key === "Enter") event.currentTarget.blur();
          }}
        />
      </label>
      {invalid && (
        <small id={`${id}-hex-error`} className="field-error" role="alert">
          {invalidMessage}
        </small>
      )}
    </div>
  );
}
