import { memo, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import {
  type Area,
  type AreaStatus,
  type FinancialClassification,
  type FinancialTransaction,
} from "../domain";
import {
  descriptionBreakdown,
  type DistributionItem,
} from "../financeAnalytics";
import { type HabitHistoryPoint } from "../habitAnalytics";
import {
  areaNameLines,
  classificationLabel,
  formatDate,
  localizedAreaName,
  number,
  percent,
} from "../app/format";
import { type Locale } from "../app/shared";
import { Empty } from "./ui";
import { tx } from "../i18n/copy";

export const HabitHistoryChart = memo(function HabitHistoryChart({
  locale,
  points,
}: {
  locale: Locale;
  points: HabitHistoryPoint[];
}) {
  const [selected, setSelected] = useState<HabitHistoryPoint>();
  const scrollRef = useRef<HTMLDivElement>(null);
  const width = Math.max(680, points.length * 38 + 64);
  const x = (index: number) => 48 + index * 38;
  const y = (percentage: number) => 24 + (100 - percentage) * 1.35;
  const firstFutureIndex = points.findIndex((point) => point.future);
  const todayIndex =
    firstFutureIndex > 0 ? firstFutureIndex - 1 : Math.max(0, points.length - 1);
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      if (!scrollRef.current) return;
      scrollRef.current.scrollLeft = Math.max(
        0,
        x(todayIndex) - scrollRef.current.clientWidth / 2,
      );
    });
    return () => cancelAnimationFrame(frame);
  }, [todayIndex, points.length]);
  const polyline = points
    .filter((point) => !point.future)
    .map((point, index) => `${x(index)},${y(point.percentage)}`)
    .join(" ");
  return (
    <section className="panel habit-history">
      <div className="panel-heading">
        <div>
          <p className="eyebrow">{tx(locale, "history")}</p>
          <h2>{tx(locale, "habitCompliance")}</h2>
        </div>
      </div>
      <div className="habit-history-viewport">
        <button
          className="history-scroll-button"
          aria-label={tx(locale, "previousHabitHistory")}
          onClick={() =>
            scrollRef.current?.scrollBy({ left: -480, behavior: "smooth" })
          }
        >
          <ChevronLeft />
        </button>
        <div className="habit-history-scroll" ref={scrollRef}>
          <svg
          viewBox={`0 0 ${width} 210`}
          style={{ width }}
          role="img"
          aria-label={
            points[todayIndex]
              ? `${tx(locale, "habitCompliance")}. ${tx(locale, "today")}: ${percent(points[todayIndex].percentage, locale)}`
              : tx(locale, "habitCompliance")
          }
        >
          {[0, 50, 100].map((value) => (
            <g key={value}>
              <line x1="42" y1={y(value)} x2={width - 12} y2={y(value)} />
              <text x="36" y={y(value) + 4} textAnchor="end">
                {value}%
              </text>
            </g>
          ))}
          <polyline className="habit-history-line" points={polyline} />
          <line
            className="habit-history-today"
            x1={x(todayIndex)}
            y1="18"
            x2={x(todayIndex)}
            y2="174"
          />
          {points.map((point, index) => {
            if (point.future)
              return (
                <text
                  className="habit-history-date future"
                  key={point.date}
                  x={x(index)}
                  y="184"
                  transform={`rotate(-55 ${x(index)} 184)`}
                >
                  {formatDate(point.date, locale)}
                </text>
              );
            const detail = `${formatDate(point.date, locale)} · ${point.completed}/${point.scheduled} · ${number(point.percentage, locale)}%`;
            return (
              <g key={point.date}>
                <circle
                  className="habit-history-point"
                  cx={x(index)}
                  cy={y(point.percentage)}
                  r="5"
                  tabIndex={0}
                  aria-label={detail}
                  onClick={() => setSelected(point)}
                  onFocus={() => setSelected(point)}
                >
                  <title>{detail}</title>
                </circle>
                <text
                  className="habit-history-date"
                  x={x(index)}
                  y="184"
                  transform={`rotate(-55 ${x(index)} 184)`}
                >
                  {formatDate(point.date, locale)}
                </text>
              </g>
            );
          })}
          </svg>
        </div>
        <button
          className="history-scroll-button"
          aria-label={tx(locale, "nextHabitHistory")}
          onClick={() =>
            scrollRef.current?.scrollBy({ left: 480, behavior: "smooth" })
          }
        >
          <ChevronRight />
        </button>
      </div>
      {selected && (
        <p className="history-detail" role="status">
          <strong>{formatDate(selected.date, locale)}</strong> ·{" "}
          {tx(locale, "completedHabits")}: {selected.completed} ·{" "}
          {tx(locale, "scheduledHabits")}: {selected.scheduled} ·{" "}
          {number(selected.percentage, locale)}%
        </p>
      )}
    </section>
  );
});
const pieColors = [
  "#b07a58",
  "#6c7fa3",
  "#52b788",
  "#d66d75",
  "#a78bfa",
  "#f59e0b",
  "#2dd4bf",
  "#f472b6",
  "#94a3b8",
  "#fb7185",
];
export function DistributionPie({
  locale,
  title,
  empty,
  items,
  money,
  transactions,
  type,
}: {
  locale: Locale;
  title: string;
  empty: string;
  items: DistributionItem[];
  money: (value: number) => string;
  transactions: FinancialTransaction[];
  type: FinancialTransaction["type"];
}) {
  const [selectedCategory, setSelectedCategory] = useState<string>();
  const selected = items.find((item) => item.category === selectedCategory);
  const selectedColor = selected
    ? pieColors[items.indexOf(selected) % pieColors.length]
    : pieColors[0];
  const breakdown = selected
    ? descriptionBreakdown(
        transactions,
        type,
        selected.category as FinancialClassification,
        tx(locale, "noDescription"),
      )
    : [];
  let offset = 0;
  return (
    <section className="panel finance-chart">
      <h2>{title}</h2>
      {!items.length ? (
        <Empty text={empty} />
      ) : (
        <div className="pie-layout">
          <svg
            className="donut-chart"
            viewBox="0 0 200 200"
            role="img"
            aria-label={title}
          >
            <circle className="donut-track" cx="100" cy="100" r="72" />
            {items.map((item, index) => {
              const startOffset = offset;
              offset += item.percentage;
              const label = classificationLabel(
                locale,
                item.category as FinancialClassification,
              );
              const detail = `${label}: ${money(item.amountMinor)} · ${number(item.percentage, locale)}%`;
              return (
                <circle
                  key={item.category}
                  className="donut-segment"
                  cx="100"
                  cy="100"
                  r="72"
                  pathLength="100"
                  fill="none"
                  stroke={pieColors[index % pieColors.length]}
                  strokeDasharray={`${item.percentage} ${100 - item.percentage}`}
                  strokeDashoffset={-startOffset}
                  tabIndex={0}
                  onClick={() => setSelectedCategory(item.category)}
                  onFocus={() => setSelectedCategory(item.category)}
                  aria-label={detail}
                >
                  <title>{detail}</title>
                </circle>
              );
            })}
            <text x="100" y="104" className="donut-caption">
              {items.length === 1
                ? classificationLabel(
                    locale,
                    items[0].category as FinancialClassification,
                  )
                : title}
            </text>
          </svg>
          <div className="pie-legend">
            {items.map((item, index) => (
              <button
                key={item.category}
                className="pie-legend-row"
                onClick={() => setSelectedCategory(item.category)}
              >
                <i style={{ background: pieColors[index % pieColors.length] }} />
                <span>
                  {classificationLabel(
                    locale,
                    item.category as FinancialClassification,
                  )}
                </span>
                <strong>{money(item.amountMinor)}</strong>
                <small>{number(item.percentage, locale)}%</small>
              </button>
            ))}
          </div>
          {selected && (
            <div
              className="pie-detail"
              role="region"
              aria-label={tx(locale, "breakdownByDescription")}
            >
              <strong>
                {classificationLabel(
                  locale,
                  selected.category as FinancialClassification,
                )}
              </strong>{" "}
              · {money(selected.amountMinor)}{" "}
              · {number(selected.percentage, locale)}%
              <DescriptionBarChart
                title={`${tx(locale, "breakdownByDescription")}: ${classificationLabel(locale, selected.category as FinancialClassification)}`}
                items={breakdown}
                color={selectedColor}
                money={money}
                closeLabel={tx(locale, "closeBreakdown")}
                onClose={() => setSelectedCategory(undefined)}
              />
            </div>
          )}
        </div>
      )}
    </section>
  );
}
export function DescriptionBarChart({
  title,
  items,
  color,
  money,
  closeLabel,
  onClose,
}: {
  title: string;
  items: { description: string; amountMinor: number }[];
  color: string;
  money: (value: number) => string;
  closeLabel: string;
  onClose: () => void;
}) {
  const max = Math.max(...items.map((item) => item.amountMinor), 1);
  return (
    <div className="description-chart" aria-label={title}>
      <div className="description-chart-header">
        <h3>{title}</h3>
        <button
          type="button"
          className="description-chart-close"
          onClick={onClose}
          aria-label={closeLabel}
          title={closeLabel}
        >
          <X aria-hidden="true" />
        </button>
      </div>
      <div className="bar-chart-scroll">
        <div
          className="bar-chart-canvas"
          style={{ minWidth: `${Math.max(520, items.length * 126 + 100)}px` }}
        >
          <div className="bar-chart-y-axis" aria-hidden="true">
            <span>{money(max)}</span>
            <span>{money(Math.round(max / 2))}</span>
            <span>{money(0)}</span>
          </div>
          <div className="bar-chart-plot">
            {items.map((item) => (
              <div className="description-bar-column" key={item.description}>
                <div className="description-bar-value">{money(item.amountMinor)}</div>
                <div className="description-bar-space">
                  <div
                    className="description-bar"
                    style={{ height: `${(item.amountMinor / max) * 100}%`, backgroundColor: color }}
                    role="img"
                    aria-label={`${item.description}: ${money(item.amountMinor)}`}
                  />
                </div>
                <span className="description-bar-label" title={item.description}>
                  {item.description}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
export function LifeWheel({
  metrics,
  locale,
  compact = false,
}: {
  metrics: {
    area: Area;
    actual: number;
    expected: number;
    status: AreaStatus;
    savedStatus?: AreaStatus;
  }[];
  locale: Locale;
  compact?: boolean;
}) {
  if (!metrics.length)
    return (
      <div
        className={`life-visualization radial-visualization${compact ? " radar-compact" : ""}`}
      >
        <div className="radial-item">
          <svg viewBox="0 0 120 120" role="img">
            <title>{tx(locale, "overall")}</title>
            <circle className="radial-track" cx="60" cy="60" r="48" />
          </svg>
        </div>
      </div>
    );
  if (metrics.length < 3)
    return (
      <div
        className={`life-visualization radial-visualization${compact ? " radar-compact" : ""}`}
      >
        {metrics.map((metric) => (
          <div className="radial-item" key={metric.area.id}>
            <svg
              viewBox="0 0 120 120"
              role="img"
              aria-label={`${localizedAreaName(metric.area.name, locale)}: ${percent(metric.actual, locale)}`}
            >
              <title>{localizedAreaName(metric.area.name, locale)}</title>
              <circle className="radial-track" cx="60" cy="60" r="48" />
              <circle
                className="radial-actual"
                cx="60"
                cy="60"
                r="48"
                pathLength="100"
                strokeDasharray={`${metric.actual} ${100 - metric.actual}`}
              />
            </svg>
            {!compact && (
              <div className="radial-caption">
                <strong
                  className={`wheel-area-name ${
                    metric.status
                  }`}
                >
                  {localizedAreaName(metric.area.name, locale)}
                </strong>
                <span>
                  {tx(locale, "actual")}: {percent(metric.actual, locale)}
                </span>
              </div>
            )}
          </div>
        ))}
      </div>
    );
  return <Radar metrics={metrics} locale={locale} compact={compact} />;
}
export function Radar({
  metrics,
  locale,
  compact = false,
}: {
  metrics: {
    area: Area;
    actual: number;
    expected: number;
    status: AreaStatus;
    savedStatus?: AreaStatus;
  }[];
  locale: Locale;
  compact?: boolean;
}) {
  const size = Math.max(340, metrics.length * 50),
    center = size / 2,
    radius = size * 0.25,
    labelRadius = size * 0.4;
  const horizontalPadding = compact ? size * 0.08 : size * 0.2;
  const points = metrics.map((metric, index) => {
    const angle = -Math.PI / 2 + (index * Math.PI * 2) / metrics.length;
    return {
      ...metric,
      x: center + (Math.cos(angle) * radius * metric.actual) / 100,
      y: center + (Math.sin(angle) * radius * metric.actual) / 100,
      lx: center + Math.cos(angle) * labelRadius,
      ly: center + Math.sin(angle) * labelRadius,
    };
  });
  return (
    <div
      className={`life-visualization radar-scroll${compact ? " radar-compact" : ""}`}
    >
      <svg
        className="radar"
        viewBox={`${-horizontalPadding} 0 ${size + horizontalPadding * 2} ${size}`}
        preserveAspectRatio="xMidYMid meet"
        role="img"
        aria-label={`${tx(locale, "progressByArea")}: ${metrics
          .map(
            (metric) =>
              `${localizedAreaName(metric.area.name, locale)} ${percent(metric.actual, locale)}`,
          )
          .join(", ")}`}
      >
        {[2, 4, 6, 8, 10].map((level) => (
          <circle
            key={level}
            cx={center}
            cy={center}
            r={(radius * level) / 10}
          />
        ))}
        {points.map((point) => (
          <line
            key={point.area.id}
            x1={center}
            y1={center}
            x2={point.lx}
            y2={point.ly}
          />
        ))}
        {points.length > 2 && (
          <polygon
            points={points.map((point) => `${point.x},${point.y}`).join(" ")}
          />
        )}
        {points.map((point) => {
          const label = localizedAreaName(point.area.name, locale);
          const lines = areaNameLines(label);
          return (
            <text
              className={`wheel-area-name ${point.status}`}
              key={point.area.id}
              x={point.lx}
              y={point.ly}
              aria-label={label}
            >
              {lines.map((line, index) => (
                <tspan
                  key={line}
                  x={point.lx}
                  dy={index === 0 ? (lines.length > 1 ? "-.55em" : 0) : "1.15em"}
                >
                  {line}
                </tspan>
              ))}
            </text>
          );
        })}
      </svg>
    </div>
  );
}
