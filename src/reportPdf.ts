import { axisTicks } from "./financeReports";
import {
  contrastRatio,
  hexLuminance,
  mixHex,
  normalizeHexColor,
} from "./color";
import type {
  ClassificationShare,
  ParetoGroup,
  PeriodReport,
} from "./financeReports";

export interface PdfPalette {
  bg: string;
  surface: string;
  surface2: string;
  text: string;
  muted: string;
  accent: string;
  accentText: string;
  positive: string;
  negative: string;
}

export interface PdfLabels {
  title: string;
  subtitle: string;
  generated: string;
  income: string;
  expenses: string;
  balance: string;
  average: string;
  byMonth: string;
  categories: string;
  share: string;
  classifications: string;
  largestExpenses: string;
  largestIncome: string;
  noData: string;
  footer: string;
  /** e.g. "3 of 20 expenses (15%) make up 80% of the money". */
  paretoSummary: (
    kind: "expense" | "income",
    picked: number,
    total: number,
    countShare: number,
    moneyShare: number,
  ) => string;
  more: (count: number) => string;
  /** "1 vez", "4 veces". */
  times: (count: number) => string;
  /** Short amount for the chart axis, e.g. "ARS 1,5 M". */
  axisMoney: (minor: number) => string;
  monthName: (monthKey: string) => string;
  classificationName: (key: string) => string;
  date: (value: string) => string;
}

/** Reads the app palette so the PDF matches the current theme. */
export function currentPalette(): PdfPalette {
  const style = getComputedStyle(document.documentElement);
  const read = (name: string, fallback: string) =>
    style.getPropertyValue(name).trim() || fallback;
  return {
    bg: read("--bg", "#11120f"),
    surface: read("--surface", "#1c1d19"),
    surface2: read("--surface-2", "#262722"),
    text: read("--text", "#f3efe4"),
    muted: read("--muted", "#a9a493"),
    accent: read("--accent", "#c7a75a"),
    accentText: read("--accent-text", "#11120f"),
    positive: "#3dd68c",
    negative: "#f2777a",
  };
}

export type PdfMode = "dark" | "light";

/** Whether a palette has a dark background. */
export function paletteMode(palette: PdfPalette): PdfMode {
  const bg = normalizeHexColor(palette.bg);
  return bg && hexLuminance(bg) >= 0.36 ? "light" : "dark";
}

/**
 * The same colors swapped: a dark-blue report with a cream accent becomes a
 * cream report with blue text and bars. A strong accent that is not light
 * enough for a page background is softened into a light tint instead.
 */
export function invertPalette(palette: PdfPalette): PdfPalette {
  const bg = normalizeHexColor(palette.bg) ?? "#11120f";
  const accent = normalizeHexColor(palette.accent) ?? "#c7a75a";
  const toLight = paletteMode(palette) === "dark";
  const nextBg = toLight
    ? hexLuminance(accent) >= 0.7
      ? accent
      : mixHex(accent, "#ffffff", 0.9)
    : hexLuminance(accent) <= 0.04
      ? accent
      : mixHex(accent, "#000000", 0.88);
  const fallbackText = toLight ? "#171815" : "#f7f8f6";
  const text = contrastRatio(bg, nextBg) >= 7 ? bg : fallbackText;
  return {
    bg: nextBg,
    surface: mixHex(nextBg, text, 0.06),
    surface2: mixHex(nextBg, text, 0.12),
    text,
    muted: mixHex(nextBg, text, 0.62),
    accent: contrastRatio(bg, nextBg) >= 3 ? bg : accent,
    accentText: nextBg,
    positive: toLight ? "#178a52" : "#3dd68c",
    negative: toLight ? "#c9373c" : "#f2777a",
  };
}

/** The report palette for the chosen mode, starting from the app's colors. */
export function paletteFor(base: PdfPalette, mode: PdfMode): PdfPalette {
  return paletteMode(base) === mode ? base : invertPalette(base);
}

type Align = "left" | "right" | "center";

/** The few drawing operations the report needs, in points on an A4 page. */
export interface Painter {
  readonly width: number;
  readonly height: number;
  addPage(): void;
  pageCount(): number;
  fill(color: string): void;
  ink(color: string): void;
  stroke(color: string): void;
  rect(x: number, y: number, w: number, h: number): void;
  roundedRect(x: number, y: number, w: number, h: number, r: number): void;
  line(x1: number, y1: number, x2: number, y2: number): void;
  font(size: number, bold?: boolean): void;
  text(value: string, x: number, y: number, align?: Align): void;
  textWidth(value: string): number;
}

const A4 = { width: 595.28, height: 841.89 };
/** Most rows listed per 80/20 group before summarising the rest. */
const PARETO_ROWS = 25;

/** Draws the whole report on any painter: the same code feeds preview and PDF. */
export function drawReport(
  p: Painter,
  report: PeriodReport,
  palette: PdfPalette,
  labels: PdfLabels,
  money: (minor: number) => string,
) {
  const W = p.width;
  const H = p.height;
  const M = 36;
  const gap = 10;
  let y = M;

  const paintPage = () => {
    p.fill(palette.bg);
    p.rect(0, 0, W, H);
    p.ink(palette.muted);
    p.font(8);
    p.text(labels.footer, M, H - 18);
    p.text(String(p.pageCount()), W - M, H - 18, "right");
  };
  const ensure = (needed: number) => {
    if (y + needed <= H - 40) return;
    p.addPage();
    paintPage();
    y = M;
  };
  const card = (
    x: number,
    top: number,
    w: number,
    h: number,
    color = palette.surface,
  ) => {
    p.fill(color);
    p.roundedRect(x, top, w, h, 10);
  };
  const heading = (value: string, space = 60) => {
    ensure(space);
    p.ink(palette.text);
    p.font(13, true);
    p.text(value, M, y + 12);
    y += 24;
  };
  /** Draws on one line, shrinking the font until it fits `maxWidth`. */
  const fitText = (
    value: string,
    x: number,
    top: number,
    maxWidth: number,
    size: number,
    bold = false,
    align: Align = "left",
  ) => {
    let current = size;
    p.font(current, bold);
    while (current > 6 && p.textWidth(value) > maxWidth) {
      current -= 0.25;
      p.font(current, bold);
    }
    p.text(value, x, top, align);
  };
  /** Cuts long text with an ellipsis instead of wrapping it. */
  const clip = (value: string, maxWidth: number) => {
    if (p.textWidth(value) <= maxWidth) return value;
    let cut = value;
    while (cut.length > 1 && p.textWidth(`${cut}…`) > maxWidth)
      cut = cut.slice(0, -1);
    return `${cut.trimEnd()}…`;
  };

  paintPage();
  // Encabezado
  p.fill(palette.accent);
  p.roundedRect(M, y, 6, 40, 3);
  p.ink(palette.text);
  p.font(22, true);
  p.text(labels.title, M + 16, y + 18);
  p.ink(palette.muted);
  p.font(10);
  p.text(labels.subtitle, M + 16, y + 36);
  p.text(labels.generated, W - M, y + 18, "right");
  y += 60;

  // Indicadores: cada monto entra en una sola línea dentro de su tarjeta.
  const kpis = [
    [labels.income, money(report.incomeMinor), palette.positive],
    [labels.expenses, money(report.expenseMinor), palette.negative],
    [
      labels.balance,
      money(report.balanceMinor),
      report.balanceMinor >= 0 ? palette.positive : palette.negative,
    ],
    [labels.average, money(report.averageExpenseMinor), palette.text],
  ] as const;
  const kw = (W - 2 * M - gap * 3) / 4;
  kpis.forEach(([label, value, color], index) => {
    const x = M + index * (kw + gap);
    card(x, y, kw, 58);
    p.ink(palette.muted);
    fitText(label, x + 12, y + 20, kw - 24, 9);
    p.ink(color);
    fitText(value, x + 12, y + 42, kw - 24, 12.5, true);
  });
  y += 76;

  // Barras por mes, con el dinero en el eje vertical.
  heading(labels.byMonth, 230);
  const chartH = 150;
  card(M, y, W - 2 * M, chartH + 40);
  const ticks = axisTicks(
    Math.max(
      0,
      ...report.months.flatMap((m) => [m.incomeMinor, m.expenseMinor]),
    ),
  );
  const top = ticks[ticks.length - 1] || 1;
  const plotTop = y + 36;
  const plotBottom = y + chartH + 6;
  const plotLeft = M + 70;
  const plotRight = W - M - 14;
  ticks.forEach((tick) => {
    const ty = plotBottom - ((plotBottom - plotTop) * tick) / top;
    p.stroke(palette.surface2);
    p.line(plotLeft - 4, ty, plotRight, ty);
    p.ink(palette.muted);
    fitText(
      labels.axisMoney(tick),
      plotLeft - 8,
      ty + 3,
      58,
      7.5,
      false,
      "right",
    );
  });
  const slot = (plotRight - plotLeft) / report.months.length;
  const barW = Math.min(18, slot / 3);
  report.months.forEach((month, index) => {
    const cx = plotLeft + slot * index + slot / 2;
    const height = (value: number) => ((plotBottom - plotTop) * value) / top;
    const incomeH = height(month.incomeMinor);
    const expenseH = height(month.expenseMinor);
    p.fill(palette.positive);
    if (incomeH > 0)
      p.roundedRect(cx - barW - 2, plotBottom - incomeH, barW, incomeH, 3);
    p.fill(palette.accent);
    if (expenseH > 0)
      p.roundedRect(cx + 2, plotBottom - expenseH, barW, expenseH, 3);
    p.ink(palette.muted);
    p.font(8);
    p.text(labels.monthName(month.month), cx, plotBottom + 16, "center");
  });
  p.fill(palette.positive);
  p.rect(W - M - 150, y + 12, 8, 8);
  p.fill(palette.accent);
  p.rect(W - M - 80, y + 12, 8, 8);
  p.ink(palette.muted);
  p.font(8);
  p.text(labels.income, W - M - 138, y + 19);
  p.text(labels.expenses, W - M - 68, y + 19);
  y += chartH + 56;

  // Categorías
  heading(labels.categories);
  if (!report.categories.length) {
    p.ink(palette.muted);
    p.font(10);
    p.text(labels.noData, M, y + 10);
    y += 24;
  }
  for (const category of report.categories.slice(0, 14)) {
    ensure(30);
    card(M, y, W - 2 * M, 26);
    p.ink(palette.text);
    p.font(10);
    p.text(clip(category.name, 175), M + 12, y + 17);
    const barX = M + 200;
    const barMax = W - 2 * M - 360;
    p.fill(palette.surface2);
    p.roundedRect(barX, y + 10, barMax, 6, 3);
    p.fill(palette.accent);
    p.roundedRect(barX, y + 10, Math.max(3, barMax * category.share), 6, 3);
    p.ink(palette.muted);
    p.text(
      `${Math.round(category.share * 100)}%`,
      barX + barMax + 30,
      y + 17,
      "right",
    );
    p.ink(palette.text);
    fitText(
      money(category.totalMinor),
      W - M - 12,
      y + 17,
      110,
      10,
      true,
      "right",
    );
    y += 31;
  }
  y += 8;

  // Clasificaciones de gastos e ingresos
  const classificationRow = (
    title: string,
    items: ClassificationShare[],
    color: string,
  ) => {
    if (!items.length) return;
    ensure(90);
    p.ink(palette.muted);
    p.font(10, true);
    p.text(title, M, y + 10);
    y += 18;
    const shown = items.slice(0, 4);
    const cw = (W - 2 * M - gap * (shown.length - 1)) / shown.length;
    shown.forEach((item, index) => {
      const x = M + index * (cw + gap);
      card(x, y, cw, 52);
      p.ink(palette.muted);
      fitText(labels.classificationName(item.key), x + 12, y + 19, cw - 60, 9);
      p.ink(color);
      p.font(9, true);
      p.text(`${Math.round(item.share * 100)}%`, x + cw - 12, y + 19, "right");
      p.ink(palette.text);
      fitText(money(item.totalMinor), x + 12, y + 39, cw - 24, 12, true);
    });
    y += 64;
  };
  if (report.byClassification.length || report.incomeByClassification.length) {
    // Gastos e ingresos van juntos en la misma página.
    const rows = [
      report.byClassification,
      report.incomeByClassification,
    ].filter((items) => items.length).length;
    heading(labels.classifications, 24 + rows * 82);
    classificationRow(labels.expenses, report.byClassification, palette.accent);
    classificationRow(
      labels.income,
      report.incomeByClassification,
      palette.positive,
    );
    y += 4;
  }

  // Mayores gastos e ingresos: los pocos movimientos que suman el 80%.
  const paretoList = (
    kind: "expense" | "income",
    title: string,
    group: ParetoGroup,
    color: string,
  ) => {
    if (!group.items.length) return;
    heading(title, 90);
    p.ink(palette.muted);
    p.font(9);
    p.text(
      labels.paretoSummary(
        kind,
        group.items.length,
        group.totalCount,
        Math.round((group.items.length / group.totalCount) * 100),
        Math.round((group.itemsMinor / group.totalMinor) * 100),
      ),
      M,
      y + 6,
    );
    y += 18;
    const rows = group.items.slice(0, PARETO_ROWS);
    for (const entry of rows) {
      ensure(24);
      p.ink(palette.text);
      p.font(9.5);
      p.text(clip(entry.name, W - 2 * M - 250), M + 4, y + 12);
      p.ink(palette.muted);
      p.font(9);
      p.text(labels.times(entry.count), W - M - 150, y + 12, "right");
      p.ink(color);
      fitText(
        money(entry.totalMinor),
        W - M - 4,
        y + 12,
        120,
        9.5,
        true,
        "right",
      );
      p.stroke(palette.surface2);
      p.line(M, y + 19, W - M, y + 19);
      y += 24;
    }
    if (group.items.length > rows.length) {
      ensure(20);
      p.ink(palette.muted);
      p.font(9);
      p.text(labels.more(group.items.length - rows.length), M + 4, y + 12);
      y += 20;
    }
    y += 10;
  };
  paretoList(
    "expense",
    labels.largestExpenses,
    report.largestExpenses,
    palette.negative,
  );
  paretoList(
    "income",
    labels.largestIncome,
    report.largestIncome,
    palette.positive,
  );
}

/** Canvas pages for the on-screen preview (works where PDFs can't be embedded). */
export function renderReportPreview(
  report: PeriodReport,
  palette: PdfPalette,
  labels: PdfLabels,
  money: (minor: number) => string,
  scale = 2,
): HTMLCanvasElement[] {
  const pages: CanvasRenderingContext2D[] = [];
  let ctx!: CanvasRenderingContext2D;
  let size = 10;
  let bold = false;
  const newPage = () => {
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(A4.width * scale);
    canvas.height = Math.round(A4.height * scale);
    ctx = canvas.getContext("2d")!;
    ctx.scale(scale, scale);
    ctx.font = `${bold ? "bold " : ""}${size}px Helvetica, Arial, sans-serif`;
    pages.push(ctx);
  };
  newPage();
  const painter: Painter = {
    ...A4,
    addPage: newPage,
    pageCount: () => pages.length,
    fill: (color) => (ctx.fillStyle = color),
    ink: (color) => (ctx.fillStyle = color),
    stroke: (color) => (ctx.strokeStyle = color),
    rect: (x, y, w, h) => ctx.fillRect(x, y, w, h),
    roundedRect: (x, y, w, h, r) => {
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2));
      ctx.fill();
    },
    line: (x1, y1, x2, y2) => {
      ctx.lineWidth = 0.6;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    },
    font: (next, nextBold = false) => {
      size = next;
      bold = nextBold;
      ctx.font = `${bold ? "bold " : ""}${size}px Helvetica, Arial, sans-serif`;
    },
    text: (value, x, y, align = "left") => {
      ctx.textAlign = align;
      ctx.fillText(value, x, y);
    },
    textWidth: (value) => ctx.measureText(value).width,
  };
  drawReport(painter, report, palette, labels, money);
  return pages.map((page) => page.canvas);
}

/** Builds the PDF with the app's look (dark surfaces, gold accent) and downloads it. */
export async function exportReportPdf(
  report: PeriodReport,
  palette: PdfPalette,
  labels: PdfLabels,
  money: (minor: number) => string,
  fileName: string,
) {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const painter: Painter = {
    width: doc.internal.pageSize.getWidth(),
    height: doc.internal.pageSize.getHeight(),
    addPage: () => void doc.addPage(),
    pageCount: () => doc.getNumberOfPages(),
    fill: (color) => void doc.setFillColor(color),
    ink: (color) => void doc.setTextColor(color),
    stroke: (color) => void doc.setDrawColor(color),
    rect: (x, y, w, h) => void doc.rect(x, y, w, h, "F"),
    roundedRect: (x, y, w, h, r) =>
      void doc.roundedRect(
        x,
        y,
        w,
        h,
        Math.min(r, w / 2, h / 2),
        Math.min(r, w / 2, h / 2),
        "F",
      ),
    line: (x1, y1, x2, y2) => {
      doc.setLineWidth(0.6);
      doc.line(x1, y1, x2, y2);
    },
    font: (size, bold = false) => {
      doc.setFont("helvetica", bold ? "bold" : "normal");
      doc.setFontSize(size);
    },
    text: (value, x, y, align = "left") =>
      void doc.text(value, x, y, { align }),
    textWidth: (value) => doc.getTextWidth(value),
  };
  drawReport(painter, report, palette, labels, money);
  doc.save(fileName);
}
