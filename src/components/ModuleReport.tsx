import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Info
} from 'lucide-react';
import {
  ComputedFinancials,
  ExecutiveInsights,
  FilterOptions,
  GlobalFilters
} from '../types/analytics';
import { fmtCurrency, fmtNumber } from '../utils/analyticsEngine';

interface ModuleReportProps {
  datasetName: string;
  recordCount: number;
  filters: GlobalFilters;
  filterOptions: FilterOptions;
  financials: ComputedFinancials;
  executiveInsights: ExecutiveInsights;
  onExportExcel: () => void;
  onExportPDF: () => void;
}

export const ModuleReport: React.FC<ModuleReportProps> = ({
  datasetName,
  recordCount,
  filters,
  filterOptions,
  financials,
  executiveInsights,
  onExportExcel,
  onExportPDF
}) => {
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#0A192F]">
            Module 7: Executive Management Report &amp; Export
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Boardroom-ready financial summary, evidence-backed observations, risk watch-outs, and strategic action items.
          </p>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onExportExcel}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-colors whitespace-nowrap shrink-0"
          >
            <FileSpreadsheet className="w-4 h-4 shrink-0" />
            <span>Download Excel (.XLSX)</span>
          </button>
          <button
            type="button"
            onClick={onExportPDF}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#0A192F] hover:bg-blue-950 text-white text-xs font-bold transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-4 h-4 shrink-0" />
            <span>Download PDF Report</span>
          </button>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="bg-[#0A192F] text-white p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-xs font-semibold text-blue-300">
                Executive Financial &amp; Operating Review
              </div>
              <h3 className="text-xl font-bold mt-1">{datasetName}</h3>
            </div>
            <div className="text-right text-xs text-slate-300 tabular-nums">
              <div>
                Records Analyzed: <strong className="text-white">{recordCount.toLocaleString()}</strong>
              </div>
              <div>
                Fiscal Scope:{' '}
                <strong className="text-white">
                  {filters.fiscalYear === 'ALL' ? filterOptions.fiscalYears.join(', ') : filters.fiscalYear}
                </strong>
              </div>
            </div>
          </div>
        </div>

        <div className="p-6 space-y-6">
          <div className="bg-slate-50 rounded-xl p-4 border border-slate-200">
            <h4 className="text-xs font-bold text-[#0A192F] mb-2">
              1. Financial Performance Summary
            </h4>
            <p className="text-xs text-slate-700 leading-relaxed tabular-nums">
              Across the selected filter scope ({recordCount.toLocaleString()} records), cumulative Revenue reached{' '}
              <strong>{fmtCurrency(financials.totalRevenue, financials.unit)}</strong>, generating Gross Profit of{' '}
              <strong>{fmtCurrency(financials.grossProfit, financials.unit)}</strong> ({fmtNumber(financials.grossMarginPct, 2)}% Gross Margin) and Operating Profit / EBITDA of{' '}
              <strong>{fmtCurrency(financials.operatingProfit, financials.unit)}</strong> ({fmtNumber(financials.weightedOperatingMarginPct, 2)}% Weighted Margin).
              Total Operating Expenses stood at <strong>{fmtCurrency(financials.totalOpex, financials.unit)}</strong>, while bottom-line Net Profit totaled{' '}
              <strong>{fmtCurrency(financials.effectiveNetProfit, financials.unit)}</strong> ({fmtNumber(financials.netProfitMarginPct, 2)}% Net Margin).
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="space-y-3">
              <h4 className="text-xs font-bold text-emerald-700 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>2. Three Strongest Positive Observations</span>
              </h4>
              {executiveInsights.positives.map((item, idx) => (
                <div key={idx} className="p-4 rounded-xl bg-emerald-50/50 border border-emerald-200/80">
                  <div className="text-xs font-bold text-[#0A192F]">
                    {idx + 1}. {item.title}
                  </div>
                  <div className="text-xs font-semibold text-emerald-800 mt-0.5 tabular-nums">
                    {item.metric}
                  </div>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">{item.detail}</p>
                </div>
              ))}
            </div>

            <div className="space-y-3">
              <h4 className="text-xs font-bold text-amber-700 flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>3. Three Key Financial Risks &amp; Watch-Outs</span>
              </h4>
              {executiveInsights.risks.map((item, idx) => (
                <div key={idx} className="p-4 rounded-xl bg-amber-50/50 border border-amber-200/80">
                  <div className="text-xs font-bold text-[#0A192F]">
                    {idx + 1}. {item.title}
                  </div>
                  <div className="text-xs font-semibold text-amber-800 mt-0.5 tabular-nums">
                    {item.metric}
                  </div>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">{item.detail}</p>
                </div>
              ))}
            </div>
          </div>

          <div>
            <h4 className="text-xs font-bold text-blue-700 mb-3">
              4. Actionable Management Recommendations (Linked to Measured Drivers)
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {executiveInsights.recommendations.map((rec, idx) => (
                <div key={idx} className="p-4 rounded-xl bg-blue-50/40 border border-blue-200">
                  <div className="text-xs font-bold text-[#0A192F]">
                    Action {idx + 1}: {rec.action}
                  </div>
                  <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">{rec.rationale}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="text-xs text-slate-500 border-t border-slate-200 pt-3 flex items-start gap-2">
            <Info className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
            <span>
              <strong>Methodological &amp; Case-Study Note:</strong> All figures above are computed strictly from the active uploaded dataset without synthetic fabrication. Where FY27 H1 is included, note that it represents a 6-month half-year reporting period and should not be compared unadjusted against 12-month full fiscal years.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
