import React from 'react';
import { AlertTriangle, CheckCircle2, Database, SlidersHorizontal } from 'lucide-react';
import { BalanceSheetSupplement, ComputedFinancials, DatasetAudit } from '../types/analytics';
import { fmtNumber } from '../utils/analyticsEngine';

interface ModuleRatiosProps {
  audit: DatasetAudit;
  financials: ComputedFinancials;
  bsSupplement: BalanceSheetSupplement;
  onUpdateBsSupplement: React.Dispatch<React.SetStateAction<BalanceSheetSupplement>>;
}

export const ModuleRatios: React.FC<ModuleRatiosProps> = ({
  audit,
  financials,
  bsSupplement,
  onUpdateBsSupplement
}) => {
  const ratioCards = [
    {
      category: 'Liquidity',
      name: 'Current Ratio',
      formula: 'Current Assets ÷ Current Liabilities',
      val:
        financials.ratios.currentRatio !== null
          ? `${fmtNumber(financials.ratios.currentRatio, 2)}x`
          : 'N/A (No BS Data)',
      benchmark: 'Healthy standard: 1.20x – 2.00x',
      available: financials.ratios.currentRatio !== null
    },
    {
      category: 'Liquidity',
      name: 'Quick Ratio (Acid-Test)',
      formula: '(Current Assets − Inventory) ÷ Current Liabilities',
      val:
        financials.ratios.quickRatio !== null
          ? `${fmtNumber(financials.ratios.quickRatio, 2)}x`
          : 'N/A (No BS Data)',
      benchmark: 'Healthy standard: ≥ 1.00x',
      available: financials.ratios.quickRatio !== null
    },
    {
      category: 'Solvency / Leverage',
      name: 'Debt-to-Equity Ratio',
      formula: 'Total Debt ÷ Total Shareholders’ Equity',
      val:
        financials.ratios.debtToEquity !== null
          ? `${fmtNumber(financials.ratios.debtToEquity, 2)}x`
          : 'N/A (No BS Data)',
      benchmark: 'Capital-intensive telecom/infra: < 1.50x',
      available: financials.ratios.debtToEquity !== null
    },
    {
      category: 'Profitability (Asset)',
      name: 'Return on Assets (ROA)',
      formula: '(Net Profit ÷ Total Assets) × 100',
      val:
        financials.ratios.roa !== null ? `${fmtNumber(financials.ratios.roa, 2)}%` : 'N/A (No BS Data)',
      benchmark: 'Measures operating asset efficiency',
      available: financials.ratios.roa !== null
    },
    {
      category: 'Profitability (Equity)',
      name: 'Return on Equity (ROE)',
      formula: '(Net Profit ÷ Total Equity) × 100',
      val:
        financials.ratios.roe !== null ? `${fmtNumber(financials.ratios.roe, 2)}%` : 'N/A (No BS Data)',
      benchmark: 'Cost of Equity hurdle: ~12% – 15%',
      available: financials.ratios.roe !== null
    },
    {
      category: 'Margin',
      name: 'Gross Profit Margin',
      formula: '((Total Revenue − COGS/Var Cost) ÷ Total Revenue) × 100',
      val: `${fmtNumber(financials.ratios.grossProfitMargin, 2)}%`,
      benchmark: 'Direct unit economics & pricing power',
      available: true
    },
    {
      category: 'Operating Margin',
      name: 'Weighted EBITDA Margin',
      formula: '(SUM(EBITDA) ÷ SUM(Total Revenue)) × 100',
      val: `${fmtNumber(financials.ratios.weightedEbitdaMargin, 2)}%`,
      benchmark: 'Weighted aggregate (avoids row-average bias)',
      available: true
    },
    {
      category: 'Bottom-Line Margin',
      name: 'Net Profit Margin',
      formula: '(Net Profit ÷ Total Revenue) × 100',
      val: `${fmtNumber(financials.ratios.netProfitMargin, 2)}%`,
      benchmark: 'Overall bottom-line retention per ₹100 sales',
      available: true
    }
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#0A192F]">
            Module 3: Corporate &amp; Operational Financial Ratios
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Complete ratio suite displaying exact accounting formulas, calculated outputs, and benchmark interpretations.
          </p>
        </div>
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-blue-50 border border-blue-200 text-xs font-medium text-blue-900">
          <Database className="w-4 h-4 text-blue-600 shrink-0" />
          <span>
            Balance Sheet Source: <strong>{financials.bsSource.sourceLabel}</strong>
          </span>
        </div>
      </div>

      {!audit.hasBalanceSheet && (
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4 text-blue-600 shrink-0" />
                <h3 className="text-sm font-bold text-[#0A192F]">
                  Optional Balance Sheet Supplement (Unlock Liquidity &amp; Leverage Ratios)
                </h3>
              </div>
              <p className="text-xs text-slate-600 mt-1">
                Your uploaded CSV contains P&amp;L / Operating columns without Balance Sheet accounts. Enter Balance Sheet figures ({financials.unit}) below to compute Current, Quick, D/E, ROA, and ROE ratios without fabricating values.
              </p>
            </div>
            <label className="inline-flex items-center gap-2 cursor-pointer select-none whitespace-nowrap shrink-0">
              <input
                type="checkbox"
                checked={bsSupplement.enabled}
                onChange={e =>
                  onUpdateBsSupplement(s => ({ ...s, enabled: e.target.checked }))
                }
                className="w-4 h-4 rounded text-blue-600"
              />
              <span className="text-xs font-bold text-[#0A192F]">Enable Supplement</span>
            </label>
          </div>

          {bsSupplement.enabled && (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-3 mt-4 pt-4 border-t border-slate-100">
              {(
                [
                  { key: 'currentAssets', label: `Current Assets (${financials.unit})` },
                  { key: 'inventory', label: `Inventory (${financials.unit})` },
                  { key: 'currentLiabilities', label: `Current Liab. (${financials.unit})` },
                  { key: 'totalDebt', label: `Total Debt (${financials.unit})` },
                  { key: 'totalEquity', label: `Total Equity (${financials.unit})` },
                  { key: 'totalAssets', label: `Total Assets (${financials.unit})` },
                  { key: 'taxRatePct', label: 'Eff. Tax Rate (%)' }
                ] as const
              ).map(field => (
                <div key={field.key}>
                  <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                    {field.label}
                  </label>
                  <input
                    type="number"
                    value={bsSupplement[field.key]}
                    onChange={e =>
                      onUpdateBsSupplement(s => ({ ...s, [field.key]: e.target.value }))
                    }
                    placeholder="0.00"
                    className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-mono tabular-nums focus:border-blue-600 focus:outline-none"
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {ratioCards.map(r => (
          <div
            key={r.name}
            className="bg-white rounded-xl border border-slate-200 p-5 flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-slate-500">{r.category}</span>
                {r.available ? (
                  <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" /> Verified
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-amber-700 font-medium">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" /> Needs BS
                  </span>
                )}
              </div>
              <h3 className="text-base font-bold text-[#0A192F] mt-2">{r.name}</h3>
              <div
                className={`font-extrabold mt-1.5 tabular-nums font-display ${
                  r.available ? 'text-2xl text-[#0A192F]' : 'text-lg text-slate-400'
                }`}
              >
                {r.val}
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-slate-100 space-y-1.5">
              <div className="text-[11px] font-mono bg-slate-50 text-slate-700 px-2.5 py-1.5 rounded border border-slate-200/80">
                <strong>Formula:</strong> {r.formula}
              </div>
              <div className="text-[11px] text-slate-500">{r.benchmark}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
