import type { PeriodReport } from "./financeReports";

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
  largest: string;
  noData: string;
  footer: string;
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
  const W = doc.internal.pageSize.getWidth();
  const H = doc.internal.pageSize.getHeight();
  const M = 36;
  let y = M;

  const fill = (color: string) => doc.setFillColor(color);
  const text = (color: string) => doc.setTextColor(color);
  const paintPage = () => {
    fill(palette.bg);
    doc.rect(0, 0, W, H, "F");
    text(palette.muted);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.text(labels.footer, M, H - 18);
    doc.text(String(doc.getNumberOfPages()), W - M, H - 18, { align: "right" });
  };
  const ensure = (needed: number) => {
    if (y + needed <= H - 40) return;
    doc.addPage();
    paintPage();
    y = M;
  };
  const card = (x: number, top: number, w: number, h: number, color = palette.surface) => {
    fill(color);
    doc.roundedRect(x, top, w, h, 10, 10, "F");
  };
  const heading = (value: string) => {
    ensure(40);
    text(palette.text);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(13);
    doc.text(value, M, y + 12);
    y += 24;
  };

  paintPage();
  // Encabezado
  fill(palette.accent);
  doc.roundedRect(M, y, 6, 40, 3, 3, "F");
  text(palette.text);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(22);
  doc.text(labels.title, M + 16, y + 18);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  text(palette.muted);
  doc.text(labels.subtitle, M + 16, y + 36);
  doc.text(labels.generated, W - M, y + 18, { align: "right" });
  y += 60;

  // Indicadores
  const kpis = [
    [labels.income, money(report.incomeMinor), palette.positive],
    [labels.expenses, money(report.expenseMinor), palette.negative],
    [labels.balance, money(report.balanceMinor), report.balanceMinor >= 0 ? palette.positive : palette.negative],
    [labels.average, money(report.averageExpenseMinor), palette.text],
  ] as const;
  const gap = 10;
  const kw = (W - 2 * M - gap * 3) / 4;
  kpis.forEach(([label, value, color], index) => {
    const x = M + index * (kw + gap);
    card(x, y, kw, 58);
    text(palette.muted);
    doc.setFontSize(9);
    doc.text(label, x + 12, y + 20);
    text(color);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12.5);
    doc.text(value, x + 12, y + 42, { maxWidth: kw - 20 });
    doc.setFont("helvetica", "normal");
  });
  y += 76;

  // Barras por mes
  heading(labels.byMonth);
  const chartH = 150;
  card(M, y, W - 2 * M, chartH + 40);
  const max = Math.max(1, ...report.months.flatMap((m) => [m.incomeMinor, m.expenseMinor]));
  const slot = (W - 2 * M - 40) / report.months.length;
  const barW = Math.min(18, slot / 3);
  report.months.forEach((month, index) => {
    const cx = M + 20 + slot * index + slot / 2;
    const base = y + 14 + chartH - 10;
    const incomeH = ((chartH - 30) * month.incomeMinor) / max;
    const expenseH = ((chartH - 30) * month.expenseMinor) / max;
    fill(palette.positive);
    if (incomeH > 0) doc.roundedRect(cx - barW - 2, base - incomeH, barW, incomeH, 3, 3, "F");
    fill(palette.accent);
    if (expenseH > 0) doc.roundedRect(cx + 2, base - expenseH, barW, expenseH, 3, 3, "F");
    text(palette.muted);
    doc.setFontSize(8);
    doc.text(labels.monthName(month.month), cx, base + 14, { align: "center" });
  });
  // Leyenda
  fill(palette.positive);
  doc.rect(W - M - 150, y + 12, 8, 8, "F");
  fill(palette.accent);
  doc.rect(W - M - 80, y + 12, 8, 8, "F");
  text(palette.muted);
  doc.setFontSize(8);
  doc.text(labels.income, W - M - 138, y + 19);
  doc.text(labels.expenses, W - M - 68, y + 19);
  y += chartH + 56;

  // Categorías
  heading(labels.categories);
  if (!report.categories.length) {
    text(palette.muted);
    doc.setFontSize(10);
    doc.text(labels.noData, M, y + 10);
    y += 24;
  }
  for (const category of report.categories.slice(0, 14)) {
    ensure(30);
    card(M, y, W - 2 * M, 26, palette.surface);
    text(palette.text);
    doc.setFontSize(10);
    doc.text(category.name, M + 12, y + 17, { maxWidth: 170 });
    const barX = M + 200;
    const barMax = W - 2 * M - 360;
    fill(palette.surface2);
    doc.roundedRect(barX, y + 10, barMax, 6, 3, 3, "F");
    fill(palette.accent);
    doc.roundedRect(barX, y + 10, Math.max(3, barMax * category.share), 6, 3, 3, "F");
    text(palette.muted);
    doc.text(`${Math.round(category.share * 100)}%`, barX + barMax + 30, y + 17, { align: "right" });
    text(palette.text);
    doc.setFont("helvetica", "bold");
    doc.text(money(category.totalMinor), W - M - 12, y + 17, { align: "right" });
    doc.setFont("helvetica", "normal");
    y += 31;
  }
  y += 8;

  // Clasificaciones
  if (report.byClassification.length) {
    heading(labels.classifications);
    const cw = (W - 2 * M - gap * 2) / 3;
    report.byClassification.slice(0, 3).forEach((item, index) => {
      const x = M + index * (cw + gap);
      card(x, y, cw, 52);
      text(palette.muted);
      doc.setFontSize(9);
      doc.text(labels.classificationName(item.key), x + 12, y + 19);
      text(palette.text);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(12);
      doc.text(money(item.totalMinor), x + 12, y + 39);
      doc.setFont("helvetica", "normal");
      text(palette.accent);
      doc.setFontSize(9);
      doc.text(`${Math.round(item.share * 100)}%`, x + cw - 12, y + 19, { align: "right" });
    });
    y += 70;
  }

  // Mayores gastos
  if (report.largest.length) {
    heading(labels.largest);
    for (const item of report.largest) {
      ensure(24);
      doc.setFont("helvetica", "normal");
      text(palette.muted);
      doc.setFontSize(9.5);
      doc.text(labels.date(item.date), M + 4, y + 12);
      text(palette.text);
      doc.text(item.description?.trim() || labels.classificationName(item.classification ?? "unclassified"), M + 90, y + 12, { maxWidth: 280 });
      doc.setFont("helvetica", "bold");
      doc.text(money(item.amountMinor), W - M - 4, y + 12, { align: "right" });
      doc.setFont("helvetica", "normal");
      doc.setDrawColor(palette.surface2);
      doc.line(M, y + 19, W - M, y + 19);
      y += 24;
    }
  }

  doc.save(fileName);
}
