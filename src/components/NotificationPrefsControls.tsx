import {
  DEFAULT_NOTIFICATION_PREFS,
  type NotificationPrefs,
  type Profile,
} from "../domain";
import { updateProfile } from "../app/shared";
import { tx, type CopyKey } from "../i18n/copy";

const ROWS: {
  toggle: keyof NotificationPrefs;
  time: keyof NotificationPrefs;
  label: CopyKey;
  help: CopyKey;
}[] = [
  { toggle: "goalReminders", time: "goalReminderTime", label: "prefGoalReminders", help: "prefGoalRemindersHelp" },
  { toggle: "habitReminder", time: "habitReminderTime", label: "prefHabitReminder", help: "prefHabitReminderHelp" },
  { toggle: "morningSummary", time: "morningSummaryTime", label: "prefMorningSummary", help: "prefMorningSummaryHelp" },
];

/** Notification preferences, stored in the synced profile and read by the server dispatcher. */
export function NotificationPrefsControls({ profile }: { profile: Profile }) {
  const locale = profile.language;
  const prefs = { ...DEFAULT_NOTIFICATION_PREFS, ...profile.notificationPrefs };
  const save = (patch: Partial<NotificationPrefs>) =>
    void updateProfile({ notificationPrefs: { ...prefs, ...patch } });
  const quiet = Boolean(profile.quietHoursStart && profile.quietHoursEnd);
  return (
    <div className="notification-prefs">
      {ROWS.map((row) => (
        <div className="notification-pref" key={row.toggle}>
          <label className="toggle-line">
            <input
              type="checkbox"
              checked={Boolean(prefs[row.toggle])}
              onChange={(event) => save({ [row.toggle]: event.target.checked })}
            />
            <span>
              <strong>{tx(locale, row.label)}</strong>
              <small>{tx(locale, row.help)}</small>
            </span>
          </label>
          <input
            type="time"
            aria-label={`${tx(locale, row.label)}: ${tx(locale, "time")}`}
            value={String(prefs[row.time])}
            disabled={!prefs[row.toggle]}
            onChange={(event) => event.target.value && save({ [row.time]: event.target.value })}
          />
        </div>
      ))}
      <div className="notification-pref">
        <label className="toggle-line">
          <input
            type="checkbox"
            checked={quiet}
            onChange={(event) =>
              void updateProfile(
                event.target.checked
                  ? { quietHoursStart: "22:00", quietHoursEnd: "07:00" }
                  : { quietHoursStart: undefined, quietHoursEnd: undefined },
              )
            }
          />
          <span>
            <strong>{tx(locale, "quietHours")}</strong>
            <small>{tx(locale, "quietHoursHelp")}</small>
          </span>
        </label>
        {quiet && (
          <span className="quiet-range">
            <input
              type="time"
              aria-label={tx(locale, "quietFrom")}
              value={profile.quietHoursStart}
              onChange={(event) =>
                event.target.value && void updateProfile({ quietHoursStart: event.target.value })
              }
            />
            <input
              type="time"
              aria-label={tx(locale, "quietTo")}
              value={profile.quietHoursEnd}
              onChange={(event) =>
                event.target.value && void updateProfile({ quietHoursEnd: event.target.value })
              }
            />
          </span>
        )}
      </div>
    </div>
  );
}
