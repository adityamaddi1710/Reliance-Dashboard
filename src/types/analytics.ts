export type DataRow = Record<string, string | number | boolean | null | undefined>;

export type SchemaType = 'empty' | 'telecom' | 'corporate';

export type ModuleId =
  | 'upload'
  | 'performance'
  | 'ratios'
  | 'dashboard'
  | 'ai'
  | 'forecast'
  | 'report';

export interface ColumnStat {
  name: string;
  missing: number;
  numericCount: number;
  sampleValue: unknown;
  inferredType: 'numeric' | 'date' | 'categorical/text';
}

export interface DatasetAudit {
  schemaType: SchemaType;
  hasBalanceSheet: boolean;
  rowCount: number;
  colCount: number;
  columns: ColumnStat[];
  duplicateRowIds: number;
  zeroRevenueRows: number;
  invalidDateRows: number;
  unitLabel: 'Cr' | 'M';
}

export interface BalanceSheetSupplement {
  enabled: boolean;
  currentAssets: string;
  inventory: string;
  currentLiabilities: string;
  totalDebt: string;
  totalEquity: string;
  totalAssets: string;
  taxRatePct: string;
}

export interface GlobalFilters {
  fiscalYear: string;
  fiscalQuarter: string;
  circle: string;
  plan: string;
  segment: string;
  network: string;
  startDate: string;
  endDate: string;
}

export interface FilterOptions {
  fiscalYears: string[];
  fiscalQuarters: string[];
  circles: string[];
  plans: string[];
  segments: string[];
  networks: string[];
}

export interface PeriodPoint {
  periodKey: string;
  periodNo: number;
  label: string;
  fiscalYear: string;
  fiscalQuarter: string;
  periodStart: string;
  periodEnd: string;
  revenue: number;
  cogs: number;
  marketing: number;
  fixedCost: number;
  opex: number;
  ebitda: number;
  netProfit: number;
  closingSubs: number;
  openingSubs: number;
  grossAdds: number;
  churned: number;
  netAdds: number;
  subMonths: number;
  arpuXSubMonths: number;
  ca: number;
  inv: number;
  cl: number;
  debt: number;
  eq: number;
  ta: number;
  revGrowthPct: number | null;
  weightedEbitdaMargin: number;
  netMargin: number;
  weightedArpu: number;
}

export interface YearPoint {
  fiscalYear: string;
  isHalfYear: boolean;
  revenue: number;
  cogs: number;
  opex: number;
  ebitda: number;
  netProfit: number;
  netAdds: number;
  quartersCount: number;
  ebitdaMargin: number;
}

export interface BalanceSheetSource {
  available: boolean;
  sourceLabel: string;
  ca?: number;
  inv?: number;
  cl?: number;
  debt?: number;
  eq?: number;
  ta?: number;
}

export interface FinancialRatios {
  currentRatio: number | null;
  quickRatio: number | null;
  debtToEquity: number | null;
  roa: number | null;
  roe: number | null;
  grossProfitMargin: number;
  netProfitMargin: number;
  weightedEbitdaMargin: number;
  churnRatePct: number | null;
}

export interface ComputedFinancials {
  isTelecom: boolean;
  unit: 'Cr' | 'M';
  hasExplicitNetProfit: boolean;
  totalRevenue: number;
  totalCOGS: number;
  grossProfit: number;
  grossMarginPct: number;
  totalMktSpend: number;
  totalFixedCost: number;
  totalOpex: number;
  operatingProfit: number;
  weightedOperatingMarginPct: number;
  effectiveNetProfit: number;
  netProfitMarginPct: number;
  latestQoQGrowthPct: number;
  overallSpanGrowthPct: number;
  weightedArpu: number;
  arpuMethod: string;
  totalGrossAdds: number;
  totalChurned: number;
  totalMigrationNet: number;
  totalNetAdds: number;
  latestClosingSubscribers: number;
  latestPeriodLabel: string;
  periodSeries: PeriodPoint[];
  yearSeries: YearPoint[];
  bsSource: BalanceSheetSource;
  ratios: FinancialRatios;
}

export interface DimensionBreakdownItem {
  name: string;
  revenue: number;
  ebitda: number;
  netAdds: number;
  subMonths: number;
  arpuXSub: number;
  churned: number;
  opening: number;
  ebitdaMargin: number;
  arpu: number;
  churnPct: number;
}

export interface ExpensePieSlice {
  name: string;
  value: number;
  color: string;
}

export interface ForecastPoint {
  step: number;
  periodIndex: number;
  label: string;
  predicted: number;
  lower95: number;
  upper95: number;
}

export interface OLSRegressionResult {
  forecastPoints: ForecastPoint[];
  slope: number;
  intercept: number;
  rSquared: number;
  stdError: number;
}

export interface ForecastCombinedPoint {
  label: string;
  type: 'Actual' | 'Forecast';
  actualRevenue: number | null;
  predictedRevenue: number | null;
  revLower?: number;
  revUpper?: number;
  actualOpex: number | null;
  predictedOpex: number | null;
}

export interface ForecastScheduleRow {
  period: string;
  predictedRev: number;
  lower95: number;
  upper95: number;
  predictedOpex: number;
  projectedOperatingProfit: number;
  projectedMarginPct: number;
}

export interface ForecastSummary {
  revForecast: OLSRegressionResult;
  opexForecast: OLSRegressionResult;
  combinedChart: ForecastCombinedPoint[];
  schedule: ForecastScheduleRow[];
}

export interface InsightObservation {
  title: string;
  metric: string;
  detail: string;
}

export interface InsightRecommendation {
  action: string;
  rationale: string;
}

export interface ExecutiveInsights {
  positives: InsightObservation[];
  risks: InsightObservation[];
  recommendations: InsightRecommendation[];
}

export interface AiChatMessage {
  role: 'user' | 'assistant';
  text: string;
  isError?: boolean;
}
