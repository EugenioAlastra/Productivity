import type React from "react";
import { useEffect, useRef, useState } from "react";
import {
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Flame,
  Trophy,
} from "lucide-react";
import { db } from "../db";
import {
  type Area,
  type Habit,
  type Project,
  type Theme,
  newUserFinanceOpeningFields,
} from "../domain";
import { formatDisplayDate, parseDisplayDate } from "../dates";
import { monthName } from "../app/format";
import { type Locale, type Tab, updateProfile } from "../app/shared";
import { type CopyKey, tx } from "../i18n/copy";

export function Nav({
  tab,
  icon,
  label,
  current,
  onClick,
  locale,
}: {
  tab: Tab;
  icon: React.ReactNode;
  label: CopyKey;
  current: Tab;
  onClick: (tab: Tab) => void;
  locale: Locale;
}) {
  return (
    <button
      className={`nav-button${tab === current ? " active" : ""}`}
      onClick={() => onClick(tab)}
    >
      {icon}
      <span>{tx(locale, label)}</span>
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
      className={`streak-counter ${className}`}
      aria-label={`${tx(locale, label)}: ${days}`}
    >
      {icon}
      <span>{tx(locale, label)}</span>
      <strong>{days}</strong>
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
          onClick={() => {
            if (!window.confirm(tx(locale, "confirmFinanceReset"))) return;
            void updateProfile({
              ...newUserFinanceOpeningFields(new Date().toISOString()),
              financeOpeningBalanceOrigin: "user-reset",
            });
          }}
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
export function HabitQuick({
  habit,
  area,
  project,
  date,
  done,
}: {
  habit: Habit;
  area: Area;
  project?: Project;
  date: string;
  done: boolean;
}) {
  return (
    <button
      className={`habit-quick${done ? " done" : ""}`}
      onClick={() =>
        void db.habitLogs.put({
          id: `${habit.id}-${date}`,
          habitId: habit.id,
          date,
          completed: !done,
        })
      }
    >
      <span className="check-button">{done && <Check />}</span>
      <span>
        <strong>{habit.name}</strong>
        <small>
          {area.name}
          {project ? ` · ${project.name}` : ""}
        </small>
      </span>
    </button>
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
export function Modal({
  children,
  onClose,
}: {
  children: React.ReactNode;
  onClose: () => void;
}) {
  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onMouseDown={(event) => event.target === event.currentTarget && onClose()}
    >
      <section className="modal" role="dialog" aria-modal="true">
        {children}
      </section>
    </div>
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
