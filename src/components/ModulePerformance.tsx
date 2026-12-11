import React from 'react';
import { BalanceSheetSupplement, ComputedFinancials } from '../types/analytics';
import { fmtCompactInt, fmtCurrency, fmtNumber } from '../utils/analyticsEngine';
import { KpiCard } from './KpiCard';

interface ModulePerformanceProps {
  financials: ComputedFinancials;
  recordCount: number;
  bsSupplement: BalanceSheetSupplement;
}

export const ModulePerformance: React.FC<ModulePerformanceProps> = ({
  financials,
  recordCount,
  bsSupplement
}) => {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-[#0A192F]">
          Module 2: Financial &amp; Operational Performance
        </h2>
        <p className="text-sm text-slate-600 mt-1">
          Exact aggregated P&amp;L and operational metrics computed dynamically from{' '}
          <span className="tabular-nums font-medium text-slate-800">{recordCount.toLocaleString()}</span> filtered records.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          title="Total Revenue"
          value={fmtCurrency(financials.totalRevenue, financials.unit)}
          sub={`Span Growth: ${financials.overallSpanGrowthPct >= 0 ? '+' : ''}${fmtNumber(
            financials.overallSpanGrowthPct,
            2
          )}%`}
          trend={financials.overallSpanGrowthPct >= 0 ? 'up' : 'down'}
          accent="navy"
        />
        <KpiCard
          title={financials.isTelecom ? 'Variable / Direct Cost (COGS)' : 'Cost of Goods Sold (COGS)'}
          value={fmtCurrency(financials.totalCOGS, financials.unit)}
          sub={`${fmtNumber((financials.totalCOGS / Math.max(1, financials.totalRevenue)) * 100, 2)}% of Total Revenue`}
          accent="slate"
        />
        <KpiCard
          title="Gross Profit"
          value={fmtCurrency(financials.grossProfit, financials.unit)}
          sub={`Gross Margin: ${fmtNumber(financials.grossMarginPct, 2)}%`}
          trend={financials.grossMarginPct >= 50 ? 'up' : 'neutral'}
          accent="blue"
        />
        <KpiCard
          title="Operating Expenses (OpEx)"
          value={fmtCurrency(financials.totalOpex, financials.unit)}
          sub={
            financials.isTelecom
              ? `Mkt: ${fmtCurrency(financials.totalMktSpend, financials.unit)} · Fixed: ${fmtCurrency(
                  financials.totalFixedCost,
                  financials.unit
                )}`
              : `${fmtNumber((financials.totalOpex / Math.max(1, financials.totalRevenue)) * 100, 2)}% of Revenue`
          }
          accent="amber"
        />
        <KpiCard
          title={financials.isTelecom ? 'Operating Profit (EBITDA)' : 'Operating Profit (EBIT)'}
          value={fmtCurrency(financials.operatingProfit, financials.unit)}
          sub={`Weighted Margin: ${fmtNumber(financials.weightedOperatingMarginPct, 2)}%`}
          trend={financials.weightedOperatingMarginPct >= 35 ? 'up' : 'neutral'}
          accent="emerald"
        />
        <KpiCard
          title={
            financials.hasExplicitNetProfit
              ? 'Net Profit (PAT)'
              : bsSupplement.enabled
              ? 'Est. Net Profit (Post-Tax)'
              : 'Net / Operating Surplus'
          }
          value={fmtCurrency(financials.effectiveNetProfit, financials.unit)}
          sub={
            financials.hasExplicitNetProfit
              ? 'From Net_Profit column'
              : bsSupplement.enabled
              ? `After ${bsSupplement.taxRatePct}% effective tax`
              : 'D&A/Tax not in CSV (equals EBITDA)'
          }
          accent="navy"
        />
        <KpiCard
          title="Net Profit Margin"
          value={`${fmtNumber(financials.netProfitMarginPct, 2)}%`}
          sub="Weighted Profit / Total Revenue"
          trend={financials.netProfitMarginPct >= 15 ? 'up' : 'neutral'}
          accent="blue"
        />
        <KpiCard
          title="Revenue Growth Rate (QoQ)"
          value={`${financials.latestQoQGrowthPct >= 0 ? '+' : ''}${fmtNumber(financials.latestQoQGrowthPct, 2)}%`}
          sub="Latest period vs. prior period"
          trend={financials.latestQoQGrowthPct >= 0 ? 'up' : 'down'}
          accent="emerald"
        />
      </div>

      {financials.isTelecom && (
        <div className="bg-[#0A192F] text-white rounded-xl p-5 border border-slate-800">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <div className="text-xs font-semibold text-blue-300">Telecom Operating Drivers</div>
              <h3 className="text-base font-bold">Subscriber Movement &amp; Weighted ARPU</h3>
            </div>
            <div className="text-xs text-slate-300 font-mono">{financials.arpuMethod}</div>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-[#0F2342] p-4 rounded-xl border border-slate-800">
              <div className="text-xs text-slate-400">Weighted Average ARPU</div>
              <div className="text-2xl font-bold text-white mt-1 tabular-nums">
                ₹{fmtNumber(financials.weightedArpu, 2)}
                <span className="text-xs font-normal text-slate-400">/mo</span>
              </div>
            </div>
            <div className="bg-[#0F2342] p-4 rounded-xl border border-slate-800">
              <div className="text-xs text-slate-400">Net Subscriber Adds (Period Sum)</div>
              <div className="text-2xl font-bold text-emerald-400 mt-1 tabular-nums">
                +{fmtCompactInt(financials.totalNetAdds)}
              </div>
              <div className="text-xs text-slate-400 mt-0.5 tabular-nums">
                Gross Adds: {fmtCompactInt(financials.totalGrossAdds)}
              </div>
            </div>
            <div className="bg-[#0F2342] p-4 rounded-xl border border-slate-800">
              <div className="text-xs text-slate-400">Churned Subscribers (Period Sum)</div>
              <div className="text-2xl font-bold text-amber-400 mt-1 tabular-nums">
                {fmtCompactInt(financials.totalChurned)}
              </div>
              <div className="text-xs text-slate-400 mt-0.5 tabular-nums">
                Period Churn Rate: {fmtNumber(financials.ratios.churnRatePct || 0, 2)}%
              </div>
            </div>
            <div className="bg-[#0F2342] p-4 rounded-xl border border-slate-800">
              <div className="text-xs text-slate-400">
                Closing Subscribers ({financials.latestPeriodLabel} Snapshot)
              </div>
              <div className="text-2xl font-bold text-blue-300 mt-1 tabular-nums">
                {fmtCompactInt(financials.latestClosingSubscribers)}
              </div>
              <div className="text-xs text-slate-400 mt-0.5">Point-in-time stock (not summed)</div>
            </div>
          </div>
        </div>
      )}

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-[#0A192F]">
            Period-by-Period Financial Performance Schedule
          </h3>
          <span className="text-xs text-slate-500">
            Weighted Margins = SUM(Profit) / SUM(Revenue)
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs whitespace-nowrap">
            <thead className="bg-[#0A192F] text-white">
              <tr>
                <th className="px-4 py-3 font-semibold">Period</th>
                <th className="px-4 py-3 font-semibold text-right">Revenue ({financials.unit})</th>
                <th className="px-4 py-3 font-semibold text-right">QoQ Growth</th>
                <th className="px-4 py-3 font-semibold text-right">COGS / Var Cost</th>
                <th className="px-4 py-3 font-semibold text-right">OpEx</th>
                <th className="px-4 py-3 font-semibold text-right">Operating Profit / EBITDA</th>
                <th className="px-4 py-3 font-semibold text-right">Weighted Margin</th>
                {financials.isTelecom && <th className="px-4 py-3 font-semibold text-right">Wtd ARPU (₹)</th>}
                {financials.isTelecom && <th className="px-4 py-3 font-semibold text-right">Net Adds</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {financials.periodSeries.map(p => (
                <tr key={p.periodKey} className="hover:bg-slate-50 h-10">
                  <td className="px-4 py-2.5 font-bold text-[#0A192F]">
                    <span>{p.label}</span>
                    {p.fiscalYear.includes('H1') && (
                      <span className="ml-2 text-xs font-medium text-amber-700">· H1 (6M)</span>
                    )}
                  </td>
                  <td className="px-4 py-2.5 text-right font-semibold font-mono tabular-nums">
                    {fmtNumber(p.revenue)}
                  </td>
                  <td
                    className={`px-4 py-2.5 text-right font-semibold font-mono tabular-nums ${
                      p.revGrowthPct === null
                        ? 'text-slate-400'
                        : p.revGrowthPct >= 0
                        ? 'text-emerald-700'
                        : 'text-red-600'
                    }`}
                  >
                    {p.revGrowthPct === null
                      ? '—'
                      : `${p.revGrowthPct >= 0 ? '+' : ''}${p.revGrowthPct.toFixed(2)}%`}
                  </td>
                  <td className="px-4 py-2.5 text-right text-slate-600 font-mono tabular-nums">
                    {fmtNumber(p.cogs)}
                  </td>
                  <td className="px-4 py-2.5 text-right text-slate-600 font-mono tabular-nums">
                    {fmtNumber(p.opex)}
                  </td>
                  <td className="px-4 py-2.5 text-right font-bold text-[#0A192F] font-mono tabular-nums">
                    {fmtNumber(p.ebitda)}
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono tabular-nums">
                    <span
                      className={`font-semibold ${
                        p.weightedEbitdaMargin >= 40 ? 'text-emerald-700' : 'text-blue-700'
                      }`}
                    >
                      {p.weightedEbitdaMargin.toFixed(2)}%
                    </span>
                  </td>
                  {financials.isTelecom && (
                    <td className="px-4 py-2.5 text-right font-medium font-mono tabular-nums">
                      ₹{fmtNumber(p.weightedArpu)}
                    </td>
                  )}
                  {financials.isTelecom && (
                    <td className="px-4 py-2.5 text-right text-emerald-700 font-medium font-mono tabular-nums">
                      {fmtCompactInt(p.netAdds)}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
