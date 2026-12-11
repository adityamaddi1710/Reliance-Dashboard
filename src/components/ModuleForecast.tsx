import React from 'react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';
import { ComputedFinancials, ForecastSummary } from '../types/analytics';
import { fmtNumber } from '../utils/analyticsEngine';

interface ModuleForecastProps {
  financials: ComputedFinancials;
  forecastData: ForecastSummary | null;
}

export const ModuleForecast: React.FC<ModuleForecastProps> = ({
  financials,
  forecastData
}) => {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-[#0A192F]">
          Module 6: Statistical Financial Forecasting (Next 3 Periods)
        </h2>
        <p className="text-sm text-slate-600 mt-1">
          Projects Revenue and Operating Expenses 3 periods forward using Ordinary Least Squares (OLS) linear trend adjusted for quarterly seasonality.
        </p>
      </div>

      {!forecastData ? (
        <div className="bg-white p-6 rounded-xl border border-amber-200 text-xs text-amber-900">
          At least 2 chronological periods are required to compute statistical trend projections. Broaden your Fiscal Year/Quarter filter to enable forecasting.
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="bg-[#0A192F] text-white p-5 rounded-xl border border-slate-800">
              <div className="text-xs font-semibold text-blue-300">Documented Statistical Method</div>
              <h3 className="text-base font-bold mt-1">OLS Trend + Seasonal Index</h3>
              <p className="text-xs text-slate-200 mt-2 font-mono bg-[#0F2342] p-2.5 rounded-lg border border-slate-800">
                Ŷ_t = (a + b·t) × S_q ± 1.96·SE
              </p>
              <p className="text-xs text-slate-300 mt-2 leading-relaxed">
                Combines least-squares slope (b) across{' '}
                <span className="tabular-nums font-medium">{financials.periodSeries.length}</span> actual periods with quarter-of-year seasonal multipliers (S_q) and 95% prediction intervals.
              </p>
            </div>

            <div className="bg-white p-5 rounded-xl border border-slate-200">
              <div className="text-xs font-bold text-slate-500">Revenue Trend Parameters</div>
              <div className="text-xl font-extrabold text-[#0A192F] mt-1 tabular-nums font-display">
                Slope: {forecastData.revForecast.slope >= 0 ? '+' : ''}
                {fmtNumber(forecastData.revForecast.slope)} {financials.unit}/period
              </div>
              <div className="mt-3 space-y-1 text-xs text-slate-600 tabular-nums">
                <div>
                  Intercept (a): <strong>{fmtNumber(forecastData.revForecast.intercept)} {financials.unit}</strong>
                </div>
                <div>
                  Goodness of Fit (R²):{' '}
                  <strong className="text-emerald-700">
                    {(forecastData.revForecast.rSquared * 100).toFixed(2)}%
                  </strong>
                </div>
                <div>
                  Residual Std. Error:{' '}
                  <strong>±{fmtNumber(forecastData.revForecast.stdError)} {financials.unit}</strong>
                </div>
              </div>
            </div>

            <div className="bg-white p-5 rounded-xl border border-slate-200">
              <div className="text-xs font-bold text-slate-500">OpEx Trend Parameters</div>
              <div className="text-xl font-extrabold text-[#0A192F] mt-1 tabular-nums font-display">
                Slope: {forecastData.opexForecast.slope >= 0 ? '+' : ''}
                {fmtNumber(forecastData.opexForecast.slope)} {financials.unit}/period
              </div>
              <div className="mt-3 space-y-1 text-xs text-slate-600 tabular-nums">
                <div>
                  Intercept (a): <strong>{fmtNumber(forecastData.opexForecast.intercept)} {financials.unit}</strong>
                </div>
                <div>
                  Goodness of Fit (R²):{' '}
                  <strong className="text-blue-700">
                    {(forecastData.opexForecast.rSquared * 100).toFixed(2)}%
                  </strong>
                </div>
                <div>
                  Residual Std. Error:{' '}
                  <strong>±{fmtNumber(forecastData.opexForecast.stdError)} {financials.unit}</strong>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white p-5 rounded-xl border border-slate-200">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <div>
                <h3 className="text-sm font-bold text-[#0A192F]">
                  Actual Historical vs. Forecasted Revenue &amp; OpEx ({financials.unit})
                </h3>
                <p className="text-xs text-slate-500">
                  Solid lines denote verified historical data; dashed lines denote statistical out-of-sample projections
                </p>
              </div>
              <div className="flex items-center gap-4 text-xs">
                <span className="inline-flex items-center gap-1.5 font-semibold text-[#0A192F]">
                  <span className="w-4 h-0.5 bg-[#0A192F] inline-block" /> Actual
                </span>
                <span className="inline-flex items-center gap-1.5 font-semibold text-amber-600">
                  <span className="w-4 h-0.5 border-t-2 border-dashed border-amber-500 inline-block" /> Forecast (+3 Periods)
                </span>
              </div>
            </div>

            <div className="h-80 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={forecastData.combinedChart}
                  margin={{ top: 10, right: 20, left: 0, bottom: 5 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#475569' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#475569' }} />
                  <Tooltip contentStyle={{ borderRadius: '10px', borderColor: '#CBD5E1', fontSize: '12px' }} />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Line
                    type="monotone"
                    dataKey="actualRevenue"
                    name={`Actual Revenue (${financials.unit})`}
                    stroke="#0A192F"
                    strokeWidth={3}
                    dot={{ r: 3 }}
                    connectNulls={false}
                  />
                  <Line
                    type="monotone"
                    dataKey="predictedRevenue"
                    name={`Forecasted Revenue (${financials.unit})`}
                    stroke="#D97706"
                    strokeWidth={3}
                    strokeDasharray="6 4"
                    dot={{ r: 4 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="actualOpex"
                    name={`Actual OpEx (${financials.unit})`}
                    stroke="#2563EB"
                    strokeWidth={2.5}
                    dot={{ r: 3 }}
                    connectNulls={false}
                  />
                  <Line
                    type="monotone"
                    dataKey="predictedOpex"
                    name={`Forecasted OpEx (${financials.unit})`}
                    stroke="#10B981"
                    strokeWidth={2.5}
                    strokeDasharray="6 4"
                    dot={{ r: 4 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 bg-amber-50/60 flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-[#0A192F]">
                3-Period Out-of-Sample Forecast Schedule (Clearly Separated from Actuals)
              </h3>
              <span className="text-xs font-semibold text-amber-800">
                95% Prediction Confidence Bounds
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs whitespace-nowrap">
                <thead className="bg-[#0A192F] text-white">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Forecast Horizon</th>
                    <th className="px-4 py-3 font-semibold text-right">Predicted Revenue ({financials.unit})</th>
                    <th className="px-4 py-3 font-semibold text-right">95% Lower Bound</th>
                    <th className="px-4 py-3 font-semibold text-right">95% Upper Bound</th>
                    <th className="px-4 py-3 font-semibold text-right">Predicted OpEx ({financials.unit})</th>
                    <th className="px-4 py-3 font-semibold text-right">Implied Operating Profit ({financials.unit})</th>
                    <th className="px-4 py-3 font-semibold text-right">Implied Margin</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {forecastData.schedule.map(row => (
                    <tr key={row.period} className="hover:bg-amber-50/30 h-10">
                      <td className="px-4 py-2.5 font-bold text-amber-800">{row.period} (Projected)</td>
                      <td className="px-4 py-2.5 text-right font-bold text-[#0A192F] font-mono tabular-nums">
                        {fmtNumber(row.predictedRev)}
                      </td>
                      <td className="px-4 py-2.5 text-right text-slate-500 font-mono tabular-nums">
                        {fmtNumber(row.lower95)}
                      </td>
                      <td className="px-4 py-2.5 text-right text-slate-500 font-mono tabular-nums">
                        {fmtNumber(row.upper95)}
                      </td>
                      <td className="px-4 py-2.5 text-right font-semibold text-blue-700 font-mono tabular-nums">
                        {fmtNumber(row.predictedOpex)}
                      </td>
                      <td className="px-4 py-2.5 text-right font-bold text-emerald-700 font-mono tabular-nums">
                        {fmtNumber(row.projectedOperatingProfit)}
                      </td>
                      <td className="px-4 py-2.5 text-right font-semibold font-mono tabular-nums">
                        {row.projectedMarginPct.toFixed(2)}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
