import * as XLSX from 'xlsx';
import { jsPDF } from 'jspdf';
import {
  ComputedFinancials,
  DataRow,
  ExecutiveInsights,
  ForecastSummary,
  GlobalFilters
} from '../types/analytics';
import { fmtCurrency, fmtNumber } from './analyticsEngine';

export const exportExecutiveExcel = (
  datasetName: string,
  filters: GlobalFilters,
  filteredData: DataRow[],
  financials: ComputedFinancials,
  forecastData: ForecastSummary | null
): void => {
  const wb = XLSX.utils.book_new();

  const kpiRows = [
    ['MBA FINANCIAL ANALYTICS EXECUTIVE REPORT', ''],
    ['Dataset Name', datasetName],
    ['Filter Context', JSON.stringify(filters)],
    ['Filtered Record Count', filteredData.length],
    ['', ''],
    ['KEY FINANCIAL PERFORMANCE METRICS', `Value (${financials.unit})`],
    ['Total Revenue', financials.totalRevenue],
    ['Cost of Goods Sold / Variable Cost', financials.totalCOGS],
    ['Gross Profit', financials.grossProfit],
    ['Gross Profit Margin (%)', financials.grossMarginPct],
    ['Operating Expenses (OpEx)', financials.totalOpex],
    ['Operating Profit / EBITDA', financials.operatingProfit],
    ['Weighted Operating / EBITDA Margin (%)', financials.weightedOperatingMarginPct],
    ['Net Profit', financials.effectiveNetProfit],
    ['Net Profit Margin (%)', financials.netProfitMarginPct],
    ['Latest Period QoQ Revenue Growth (%)', financials.latestQoQGrowthPct],
    ['Cumulative Span Revenue Growth (%)', financials.overallSpanGrowthPct]
  ];
  const wsKpi = XLSX.utils.aoa_to_sheet(kpiRows);
  XLSX.utils.book_append_sheet(wb, wsKpi, 'Executive_KPIs');

  const ratioRows = [
    ['Ratio Name', 'Formula', 'Calculated Value', 'Data Source'],
    ['Current Ratio', 'Current Assets / Current Liabilities', financials.ratios.currentRatio ?? 'N/A', financials.bsSource.sourceLabel],
    ['Quick Ratio', '(Current Assets - Inventory) / Current Liabilities', financials.ratios.quickRatio ?? 'N/A', financials.bsSource.sourceLabel],
    ['Debt-to-Equity Ratio', 'Total Debt / Total Equity', financials.ratios.debtToEquity ?? 'N/A', financials.bsSource.sourceLabel],
    ['Return on Assets (ROA %)', '(Net Profit / Total Assets) * 100', financials.ratios.roa ?? 'N/A', financials.bsSource.sourceLabel],
    ['Return on Equity (ROE %)', '(Net Profit / Total Equity) * 100', financials.ratios.roe ?? 'N/A', financials.bsSource.sourceLabel],
    ['Gross Profit Margin (%)', '(Gross Profit / Total Revenue) * 100', financials.ratios.grossProfitMargin, 'Income Statement / Dataset'],
    ['Weighted EBITDA Margin (%)', '(SUM(EBITDA) / SUM(Revenue)) * 100', financials.ratios.weightedEbitdaMargin, 'Income Statement / Dataset'],
    ['Net Profit Margin (%)', '(Net Profit / Total Revenue) * 100', financials.ratios.netProfitMargin, 'Income Statement / Dataset']
  ];
  const wsRatios = XLSX.utils.aoa_to_sheet(ratioRows);
  XLSX.utils.book_append_sheet(wb, wsRatios, 'Financial_Ratios');

  const wsPeriod = XLSX.utils.json_to_sheet(financials.periodSeries);
  XLSX.utils.book_append_sheet(wb, wsPeriod, 'Period_Performance');

  if (forecastData) {
    const wsForecast = XLSX.utils.json_to_sheet(forecastData.schedule);
    XLSX.utils.book_append_sheet(wb, wsForecast, 'OLS_Forecast_3P');
  }

  XLSX.writeFile(wb, `MBA_Financial_Report_${new Date().toISOString().slice(0, 10)}.xlsx`);
};

export const exportExecutivePDF = (
  datasetName: string,
  filteredData: DataRow[],
  financials: ComputedFinancials,
  executiveInsights: ExecutiveInsights | null
): void => {
  const doc = new jsPDF();
  doc.setFillColor(10, 25, 47);
  doc.rect(0, 0, 210, 28, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(16);
  doc.text('MBA FINANCE EXECUTIVE ANALYTICS REPORT', 14, 13);
  doc.setFontSize(9);
  doc.text(`Dataset: ${datasetName} | Records: ${filteredData.length.toLocaleString()}`, 14, 21);

  doc.setTextColor(15, 35, 66);
  doc.setFontSize(12);
  doc.text('1. Financial Performance Summary', 14, 38);

  doc.setFontSize(9.5);
  doc.setTextColor(40, 40, 40);
  const lines = [
    `Total Revenue: ${fmtCurrency(financials.totalRevenue, financials.unit)}`,
    `COGS / Variable Direct Cost: ${fmtCurrency(financials.totalCOGS, financials.unit)}`,
    `Gross Profit: ${fmtCurrency(financials.grossProfit, financials.unit)} (${fmtNumber(financials.grossMarginPct, 2)}%)`,
    `Operating Expenses (OpEx): ${fmtCurrency(financials.totalOpex, financials.unit)}`,
    `Operating Profit / EBITDA: ${fmtCurrency(financials.operatingProfit, financials.unit)} (Weighted Margin: ${fmtNumber(
      financials.weightedOperatingMarginPct,
      2
    )}%)`,
    `Net Profit: ${fmtCurrency(financials.effectiveNetProfit, financials.unit)} (${fmtNumber(
      financials.netProfitMarginPct,
      2
    )}%)`,
    `Cumulative Revenue Growth: ${fmtNumber(financials.overallSpanGrowthPct, 2)}% | Latest QoQ: ${fmtNumber(
      financials.latestQoQGrowthPct,
      2
    )}%`
  ];
  lines.forEach((l, i) => doc.text(l, 16, 46 + i * 6));

  let yCursor = 94;
  if (executiveInsights) {
    doc.setFontSize(12);
    doc.setTextColor(15, 35, 66);
    doc.text('2. Key Positive Observations', 14, yCursor);
    yCursor += 7;
    doc.setFontSize(9);
    doc.setTextColor(40, 40, 40);
    executiveInsights.positives.forEach(p => {
      const wrapped = doc.splitTextToSize(`• ${p.title} (${p.metric}): ${p.detail}`, 180);
      doc.text(wrapped, 16, yCursor);
      yCursor += wrapped.length * 5 + 2;
    });

    yCursor += 4;
    doc.setFontSize(12);
    doc.setTextColor(15, 35, 66);
    doc.text('3. Financial Risks & Watch-Outs', 14, yCursor);
    yCursor += 7;
    doc.setFontSize(9);
    doc.setTextColor(40, 40, 40);
    executiveInsights.risks.forEach(r => {
      const wrapped = doc.splitTextToSize(`• ${r.title} (${r.metric}): ${r.detail}`, 180);
      doc.text(wrapped, 16, yCursor);
      yCursor += wrapped.length * 5 + 2;
    });

    yCursor += 4;
    doc.setFontSize(12);
    doc.setTextColor(15, 35, 66);
    doc.text('4. Management Recommendations', 14, yCursor);
    yCursor += 7;
    doc.setFontSize(9);
    doc.setTextColor(40, 40, 40);
    executiveInsights.recommendations.forEach(rec => {
      const wrapped = doc.splitTextToSize(`• ${rec.action} — ${rec.rationale}`, 180);
      doc.text(wrapped, 16, yCursor);
      yCursor += wrapped.length * 5 + 2;
    });
  }

  doc.setFontSize(8);
  doc.setTextColor(120, 120, 120);
  doc.text('Educational & Case-Study Disclaimer: Metrics computed strictly from uploaded dataset.', 14, 285);
  doc.save(`MBA_Executive_Report_${new Date().toISOString().slice(0, 10)}.pdf`);
};
