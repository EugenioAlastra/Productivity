import type React from "react";
import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Flame,
  Minus,
  Plus,
  Trophy,
} from "lucide-react";
import { db } from "../db";
import {
  type Habit,
  type HabitLog,
  type Project,
  type Theme,
  habitKind,
  habitLogFor,
  newUserFinanceOpeningFields,
} from "../domain";
import { formatDisplayDate, parseDisplayDate } from "../dates";
import { monthName, navLabel } from "../app/format";
import {
  type Locale,
  type Tab,
  PROFILE_ID,
  updateProfile,
} from "../app/shared";
import { type CopyKey, tx, txf } from "../i18n/copy";
import { runWithUndo } from "../app/undo";
import { numberFormat } from "../app/intlCache";
import { AnimatedNumber } from "./AnimatedNumber";
import { habitFeedback } from "../app/habitFeedback";
import type { SingleHabitStreak } from "../habitAnalytics";

export function NavBadge({ count = 0 }: { count?: number }) {
  if (!count) return null;
  return (
    <b className="nav-badge" aria-hidden="true">
      {count > 9 ? "9+" : count}
    </b>
  );
}
export function Nav({
  tab,
  icon,
  label,
  badge,
  current,
  onClick,
  locale,
}: {
  tab: Tab;
  icon: React.ReactNode;
  label: CopyKey;
  badge?: number;
  current: Tab;
  onClick: (tab: Tab) => void;
  locale: Locale;
}) {
  return (
    <button
      className={`nav-button${tab === current ? " active" : ""}`}
      aria-label={badge ? navLabel(locale, label, badge) : undefined}
      onClick={() => onClick(tab)}
    >
      {icon}
      <span>{tx(locale, label)}</span>
      <NavBadge count={badge} />
    </button>
  );
}
export function StreakCounters({
  locale,
  currentDays,
  bestDays,
}: {
  locale: Locale;
  currentDays: number;
  bestDays: number;
}) {
  return (
    <div className="streak-counters">
      <StreakCounter
        locale={locale}
        days={currentDays}
        label="streak"
        className="current-streak-counter"
        icon={<Flame aria-hidden="true" />}
      />
      <StreakCounter
        locale={locale}
        days={bestDays}
        label="bestStreak"
        className="best-streak-counter"
        icon={<Trophy aria-hidden="true" />}
      />
    </div>
  );
}
export function StreakCounter({
  locale,
  days,
  label,
  className,
  icon,
}: {
  locale: Locale;
  days: number;
  label: "streak" | "bestStreak";
  className: string;
  icon: React.ReactNode;
}) {
  return (
    <div
      className={`streak-counter ${className}${days ? " lit" : ""}`}
      aria-label={`${tx(locale, label)}: ${days}`}
    >
      {icon}
      <span>{tx(locale, label)}</span>
      <strong><AnimatedNumber value={days} /></strong>
    </div>
  );
}
export function LegacyFinanceOpeningNotice({
  locale,
  visible,
}: {
  locale: Locale;
  visible: boolean;
}) {
  if (!visible) return null;

  return (
    <aside className="legacy-finance-notice" aria-live="polite">
      <div>
        <strong>{tx(locale, "legacyFinanceTitle")}</strong>
        <p>{tx(locale, "legacyFinanceHelp")}</p>
      </div>
      <div className="toolbar-actions">
        <button
          type="button"
          className="ghost"
          onClick={() =>
            void updateProfile({
              financeOpeningBalanceOrigin: "legacy-preserved",
            })
          }
        >
          {tx(locale, "keepLegacyBalances")}
        </button>
        <button
          type="button"
          className="primary"
          onClick={() =>
            void runWithUndo(locale, tx(locale, "financeResetToast"), async () => {
              const previous = await db.profiles.get(PROFILE_ID);
              await updateProfile({
                ...newUserFinanceOpeningFields(new Date().toISOString()),
                financeOpeningBalanceOrigin: "user-reset",
              });
              return async () => {
                if (previous) await db.profiles.put(previous);
              };
            })
          }
        >
          {tx(locale, "startFinanceAtZero")}
        </button>
      </div>
    </aside>
  );
}
export function MonthSelector({
  locale,
  year,
  month,
  now,
  allowFuture = false,
  onChange,
}: {
  locale: Locale;
  year: number;
  month: number;
  now: Date;
  allowFuture?: boolean;
  onChange: (year: number, month: number) => void;
}) {
  const selectedRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (matchMedia("(max-width: 900px)").matches)
      selectedRef.current?.scrollIntoView({
        behavior: "auto",
        block: "nearest",
        inline: "center",
      });
  }, [year, month]);
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth() + 1;
  const keyboard = (event: React.KeyboardEvent) => {
    if (event.key === "ArrowLeft")
      onChange(month === 1 ? year - 1 : year, month === 1 ? 12 : month - 1);
    if (
      event.key === "ArrowRight" &&
      (allowFuture || year < currentYear || month < currentMonth)
    )
      onChange(month === 12 ? year + 1 : year, month === 12 ? 1 : month + 1);
  };
  return (
    <section className="month-selector" onKeyDown={keyboard}>
      <div className="year-nav">
        <button
          className="icon-button"
          aria-label={tx(locale, "previousYear")}
          onClick={() => onChange(year - 1, month)}
        >
          <ChevronLeft />
        </button>
        <strong>{year}</strong>
        <button
          className="icon-button"
          aria-label={tx(locale, "nextYear")}
          disabled={!allowFuture && year >= currentYear}
          onClick={() =>
            onChange(
              year + 1,
              allowFuture ? month : Math.min(month, currentMonth),
            )
          }
        >
          <ChevronRight />
        </button>
        <button
          className="ghost"
          onClick={() => onChange(currentYear, currentMonth)}
        >
          {tx(locale, "currentMonth")}
        </button>
      </div>
      <div className="month-strip">
        {Array.from({ length: 12 }, (_, index) => {
          const value = index + 1;
          const disabled = !allowFuture && (
            year > currentYear ||
            (year === currentYear && value > currentMonth));
          return (
            <button
              ref={month === value ? selectedRef : undefined}
              key={value}
              disabled={disabled}
              aria-current={month === value ? "date" : undefined}
              onClick={() => onChange(year, value)}
            >
              {monthName(value, locale)}
            </button>
          );
        })}
      </div>
    </section>
  );
}
function formatAmount(value: number, locale: Locale) {
  return numberFormat(locale, { maximumFractionDigits: 2 }).format(value);
}
function HabitStreakBadge({
  streak,
  locale,
}: {
  streak?: SingleHabitStreak;
  locale: Locale;
}) {
  if (!streak?.count) return null;
  const weeks = streak.unit === "weeks";
  const label = txf(
    locale,
    weeks ? "habitStreakWeeks" : "habitStreakDays",
    { count: String(streak.count) },
  );
  return (
    <span className="habit-streak" role="img" aria-label={label} title={label}>
      <Flame aria-hidden="true" />
      {streak.count}
      {weeks && ` ${tx(locale, "weeksShort")}`}
    </span>
  );
}
export function HabitQuick({
  habit,
  project,
  date,
  log,
  locale,
  haptics = true,
  streak,
}: {
  habit: Habit;
  project?: Project;
  date: string;
  log?: HabitLog;
  locale: Locale;
  haptics?: boolean;
  streak?: SingleHabitStreak;
}) {
  const kind = habitKind(habit);
  const done = Boolean(log?.completed);
  const record = (value: number) => {
    const next = habitLogFor(habit, date, value);
    habitFeedback(next.completed && !done, haptics);
    return db.habitLogs.put(next);
  };
  if (kind === "check")
    return (
      <button
        className={`habit-quick${done ? " done" : ""}`}
        aria-pressed={done}
        onClick={() => void record(done ? 0 : 1)}
      >
        <span className="check-button">{done && <Check />}</span>
        <span>
          <strong>{habit.name}</strong>
          {project && <small>{project.name}</small>}
        </span>
        <HabitStreakBadge streak={streak} locale={locale} />
      </button>
    );
  const value = log?.value ?? 0;
  const target = habit.target ?? 0;
  const unit = habit.unit ? ` ${habit.unit}` : "";
  const progress =
    kind === "quantity" && target > 0
      ? Math.min(100, (value / target) * 100)
      : log
        ? 100
        : 0;
  const step = target >= 20 ? 5 : 1;
  return (
    <div
      className={`habit-quick habit-quick-amount${done ? " done" : ""}${
        kind === "reduce" && log && !done ? " over" : ""
      }`}
    >
      <button
        type="button"
        className="habit-quick-main"
        aria-pressed={done}
        onClick={() => {
          if (kind === "quantity") void record(done ? 0 : target);
          else if (log) void db.habitLogs.delete(log.id);
          else void record(0);
        }}
      >
        <span className="check-button">{done && <Check />}</span>
        <span>
          <strong>{habit.name}</strong>
          <small>
            {formatAmount(value, locale)}
            {" / "}
            {kind === "reduce" ? "≤ " : ""}
            {formatAmount(target, locale)}
            {unit}
            {project ? ` · ${project.name}` : ""}
          </small>
          <i className="habit-amount-bar" aria-hidden="true">
            <b style={{ width: `${progress}%` }} />
          </i>
        </span>
        <HabitStreakBadge streak={streak} locale={locale} />
      </button>
      <div className="habit-stepper">
        <button
          type="button"
          aria-label={`${tx(locale, "decrease")} ${habit.name}`}
          onClick={() => void record(Math.max(0, value - step))}
        >
          <Minus />
        </button>
        <button
          type="button"
          aria-label={`${tx(locale, "increase")} ${habit.name}`}
          onClick={() => void record(value + step)}
        >
          <Plus />
        </button>
      </div>
    </div>
  );
}
export function Metric({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone?: string;
}) {
  return (
    <div className={`metric ${tone ?? ""}`}>
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}
export function ProgressBar({ value, color }: { value: number; color: string }) {
  return (
    <div className="metric-line">
      <span />
      <div>
        <i style={{ width: `${value}%`, background: color }} />
      </div>
    </div>
  );
}
export function Empty({
  text,
  action,
  onAction,
}: {
  text: string;
  action?: string;
  onAction?: () => void;
}) {
  return (
    <div className="empty-state">
      <p>{text}</p>
      {action && (
        <button className="text-button" onClick={onAction}>
          {action}
        </button>
      )}
    </div>
  );
}
const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
/** Open dialogs, innermost last: only the top one reacts to the keyboard. */
const openModals: HTMLElement[] = [];

function focusableIn(node: HTMLElement) {
  return [...node.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(
    (element) => !element.closest("[aria-hidden='true']"),
  );
}

/**
 * Accessible dialog: Escape closes it, focus moves inside on open, Tab stays
 * inside while it is open and focus returns to the opener when it closes.
 * The first heading names the dialog.
 */
export function Modal({
  children,
  onClose,
  role = "dialog",
  initialFocus = "first",
}: {
  children: React.ReactNode;
  onClose: () => void;
  role?: "dialog" | "alertdialog";
  /** "dialog" keeps the keyboard closed when the first field has a good default. */
  initialFocus?: "first" | "dialog";
}) {
  const ref = useRef<HTMLElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const headingId = useId();
  // Captured while rendering: by the time effects run, an autoFocus field
  // inside the dialog already holds the focus.
  const [opener] = useState(
    () => document.activeElement as HTMLElement | null,
  );
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    openModals.push(node);
    const heading = node.querySelector<HTMLElement>("h1, h2, h3");
    if (heading) {
      heading.id ||= headingId;
      node.setAttribute("aria-labelledby", heading.id);
    }
    if (!node.contains(document.activeElement))
      ((initialFocus === "first" ? focusableIn(node)[0] : undefined) ?? node).focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (openModals[openModals.length - 1] !== node) return;
      if (event.key === "Escape") {
        event.preventDefault();
        onCloseRef.current();
        return;
      }
      if (event.key !== "Tab") return;
      const focusable = focusableIn(node);
      if (!focusable.length) {
        event.preventDefault();
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && (document.activeElement === first || !node.contains(document.activeElement))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      openModals.splice(openModals.indexOf(node), 1);
      if (opener?.isConnected) opener.focus();
    };
  }, [headingId, opener, initialFocus]);
  // Rendered at the document root so no animated or transformed ancestor can
  // trap the fixed overlay inside its own box.
  return createPortal(
    <div
      className="modal-backdrop"
      role="presentation"
      onMouseDown={(event) => event.target === event.currentTarget && onClose()}
    >
      <section className="modal" role={role} aria-modal="true" ref={ref} tabIndex={-1}>
        {children}
      </section>
    </div>,
    document.body,
  );
}
export function ThemeButton({
  locale,
  value,
  current,
  icon,
}: {
  locale: Locale;
  value: Theme;
  current: Theme;
  icon: React.ReactNode;
}) {
  return (
    <button
      aria-label={tx(locale, value)}
      className={value === current ? "active" : ""}
      onClick={() => void updateProfile({ theme: value })}
    >
      {icon}
    </button>
  );
}
export function DateInput({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  const calendarRef = useRef<HTMLInputElement>(null);
  const [visible, setVisible] = useState(() => formatDisplayDate(value));
  useEffect(() => setVisible(formatDisplayDate(value)), [value]);
  const normalized = parseDisplayDate(visible);
  return (
    <span className="date-input-combo">
    <input
      inputMode="numeric"
      placeholder="DD/MM/AAAA"
      aria-label="DD/MM/AAAA"
      value={visible}
      aria-invalid={!normalized}
      onChange={(event) => {
        const next = event.target.value;
        setVisible(next);
        const parsed = parseDisplayDate(next);
        if (parsed) onChange(parsed);
      }}
    />
      <button
        type="button"
        className="icon-button calendar-button"
        aria-label={tx(document.documentElement.lang === "es" ? "es" : "en", "selectDateCalendar")}
        onClick={() => calendarRef.current?.showPicker()}
      >
        <CalendarDays />
      </button>
      <input
        ref={calendarRef}
        className="native-date-picker"
        type="date"
        tabIndex={-1}
        value={value}
        aria-hidden="true"
        onChange={(event) => onChange(event.target.value)}
      />
    </span>
  );
}
