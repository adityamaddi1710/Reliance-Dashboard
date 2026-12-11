import React from 'react';
import {
  Area,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Legend,
  Line,
  Pie,
  PieChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';
import {
  ComputedFinancials,
  DimensionBreakdownItem,
  ExpensePieSlice
} from '../types/analytics';
import { fmtCompactInt, fmtCurrency, fmtNumber } from '../utils/analyticsEngine';
import { KpiCard } from './KpiCard';

interface ModuleDashboardProps {
  financials: ComputedFinancials;
  expensePieData: ExpensePieSlice[];
  dimensionBreakdown: DimensionBreakdownItem[];
  breakdownDim: string;
  onBreakdownDimChange: (dim: string) => void;
  breakdownMetric: 'revenue' | 'ebitda' | 'arpu' | 'netAdds';
  onBreakdownMetricChange: (metric: 'revenue' | 'ebitda' | 'arpu' | 'netAdds') => void;
  datasetContainsHalfYear: boolean;
}

export const ModuleDashboard: React.FC<ModuleDashboardProps> = ({
  financials,
  expensePieData,
  dimensionBreakdown,
  breakdownDim,
  onBreakdownDimChange,
  breakdownMetric,
  onBreakdownMetricChange,
  datasetContainsHalfYear
}) => {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <KpiCard
          title="Total Revenue"
          value={fmtCurrency(financials.totalRevenue, financials.unit)}
          sub={`QoQ: ${financials.latestQoQGrowthPct >= 0 ? '+' : ''}${fmtNumber(
            financials.latestQoQGrowthPct,
            2
          )}%`}
          trend={financials.latestQoQGrowthPct >= 0 ? 'up' : 'down'}
          accent="navy"
        />
        <KpiCard
          title={financials.isTelecom ? 'Total EBITDA' : 'Operating Profit'}
          value={fmtCurrency(financials.operatingProfit, financials.unit)}
          sub={`Weighted Margin: ${fmtNumber(financials.weightedOperatingMarginPct, 2)}%`}
          trend="up"
          accent="emerald"
        />
        <KpiCard
          title="Total Operating Expenses"
          value={fmtCurrency(financials.totalOpex, financials.unit)}
          sub={`Direct/COGS: ${fmtCurrency(financials.totalCOGS, financials.unit)}`}
          accent="amber"
        />
        <KpiCard
          title="Gross Profit Margin"
          value={`${fmtNumber(financials.grossMarginPct, 2)}%`}
          sub={`Gross Profit: ${fmtCurrency(financials.grossProfit, financials.unit)}`}
          accent="blue"
        />
        <KpiCard
          title={financials.isTelecom ? 'Weighted ARPU' : 'Net Profit Margin'}
          value={
            financials.isTelecom
              ? `₹${fmtNumber(financials.weightedArpu, 2)}`
              : `${fmtNumber(financials.netProfitMarginPct, 2)}%`
          }
          sub={
            financials.isTelecom
              ? `Closing Subs: ${fmtCompactInt(financials.latestClosingSubscribers)}`
              : `Net Profit: ${fmtCurrency(financials.effectiveNetProfit, financials.unit)}`
          }
          accent="navy"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white p-5 rounded-xl border border-slate-200">
          <div className="mb-4">
            <h3 className="text-sm font-bold text-[#0A192F]">
              Revenue vs. Total Costs &amp; Operating Profit / EBITDA
            </h3>
            <p className="text-xs text-slate-500">
              Periodic comparison across fiscal quarters ({financials.unit})
            </p>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart
                data={financials.periodSeries}
                margin={{ top: 10, right: 16, left: 0, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#475569' }} />
                <YAxis tick={{ fontSize: 11, fill: '#475569' }} />
                <Tooltip contentStyle={{ borderRadius: '10px', borderColor: '#CBD5E1', fontSize: '12px' }} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar
                  dataKey="revenue"
                  name={`Revenue (${financials.unit})`}
                  fill="#0A192F"
                  radius={[4, 4, 0, 0]}
                />
                <Bar
                  dataKey="opex"
                  name={`OpEx (${financials.unit})`}
                  fill="#F59E0B"
                  radius={[4, 4, 0, 0]}
                />
                <Line
                  type="monotone"
                  dataKey="ebitda"
                  name={`EBITDA / Op Profit (${financials.unit})`}
                  stroke="#10B981"
                  strokeWidth={3}
                  dot={{ r: 3 }}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200">
          <div className="mb-4">
            <h3 className="text-sm font-bold text-[#0A192F]">
              Periodic Profit &amp; Weighted Margin Trend
            </h3>
            <p className="text-xs text-slate-500">
              Operating/Net Profit ({financials.unit}) vs. Weighted Margin (%)
            </p>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart
                data={financials.periodSeries}
                margin={{ top: 10, right: 16, left: 0, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#475569' }} />
                <YAxis yAxisId="left" tick={{ fontSize: 11, fill: '#475569' }} />
                <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 11, fill: '#2563EB' }} unit="%" />
                <Tooltip contentStyle={{ borderRadius: '10px', borderColor: '#CBD5E1', fontSize: '12px' }} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Area
                  yAxisId="left"
                  type="monotone"
                  dataKey="netProfit"
                  name={`Profit (${financials.unit})`}
                  fill="#DBEAFE"
                  stroke="#2563EB"
                  strokeWidth={2}
                />
                <Line
                  yAxisId="right"
                  type="monotone"
                  dataKey="weightedEbitdaMargin"
                  name="Weighted Margin (%)"
                  stroke="#0A192F"
                  strokeWidth={2.5}
                  dot={{ r: 3 }}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white p-5 rounded-xl border border-slate-200">
          <div className="mb-4">
            <h3 className="text-sm font-bold text-[#0A192F]">
              Period-over-Period Revenue Growth Rate (%)
            </h3>
            <p className="text-xs text-slate-500">
              Sequential growth momentum across reporting periods
            </p>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={financials.periodSeries.filter(d => d.revGrowthPct !== null)}
                margin={{ top: 10, right: 16, left: 0, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#475569' }} />
                <YAxis tick={{ fontSize: 11, fill: '#475569' }} unit="%" />
                <Tooltip
                  contentStyle={{ borderRadius: '10px', borderColor: '#CBD5E1', fontSize: '12px' }}
                  formatter={v => [`${v ?? 0}%`, 'QoQ Growth']}
                />
                <ReferenceLine y={0} stroke="#64748B" />
                <Bar dataKey="revGrowthPct" name="Revenue Growth (%)" radius={[4, 4, 0, 0]}>
                  {financials.periodSeries
                    .filter(d => d.revGrowthPct !== null)
                    .map((entry, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={(entry.revGrowthPct ?? 0) >= 0 ? '#10B981' : '#EF4444'}
                      />
                    ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200">
          <div className="mb-4">
            <h3 className="text-sm font-bold text-[#0A192F]">
              Total Cost &amp; Expense Distribution
            </h3>
            <p className="text-xs text-slate-500">
              Share of direct, fixed, and acquisition costs ({financials.unit})
            </p>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={expensePieData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="45%"
                  innerRadius={52}
                  outerRadius={82}
                  paddingAngle={3}
                >
                  {expensePieData.map((entry, idx) => (
                    <Cell key={idx} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={val => fmtCurrency(Number(val ?? 0), financials.unit)}
                  contentStyle={{ borderRadius: '10px', fontSize: '12px' }}
                />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white p-5 rounded-xl border border-slate-200">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div>
              <h3 className="text-sm font-bold text-[#0A192F]">
                Year-Wise Financial Performance Comparison
              </h3>
              <p className="text-xs text-slate-500">
                Aggregated Revenue, Costs &amp; EBITDA by Fiscal Year ({financials.unit})
              </p>
            </div>
            {datasetContainsHalfYear && (
              <span className="text-xs font-semibold text-amber-700 whitespace-nowrap shrink-0">
                Note: H1 = 6 Mos
              </span>
            )}
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={financials.yearSeries}
                margin={{ top: 10, right: 16, left: 0, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="fiscalYear" tick={{ fontSize: 11, fill: '#475569' }} />
                <YAxis tick={{ fontSize: 11, fill: '#475569' }} />
                <Tooltip contentStyle={{ borderRadius: '10px', borderColor: '#CBD5E1', fontSize: '12px' }} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="revenue" name={`Revenue (${financials.unit})`} fill="#0A192F" radius={[4, 4, 0, 0]} />
                <Bar dataKey="cogs" name={`Direct/COGS (${financials.unit})`} fill="#64748B" radius={[4, 4, 0, 0]} />
                <Bar dataKey="ebitda" name={`EBITDA / Op Profit (${financials.unit})`} fill="#2563EB" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h3 className="text-sm font-bold text-[#0A192F]">
                Dimensional Contribution Ranking
              </h3>
              <p className="text-xs text-slate-500">
                Switch dimension and KPI metric dynamically
              </p>
            </div>
            <div className="flex items-center gap-2">
              {financials.isTelecom && (
                <select
                  aria-label="Breakdown dimension"
                  value={breakdownDim}
                  onChange={e => onBreakdownDimChange(e.target.value)}
                  className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-semibold text-[#0A192F] bg-white"
                >
                  <option value="Circle">By Circle</option>
                  <option value="Plan">By Plan</option>
                  <option value="Segment">By Segment</option>
                  <option value="Network">By Network</option>
                </select>
              )}
              <select
                aria-label="Breakdown metric"
                value={breakdownMetric}
                onChange={e =>
                  onBreakdownMetricChange(
                    e.target.value as 'revenue' | 'ebitda' | 'arpu' | 'netAdds'
                  )
                }
                className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-semibold text-[#0A192F] bg-white"
              >
                <option value="revenue">Revenue ({financials.unit})</option>
                <option value="ebitda">EBITDA / Profit ({financials.unit})</option>
                {financials.isTelecom && <option value="arpu">Weighted ARPU (₹)</option>}
                {financials.isTelecom && <option value="netAdds">Net Adds</option>}
              </select>
            </div>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={dimensionBreakdown.slice(0, 8)}
                layout="vertical"
                margin={{ top: 5, right: 20, left: 30, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis type="number" tick={{ fontSize: 11, fill: '#475569' }} />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={95}
                  tick={{ fontSize: 11, fill: '#0A192F', fontWeight: 600 }}
                />
                <Tooltip contentStyle={{ borderRadius: '10px', borderColor: '#CBD5E1', fontSize: '12px' }} />
                <Bar dataKey={breakdownMetric} fill="#2563EB" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};
