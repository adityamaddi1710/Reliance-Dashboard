import React, { useMemo, useState } from 'react';
import Papa from 'papaparse';
import * as XLSX from 'xlsx';
import {
  AlertTriangle,
  BarChart3,
  Bot,
  Building2,
  Calculator,
  FileText,
  Filter,
  Info,
  PieChart as PieChartIcon,
  RefreshCw,
  Smartphone,
  TrendingUp,
  Upload
} from 'lucide-react';
import { generateCorporateSampleDataset, generateJioSampleDataset } from './data/sampleDatasets';
import {
  AiChatMessage,
  BalanceSheetSupplement,
  DataRow,
  GlobalFilters,
  ModuleId
} from './types/analytics';
import {
  analyzeDatasetSchemaAndQuality,
  buildForecastSummary,
  computeDimensionBreakdown,
  computeExpensePie,
  computeFinancials,
  extractFilterOptions,
  generateExecutiveInsights,
  parseFlexibleDate
} from './utils/analyticsEngine';
import { exportExecutiveExcel, exportExecutivePDF } from './utils/exportUtils';
import { ModuleUpload } from './components/ModuleUpload';
import { ModulePerformance } from './components/ModulePerformance';
import { ModuleRatios } from './components/ModuleRatios';
import { ModuleDashboard } from './components/ModuleDashboard';
import { ModuleAiAnalyst } from './components/ModuleAiAnalyst';
import { ModuleForecast } from './components/ModuleForecast';
import { ModuleReport } from './components/ModuleReport';

const DEFAULT_FILTERS: GlobalFilters = {
  fiscalYear: 'ALL',
  fiscalQuarter: 'ALL',
  circle: 'ALL',
  plan: 'ALL',
  segment: 'ALL',
  network: 'ALL',
  startDate: '',
  endDate: ''
};

export default function App() {
  const [rawData, setRawData] = useState<DataRow[]>(() => generateJioSampleDataset());
  const [datasetName, setDatasetName] = useState<string>(
    'Reliance_Jio_Corrected_Data_FY24_FY27 (Built-in Sample)'
  );
  const [activeTab, setActiveTab] = useState<ModuleId>('dashboard');
  const [uploadError, setUploadError] = useState<string>('');

  const [bsSupplement, setBsSupplement] = useState<BalanceSheetSupplement>({
    enabled: false,
    currentAssets: '',
    inventory: '',
    currentLiabilities: '',
    totalDebt: '',
    totalEquity: '',
    totalAssets: '',
    taxRatePct: '25.17'
  });

  const [filters, setFilters] = useState<GlobalFilters>(DEFAULT_FILTERS);
  const [breakdownDim, setBreakdownDim] = useState<string>('Circle');
  const [breakdownMetric, setBreakdownMetric] = useState<'revenue' | 'ebitda' | 'arpu' | 'netAdds'>('revenue');

  const [tableSearch, setTableSearch] = useState<string>('');
  const [tablePage, setTablePage] = useState<number>(1);

  const [aiMessages, setAiMessages] = useState<AiChatMessage[]>([]);
  const [aiInput, setAiInput] = useState<string>('');
  const [aiLoading, setAiLoading] = useState<boolean>(false);

  const audit = useMemo(() => analyzeDatasetSchemaAndQuality(rawData), [rawData]);
  const filterOptions = useMemo(() => extractFilterOptions(rawData), [rawData]);

  const filteredData = useMemo(() => {
    const startFilterDate = filters.startDate ? new Date(filters.startDate) : null;
    const endFilterDate = filters.endDate ? new Date(filters.endDate) : null;

    return rawData.filter(row => {
      if (filters.fiscalYear !== 'ALL' && String(row.Fiscal_Year) !== filters.fiscalYear) return false;
      if (filters.fiscalQuarter !== 'ALL' && String(row.Fiscal_Quarter) !== filters.fiscalQuarter) return false;
      if (filters.circle !== 'ALL' && String(row.Circle) !== filters.circle) return false;
      if (filters.plan !== 'ALL' && String(row.Plan) !== filters.plan) return false;
      if (filters.segment !== 'ALL' && String(row.Segment) !== filters.segment) return false;
      if (filters.network !== 'ALL' && String(row.Network) !== filters.network) return false;

      if (startFilterDate || endFilterDate) {
        const pStart = parseFlexibleDate(row.Period_Start);
        const pEnd = parseFlexibleDate(row.Period_End) || pStart;
        if (startFilterDate && pEnd && pEnd < startFilterDate) return false;
        if (endFilterDate && pStart && pStart > endFilterDate) return false;
      }
      return true;
    });
  }, [rawData, filters]);

  const resetFilters = () => {
    setFilters(DEFAULT_FILTERS);
    setTablePage(1);
  };

  const financials = useMemo(
    () => computeFinancials(filteredData, audit, bsSupplement),
    [filteredData, audit, bsSupplement]
  );

  const dimensionBreakdown = useMemo(
    () => computeDimensionBreakdown(filteredData, breakdownDim, breakdownMetric, audit.schemaType),
    [filteredData, breakdownDim, breakdownMetric, audit.schemaType]
  );

  const expensePieData = useMemo(() => computeExpensePie(financials), [financials]);
  const forecastData = useMemo(() => buildForecastSummary(financials), [financials]);
  const executiveInsights = useMemo(
    () => generateExecutiveInsights(financials, filters, filterOptions),
    [financials, filters, filterOptions]
  );

  const handleFileUpload = (file: File) => {
    setUploadError('');
    const ext = file.name.split('.').pop()?.toLowerCase() ?? '';

    if (ext === 'csv') {
      Papa.parse<DataRow>(file, {
        header: true,
        skipEmptyLines: true,
        dynamicTyping: true,
        complete: results => {
          if (!results.data || results.data.length === 0) {
            setUploadError('The uploaded CSV file contains no valid data rows.');
            return;
          }
          setRawData(results.data);
          setDatasetName(file.name);
          resetFilters();
        },
        error: err => {
          setUploadError(`CSV parsing error: ${err.message}`);
        }
      });
    } else if (ext === 'xlsx' || ext === 'xls') {
      const reader = new FileReader();
      reader.onload = e => {
        try {
          const buffer = e.target?.result;
          if (!(buffer instanceof ArrayBuffer)) {
            setUploadError('Unable to read Excel file contents.');
            return;
          }
          const data = new Uint8Array(buffer);
          const workbook = XLSX.read(data, { type: 'array' });
          const firstSheetName = workbook.SheetNames[0];
          const worksheet = workbook.Sheets[firstSheetName];
          const jsonRows = XLSX.utils.sheet_to_json<DataRow>(worksheet, { defval: '' });
          if (!jsonRows || jsonRows.length === 0) {
            setUploadError('The uploaded Excel workbook has an empty first sheet.');
            return;
          }
          setRawData(jsonRows);
          setDatasetName(`${file.name} (${firstSheetName})`);
          resetFilters();
        } catch (err) {
          const message = err instanceof Error ? err.message : 'Unknown parsing error';
          setUploadError(`Excel parsing error: ${message}`);
        }
      };
      reader.readAsArrayBuffer(file);
    } else {
      setUploadError('Unsupported file format. Please upload a .CSV, .XLSX, or .XLS financial dataset.');
    }
  };

  const askGeminiAnalyst = async (questionText?: string) => {
    const query = (questionText ?? aiInput).trim();
    if (!query || aiLoading) return;

    setAiInput('');
    setAiMessages(prev => [...prev, { role: 'user', text: query }]);
    setAiLoading(true);

    if (!financials) {
      setAiMessages(prev => [
        ...prev,
        {
          role: 'assistant',
          text: 'No records match your current filter selection. Please reset filters or upload a valid dataset so I can analyze verified metrics.'
        }
      ]);
      setAiLoading(false);
      return;
    }

    const groundedDataSummary = {
      datasetName,
      activeFilters: filters,
      recordCount: filteredData.length,
      currencyUnit: financials.unit,
      schemaType: financials.isTelecom
        ? 'Telecom Financial & Operating Dataset'
        : 'Corporate P&L / Financial Statement',
      calculatedMetrics: {
        totalRevenue: `${financials.totalRevenue.toFixed(2)} ${financials.unit}`,
        costOfGoodsSold_or_VariableCost: `${financials.totalCOGS.toFixed(2)} ${financials.unit}`,
        grossProfit: `${financials.grossProfit.toFixed(2)} ${financials.unit}`,
        grossProfitMarginPct: `${financials.grossMarginPct.toFixed(2)}%`,
        operatingExpenses: `${financials.totalOpex.toFixed(2)} ${financials.unit}`,
        ...(financials.isTelecom
          ? {
              marketingSpend: `${financials.totalMktSpend.toFixed(2)} ${financials.unit}`,
              fixedCost: `${financials.totalFixedCost.toFixed(2)} ${financials.unit}`,
              weightedARPU: `Rs ${financials.weightedArpu.toFixed(2)}/month (${financials.arpuMethod})`,
              netSubscriberAdds: financials.totalNetAdds,
              churnedSubscribers: financials.totalChurned,
              periodChurnRatePct: financials.ratios.churnRatePct
                ? `${financials.ratios.churnRatePct.toFixed(2)}%`
                : 'N/A',
              latestClosingSubscribersSnapshot: `${financials.latestClosingSubscribers} (as of ${financials.latestPeriodLabel})`
            }
          : {}),
        operatingProfit_or_EBITDA: `${financials.operatingProfit.toFixed(2)} ${financials.unit}`,
        weightedOperatingOrEbitdaMarginPct: `${financials.weightedOperatingMarginPct.toFixed(2)}%`,
        netProfit: `${financials.effectiveNetProfit.toFixed(2)} ${financials.unit}`,
        netProfitMarginPct: `${financials.netProfitMarginPct.toFixed(2)}%`,
        latestPeriodQoQRevenueGrowthPct: `${financials.latestQoQGrowthPct.toFixed(2)}%`,
        cumulativeSpanRevenueGrowthPct: `${financials.overallSpanGrowthPct.toFixed(2)}%`
      },
      financialRatios: {
        balanceSheetAvailable: financials.bsSource.available,
        currentRatio:
          financials.ratios.currentRatio !== null
            ? `${financials.ratios.currentRatio.toFixed(2)}x`
            : 'N/A (No Balance Sheet in CSV)',
        quickRatio:
          financials.ratios.quickRatio !== null ? `${financials.ratios.quickRatio.toFixed(2)}x` : 'N/A',
        debtToEquity:
          financials.ratios.debtToEquity !== null ? `${financials.ratios.debtToEquity.toFixed(2)}x` : 'N/A',
        returnOnAssetsPct:
          financials.ratios.roa !== null ? `${financials.ratios.roa.toFixed(2)}%` : 'N/A',
        returnOnEquityPct:
          financials.ratios.roe !== null ? `${financials.ratios.roe.toFixed(2)}%` : 'N/A'
      },
      periodTrend: financials.periodSeries.map(p => ({
        period: p.label,
        revenue: p.revenue,
        cogs: p.cogs,
        opex: p.opex,
        ebitda: p.ebitda,
        ebitdaMarginPct: p.weightedEbitdaMargin,
        revGrowthPct: p.revGrowthPct
      })),
      topSegmentsOrCircles: dimensionBreakdown.slice(0, 6)
    };

    try {
      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query, groundedDataSummary })
      });

      const payload = (await response.json()) as { answer?: string; error?: string };
      if (!response.ok || !payload.answer) {
        throw new Error(payload.error || `Request failed with status ${response.status}`);
      }

      setAiMessages(prev => [...prev, { role: 'assistant', text: payload.answer! }]);
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'Unable to complete financial analysis request.';
      setAiMessages(prev => [
        ...prev,
        {
          role: 'assistant',
          text: message,
          isError: true
        }
      ]);
    } finally {
      setAiLoading(false);
    }
  };

  const navItems: Array<{
    id: ModuleId;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    meta?: string;
  }> = [
    { id: 'upload', label: '1. Data Upload & Audit', icon: Upload, meta: `${rawData.length.toLocaleString()}` },
    { id: 'performance', label: '2. Financial Performance', icon: BarChart3 },
    { id: 'ratios', label: '3. Financial Ratios', icon: Calculator },
    { id: 'dashboard', label: '4. Interactive Dashboard', icon: PieChartIcon },
    { id: 'ai', label: '5. AI Financial Analyst', icon: Bot },
    { id: 'forecast', label: '6. Financial Forecasting', icon: TrendingUp },
    { id: 'report', label: '7. Report Generation', icon: FileText }
  ];

  const hasHalfYearSelected =
    filters.fiscalYear.toUpperCase().includes('H1') || filters.fiscalYear.toUpperCase().includes('H2');
  const datasetContainsHalfYear = filterOptions.fiscalYears.some(
    y => y.toUpperCase().includes('H1') || y.toUpperCase().includes('H2')
  );

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col lg:flex-row font-sans">
      <aside className="w-full lg:w-72 bg-[#0A192F] text-white shrink-0 flex flex-col border-b lg:border-b-0 lg:border-r border-slate-800">
        <div className="p-5 border-b border-slate-800/90 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center shrink-0">
            <TrendingUp className="w-5 h-5 text-white" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-semibold text-blue-300 truncate">MBA Finance Studio</div>
            <h1 className="text-base font-bold tracking-tight text-white leading-tight truncate">
              FinSight Analytics
            </h1>
          </div>
        </div>

        <div className="px-4 py-3 bg-[#0F2342]/80 border-b border-slate-800/80 space-y-1">
          <div className="flex items-center justify-between gap-2 text-xs text-slate-400">
            <span className="font-semibold">Active Dataset</span>
            <span className="text-emerald-300 font-medium">
              {audit.schemaType === 'telecom' ? 'Telecom Schema' : 'Corporate P&L/BS'}
            </span>
          </div>
          <div className="text-xs font-medium text-slate-200 truncate" title={datasetName}>
            {datasetName}
          </div>
          <div className="text-xs text-slate-400 flex items-center gap-2 tabular-nums">
            <span>
              {filteredData.length.toLocaleString()} / {rawData.length.toLocaleString()} rows
            </span>
            <span aria-hidden="true">·</span>
            <span>{audit.colCount} cols</span>
          </div>
        </div>

        <nav className="flex-1 p-3 gap-1 overflow-x-auto lg:overflow-y-auto flex lg:flex-col">
          {navItems.map(item => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-300 hover:bg-[#0F2342] hover:text-white'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-white' : 'text-blue-400'}`} />
                  <span>{item.label}</span>
                </span>
                {item.meta && (
                  <span
                    className={`text-xs font-mono tabular-nums ${
                      active ? 'text-blue-100' : 'text-slate-400'
                    }`}
                  >
                    {item.meta}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-800 bg-[#081324] space-y-2">
          <div className="text-xs font-semibold text-slate-400">Quick Load Case Datasets</div>
          <button
            type="button"
            onClick={() => {
              setRawData(generateJioSampleDataset());
              setDatasetName('Reliance_Jio_Corrected_Data_FY24_FY27 (Built-in Sample)');
              resetFilters();
            }}
            className="w-full text-left px-3 py-2 rounded-lg bg-[#0F2342] hover:bg-blue-900/40 border border-slate-700/70 text-xs text-slate-200 flex items-center gap-2 transition-colors whitespace-nowrap"
          >
            <Smartphone className="w-3.5 h-3.5 text-blue-400 shrink-0" />
            <span className="truncate">Reliance Jio FY24–FY27 H1</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setRawData(generateCorporateSampleDataset());
              setDatasetName('Corporate_PnL_BalanceSheet_FY23_FY25 (Sample)');
              resetFilters();
            }}
            className="w-full text-left px-3 py-2 rounded-lg bg-[#0F2342] hover:bg-blue-900/40 border border-slate-700/70 text-xs text-slate-200 flex items-center gap-2 transition-colors whitespace-nowrap"
          >
            <Building2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <span className="truncate">Corporate P&amp;L + Balance Sheet</span>
          </button>
        </div>
      </aside>

      <main className="flex-1 flex flex-col min-w-0">
        <header className="bg-white border-b border-slate-200 px-4 sm:px-6 py-3.5 sticky top-0 z-20">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <Filter className="w-4 h-4 text-[#0A192F] shrink-0" />
              <span className="text-xs font-bold text-[#0A192F]">Global Analytical Slicers</span>
              {hasHalfYearSelected && (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-800">
                  <span aria-hidden="true">·</span>
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                  <span>
                    Half-Year Period ({filters.fiscalYear}): 6-Month Scope (Do not compare unadjusted against 12M FY)
                  </span>
                </span>
              )}
              {!hasHalfYearSelected && filters.fiscalYear === 'ALL' && datasetContainsHalfYear && (
                <span className="hidden xl:inline-flex items-center gap-1 text-xs text-slate-600">
                  <span aria-hidden="true">·</span>
                  <Info className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                  <span>Dataset includes FY27 H1 (6-month partial year)</span>
                </span>
              )}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors whitespace-nowrap shrink-0"
              >
                <RefreshCw className="w-3.5 h-3.5 shrink-0" />
                <span>Reset Filters</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('upload')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-white bg-[#0A192F] hover:bg-[#152e52] transition-colors whitespace-nowrap shrink-0"
              >
                <Upload className="w-3.5 h-3.5 shrink-0" />
                <span>Upload CSV / XLSX</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5">
            <div>
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                Fiscal Year
              </label>
              <select
                value={filters.fiscalYear}
                onChange={e => {
                  setFilters(f => ({ ...f, fiscalYear: e.target.value }));
                  setTablePage(1);
                }}
                className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:border-blue-600 focus:outline-none"
              >
                <option value="ALL">All Years</option>
                {filterOptions.fiscalYears.map(y => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">Quarter</label>
              <select
                value={filters.fiscalQuarter}
                onChange={e => {
                  setFilters(f => ({ ...f, fiscalQuarter: e.target.value }));
                  setTablePage(1);
                }}
                className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:border-blue-600 focus:outline-none"
              >
                <option value="ALL">All Quarters</option>
                {filterOptions.fiscalQuarters.map(q => (
                  <option key={q} value={q}>
                    {q}
                  </option>
                ))}
              </select>
            </div>

            {filterOptions.circles.length > 0 && (
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                  Circle / Region
                </label>
                <select
                  value={filters.circle}
                  onChange={e => {
                    setFilters(f => ({ ...f, circle: e.target.value }));
                    setTablePage(1);
                  }}
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:border-blue-600 focus:outline-none"
                >
                  <option value="ALL">All Circles ({filterOptions.circles.length})</option>
                  {filterOptions.circles.map(c => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {filterOptions.plans.length > 0 && (
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                  Plan / Product
                </label>
                <select
                  value={filters.plan}
                  onChange={e => {
                    setFilters(f => ({ ...f, plan: e.target.value }));
                    setTablePage(1);
                  }}
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:border-blue-600 focus:outline-none"
                >
                  <option value="ALL">All Plans</option>
                  {filterOptions.plans.map(p => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {filterOptions.segments.length > 0 && (
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                  Segment
                </label>
                <select
                  value={filters.segment}
                  onChange={e => {
                    setFilters(f => ({ ...f, segment: e.target.value }));
                    setTablePage(1);
                  }}
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:border-blue-600 focus:outline-none"
                >
                  <option value="ALL">All Segments</option>
                  {filterOptions.segments.map(s => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {filterOptions.networks.length > 0 && (
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                  Network
                </label>
                <select
                  value={filters.network}
                  onChange={e => {
                    setFilters(f => ({ ...f, network: e.target.value }));
                    setTablePage(1);
                  }}
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:border-blue-600 focus:outline-none"
                >
                  <option value="ALL">All Networks</option>
                  {filterOptions.networks.map(n => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                Period From
              </label>
              <input
                type="date"
                value={filters.startDate}
                onChange={e => {
                  setFilters(f => ({ ...f, startDate: e.target.value }));
                  setTablePage(1);
                }}
                className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs text-slate-800 focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                Period To
              </label>
              <input
                type="date"
                value={filters.endDate}
                onChange={e => {
                  setFilters(f => ({ ...f, endDate: e.target.value }));
                  setTablePage(1);
                }}
                className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs text-slate-800 focus:border-blue-600 focus:outline-none"
              />
            </div>
          </div>
        </header>

        {filteredData.length === 0 ? (
          <div className="p-8 m-6 bg-white rounded-xl border border-amber-200 text-center max-w-xl mx-auto my-12">
            <AlertTriangle className="w-12 h-12 text-amber-500 mx-auto mb-3" />
            <h2 className="text-lg font-bold text-[#0A192F]">
              No Records Match Current Filter Selection
            </h2>
            <p className="text-sm text-slate-600 mt-1 mb-5">
              Zero rows remain after applying your Fiscal Year, Quarter, Circle, Plan, Segment, Network, or Date range criteria.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="px-4 py-2 rounded-lg bg-[#0A192F] text-white text-sm font-semibold hover:bg-blue-900 transition-colors"
            >
              Reset All Filters
            </button>
          </div>
        ) : (
          <div className="p-4 sm:p-6 space-y-6 max-w-[1600px] w-full mx-auto">
            {activeTab === 'upload' && (
              <ModuleUpload
                audit={audit}
                filteredData={filteredData}
                uploadError={uploadError}
                onFileUpload={handleFileUpload}
                tableSearch={tableSearch}
                onTableSearchChange={setTableSearch}
                tablePage={tablePage}
                onTablePageChange={setTablePage}
              />
            )}

            {activeTab === 'performance' && financials && (
              <ModulePerformance
                financials={financials}
                recordCount={filteredData.length}
                bsSupplement={bsSupplement}
              />
            )}

            {activeTab === 'ratios' && financials && (
              <ModuleRatios
                audit={audit}
                financials={financials}
                bsSupplement={bsSupplement}
                onUpdateBsSupplement={setBsSupplement}
              />
            )}

            {activeTab === 'dashboard' && financials && (
              <ModuleDashboard
                financials={financials}
                expensePieData={expensePieData}
                dimensionBreakdown={dimensionBreakdown}
                breakdownDim={breakdownDim}
                onBreakdownDimChange={setBreakdownDim}
                breakdownMetric={breakdownMetric}
                onBreakdownMetricChange={setBreakdownMetric}
                datasetContainsHalfYear={datasetContainsHalfYear}
              />
            )}

            {activeTab === 'ai' && financials && (
              <ModuleAiAnalyst
                financials={financials}
                recordCount={filteredData.length}
                aiMessages={aiMessages}
                aiInput={aiInput}
                onAiInputChange={setAiInput}
                aiLoading={aiLoading}
                onAskQuestion={askGeminiAnalyst}
              />
            )}

            {activeTab === 'forecast' && financials && (
              <ModuleForecast financials={financials} forecastData={forecastData} />
            )}

            {activeTab === 'report' && financials && executiveInsights && (
              <ModuleReport
                datasetName={datasetName}
                recordCount={filteredData.length}
                filters={filters}
                filterOptions={filterOptions}
                financials={financials}
                executiveInsights={executiveInsights}
                onExportExcel={() =>
                  exportExecutiveExcel(datasetName, filters, filteredData, financials, forecastData)
                }
                onExportPDF={() =>
                  exportExecutivePDF(datasetName, filteredData, financials, executiveInsights)
                }
              />
            )}
          </div>
        )}
      </main>
    </div>
  );
}
