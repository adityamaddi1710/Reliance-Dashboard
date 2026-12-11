import {
  BalanceSheetSupplement,
  ColumnStat,
  ComputedFinancials,
  DataRow,
  DatasetAudit,
  DimensionBreakdownItem,
  ExecutiveInsights,
  ExpensePieSlice,
  FilterOptions,
  ForecastSummary,
  GlobalFilters,
  OLSRegressionResult,
  PeriodPoint,
  YearPoint
} from '../types/analytics';

export const parseFlexibleDate = (val: unknown): Date | null => {
  if (!val) return null;
  if (val instanceof Date && !isNaN(val.getTime())) return val;
  const str = String(val).trim();
  const dmy = str.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/);
  if (dmy) {
    const day = parseInt(dmy[1], 10);
    const month = parseInt(dmy[2], 10) - 1;
    const year = parseInt(dmy[3], 10);
    const d = new Date(year, month, day);
    if (d.getFullYear() === year && d.getMonth() === month && d.getDate() === day) return d;
  }
  const ymd = str.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
  if (ymd) {
    const d = new Date(parseInt(ymd[1], 10), parseInt(ymd[2], 10) - 1, parseInt(ymd[3], 10));
    if (!isNaN(d.getTime())) return d;
  }
  const fallback = new Date(str);
  return isNaN(fallback.getTime()) ? null : fallback;
};

export const toNum = (val: unknown): number => {
  if (val === null || val === undefined || val === '') return 0;
  if (typeof val === 'number') return isFinite(val) ? val : 0;
  const cleaned = String(val).replace(/[₹$,%\s,]/g, '');
  const parsed = parseFloat(cleaned);
  return isFinite(parsed) ? parsed : 0;
};

export const fmtCurrency = (val: number | null | undefined, unit: string = 'Cr'): string => {
  if (val === null || val === undefined || !isFinite(val)) return 'N/A';
  const abs = Math.abs(val);
  const sign = val < 0 ? '-' : '';
  if (abs >= 100000) return `${sign}₹${(abs / 100000).toFixed(2)}L ${unit}`;
  return `${sign}₹${abs.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${unit}`;
};

export const fmtNumber = (val: number | null | undefined, decimals = 2): string => {
  if (val === null || val === undefined || !isFinite(val)) return 'N/A';
  return val.toLocaleString('en-IN', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
};

export const fmtCompactInt = (val: number | null | undefined): string => {
  if (val === null || val === undefined || !isFinite(val)) return 'N/A';
  const abs = Math.abs(val);
  const sign = val < 0 ? '-' : '';
  if (abs >= 10000000) return `${sign}${(abs / 10000000).toFixed(2)} Cr`;
  if (abs >= 100000) return `${sign}${(abs / 100000).toFixed(2)} L`;
  return `${sign}${Math.round(abs).toLocaleString('en-IN')}`;
};

export const analyzeDatasetSchemaAndQuality = (rows: DataRow[]): DatasetAudit => {
  if (!rows || rows.length === 0) {
    return {
      schemaType: 'empty',
      hasBalanceSheet: false,
      rowCount: 0,
      colCount: 0,
      columns: [],
      duplicateRowIds: 0,
      zeroRevenueRows: 0,
      invalidDateRows: 0,
      unitLabel: 'Cr'
    };
  }

  const keys = Object.keys(rows[0]);
  const keySet = new Set(keys.map(k => k.toLowerCase()));

  const isTelecom =
    keySet.has('revenue_cr') ||
    keySet.has('arpu_rs_per_month') ||
    keySet.has('ebitda_cr') ||
    keySet.has('circle');
  const hasBalanceSheet = keySet.has('current_assets') && keySet.has('current_liabilities');

  const rowIds = new Set<string | number>();
  let duplicateRowIds = 0;
  let zeroRevenueRows = 0;
  let invalidDateRows = 0;

  const colStats: ColumnStat[] = keys.map(col => ({
    name: col,
    missing: 0,
    numericCount: 0,
    sampleValue: rows[0][col],
    inferredType: 'categorical/text'
  }));

  rows.forEach(row => {
    const rid = row.Row_ID;
    if (rid !== undefined && rid !== null && rid !== '' && typeof rid !== 'boolean') {
      if (rowIds.has(rid)) duplicateRowIds++;
      else rowIds.add(rid);
    }

    const revVal = row.Revenue_Cr !== undefined ? toNum(row.Revenue_Cr) : toNum(row.Revenue);
    if (revVal === 0) zeroRevenueRows++;

    if (row.Period_Start !== undefined && row.Period_Start !== '') {
      if (!parseFlexibleDate(row.Period_Start)) invalidDateRows++;
    }

    colStats.forEach(stat => {
      const v = row[stat.name];
      if (v === null || v === undefined || String(v).trim() === '' || String(v).toLowerCase() === 'nan') {
        stat.missing++;
      } else {
        const cleaned = String(v).replace(/,/g, '');
        if (typeof v === 'number' || (!isNaN(parseFloat(cleaned)) && isFinite(Number(cleaned)))) {
          stat.numericCount++;
        }
      }
    });
  });

  colStats.forEach(stat => {
    const nonMissing = rows.length - stat.missing;
    const lower = stat.name.toLowerCase();
    if (lower.includes('date') || lower.includes('period_start') || lower.includes('period_end')) {
      stat.inferredType = 'date';
    } else if (nonMissing > 0 && stat.numericCount / nonMissing > 0.85) {
      stat.inferredType = 'numeric';
    } else {
      stat.inferredType = 'categorical/text';
    }
  });

  return {
    schemaType: isTelecom ? 'telecom' : 'corporate',
    hasBalanceSheet,
    rowCount: rows.length,
    colCount: keys.length,
    columns: colStats,
    duplicateRowIds,
    zeroRevenueRows,
    invalidDateRows,
    unitLabel: isTelecom ? 'Cr' : 'M'
  };
};

export const extractFilterOptions = (rawData: DataRow[]): FilterOptions => {
  const getUnique = (field: string): string[] => {
    const vals = new Set<string>();
    rawData.forEach(r => {
      const v = r[field];
      if (v !== undefined && v !== null && String(v).trim() !== '') {
        vals.add(String(v).trim());
      }
    });
    return Array.from(vals);
  };

  return {
    fiscalYears: getUnique('Fiscal_Year'),
    fiscalQuarters: getUnique('Fiscal_Quarter'),
    circles: getUnique('Circle').sort(),
    plans: getUnique('Plan'),
    segments: getUnique('Segment'),
    networks: getUnique('Network')
  };
};

export const computeFinancials = (
  filteredData: DataRow[],
  audit: DatasetAudit,
  bsSupplement: BalanceSheetSupplement
): ComputedFinancials | null => {
  if (!filteredData || filteredData.length === 0) return null;

  const isTelecom = audit.schemaType === 'telecom';
  const unit = audit.unitLabel;

  let totalRevenue = 0;
  let totalCOGS = 0;
  let totalMktSpend = 0;
  let totalFixedCost = 0;
  let totalOpex = 0;
  let totalEBITDA = 0;
  let totalNetProfit = 0;
  let hasExplicitNetProfit = false;

  let totalSubMonths = 0;
  let totalArpuXSubMonths = 0;
  let simpleArpuSum = 0;
  let arpuRowCount = 0;
  let totalGrossAdds = 0;
  let totalChurned = 0;
  let totalMigrationNet = 0;
  let totalNetAdds = 0;
  let totalOpeningSubs = 0;

  const periodMap = new Map<string, Omit<PeriodPoint, 'revGrowthPct' | 'weightedEbitdaMargin' | 'netMargin' | 'weightedArpu'>>();
  const yearMap = new Map<string, Omit<YearPoint, 'quartersCount' | 'ebitdaMargin'> & { quartersCount: Set<string> }>();

  filteredData.forEach(row => {
    const rev = isTelecom ? toNum(row.Revenue_Cr) : toNum(row.Revenue);
    const cogs = isTelecom ? toNum(row.Variable_Cost_Cr) : toNum(row.COGS);
    const mkt = isTelecom ? toNum(row.Marketing_Spend_Cr) : 0;
    const fix = isTelecom ? toNum(row.Fixed_Cost_Cr) : 0;
    const opex = isTelecom ? mkt + fix : toNum(row.Operating_Expenses);
    const ebitda = isTelecom
      ? row.EBITDA_Cr !== undefined
        ? toNum(row.EBITDA_Cr)
        : rev - cogs - opex
      : row.Operating_Profit !== undefined
      ? toNum(row.Operating_Profit)
      : rev - cogs - opex;

    let rowNetProfit = 0;
    if (row.Net_Profit !== undefined && row.Net_Profit !== '') {
      rowNetProfit = toNum(row.Net_Profit);
      hasExplicitNetProfit = true;
    } else {
      rowNetProfit = ebitda;
    }

    totalRevenue += rev;
    totalCOGS += cogs;
    totalMktSpend += mkt;
    totalFixedCost += fix;
    totalOpex += opex;
    totalEBITDA += ebitda;
    totalNetProfit += rowNetProfit;

    const subM = toNum(row.Sub_Months);
    const arpuXSub = toNum(row.ARPU_x_Sub_Months);
    const arpu = toNum(row.ARPU_Rs_per_month);
    if (arpu > 0) {
      simpleArpuSum += arpu;
      arpuRowCount++;
    }
    totalSubMonths += subM;
    totalArpuXSubMonths += arpuXSub > 0 ? arpuXSub : arpu * subM;
    totalGrossAdds += toNum(row.Gross_Adds);
    totalChurned += toNum(row.Churned);
    totalMigrationNet += toNum(row.Migration_Net);
    totalNetAdds += toNum(row.Net_Adds);
    totalOpeningSubs += toNum(row.Opening_Subscribers);

    const fy = String(row.Fiscal_Year || 'Period');
    const fq = String(row.Fiscal_Quarter || '');
    const pNo = row.Period_No !== undefined ? toNum(row.Period_No) : 0;
    const periodKey = pNo > 0 ? `${String(pNo).padStart(2, '0')}_${fy} ${fq}`.trim() : `${fy} ${fq}`.trim();
    const periodLabel = `${fy} ${fq}`.trim();

    if (!periodMap.has(periodKey)) {
      periodMap.set(periodKey, {
        periodKey,
        periodNo: pNo,
        label: periodLabel,
        fiscalYear: fy,
        fiscalQuarter: fq,
        periodStart: String(row.Period_Start || ''),
        periodEnd: String(row.Period_End || ''),
        revenue: 0,
        cogs: 0,
        marketing: 0,
        fixedCost: 0,
        opex: 0,
        ebitda: 0,
        netProfit: 0,
        closingSubs: 0,
        openingSubs: 0,
        grossAdds: 0,
        churned: 0,
        netAdds: 0,
        subMonths: 0,
        arpuXSubMonths: 0,
        ca: 0,
        inv: 0,
        cl: 0,
        debt: 0,
        eq: 0,
        ta: 0
      });
    }

    const pObj = periodMap.get(periodKey)!;
    pObj.revenue += rev;
    pObj.cogs += cogs;
    pObj.marketing += mkt;
    pObj.fixedCost += fix;
    pObj.opex += opex;
    pObj.ebitda += ebitda;
    pObj.netProfit += rowNetProfit;
    pObj.closingSubs += toNum(row.Closing_Subscribers);
    pObj.openingSubs += toNum(row.Opening_Subscribers);
    pObj.grossAdds += toNum(row.Gross_Adds);
    pObj.churned += toNum(row.Churned);
    pObj.netAdds += toNum(row.Net_Adds);
    pObj.subMonths += subM;
    pObj.arpuXSubMonths += arpuXSub > 0 ? arpuXSub : arpu * subM;
    pObj.ca += toNum(row.Current_Assets);
    pObj.inv += toNum(row.Inventory);
    pObj.cl += toNum(row.Current_Liabilities);
    pObj.debt += toNum(row.Total_Debt);
    pObj.eq += toNum(row.Total_Equity);
    pObj.ta += toNum(row.Total_Assets);

    if (!yearMap.has(fy)) {
      yearMap.set(fy, {
        fiscalYear: fy,
        isHalfYear: fy.toUpperCase().includes('H1') || fy.toUpperCase().includes('H2'),
        revenue: 0,
        cogs: 0,
        opex: 0,
        ebitda: 0,
        netProfit: 0,
        netAdds: 0,
        quartersCount: new Set()
      });
    }
    const yObj = yearMap.get(fy)!;
    yObj.revenue += rev;
    yObj.cogs += cogs;
    yObj.opex += opex;
    yObj.ebitda += ebitda;
    yObj.netProfit += rowNetProfit;
    yObj.netAdds += toNum(row.Net_Adds);
    if (fq) yObj.quartersCount.add(fq);
  });

  const periodSeries: PeriodPoint[] = Array.from(periodMap.values())
    .sort((a, b) => (a.periodNo && b.periodNo ? a.periodNo - b.periodNo : a.periodKey.localeCompare(b.periodKey)))
    .map((p, idx, arr) => {
      const prevRev = idx > 0 ? arr[idx - 1].revenue : 0;
      const revGrowthPct = prevRev > 0 ? ((p.revenue - prevRev) / prevRev) * 100 : null;
      const weightedEbitdaMargin = p.revenue > 0 ? (p.ebitda / p.revenue) * 100 : 0;
      const netMargin = p.revenue > 0 ? (p.netProfit / p.revenue) * 100 : 0;
      const weightedArpu = p.subMonths > 0 ? p.arpuXSubMonths / p.subMonths : 0;
      return {
        ...p,
        revenue: Number(p.revenue.toFixed(2)),
        cogs: Number(p.cogs.toFixed(2)),
        marketing: Number(p.marketing.toFixed(2)),
        fixedCost: Number(p.fixedCost.toFixed(2)),
        opex: Number(p.opex.toFixed(2)),
        ebitda: Number(p.ebitda.toFixed(2)),
        netProfit: Number(p.netProfit.toFixed(2)),
        revGrowthPct: revGrowthPct !== null ? Number(revGrowthPct.toFixed(2)) : null,
        weightedEbitdaMargin: Number(weightedEbitdaMargin.toFixed(2)),
        netMargin: Number(netMargin.toFixed(2)),
        weightedArpu: Number(weightedArpu.toFixed(2))
      };
    });

  const yearSeries: YearPoint[] = Array.from(yearMap.values()).map(y => ({
    ...y,
    quartersCount: y.quartersCount.size,
    revenue: Number(y.revenue.toFixed(2)),
    cogs: Number(y.cogs.toFixed(2)),
    opex: Number(y.opex.toFixed(2)),
    ebitda: Number(y.ebitda.toFixed(2)),
    netProfit: Number(y.netProfit.toFixed(2)),
    ebitdaMargin: y.revenue > 0 ? Number(((y.ebitda / y.revenue) * 100).toFixed(2)) : 0
  }));

  const grossProfit = totalRevenue - totalCOGS;
  const grossMarginPct = totalRevenue > 0 ? (grossProfit / totalRevenue) * 100 : 0;
  const operatingProfit = totalEBITDA;
  const weightedOperatingMarginPct = totalRevenue > 0 ? (operatingProfit / totalRevenue) * 100 : 0;

  const effectiveNetProfit = hasExplicitNetProfit
    ? totalNetProfit
    : bsSupplement.enabled
    ? operatingProfit * (1 - toNum(bsSupplement.taxRatePct) / 100)
    : operatingProfit;

  const netProfitMarginPct = totalRevenue > 0 ? (effectiveNetProfit / totalRevenue) * 100 : 0;

  const firstPeriodRev = periodSeries.length > 0 ? periodSeries[0].revenue : 0;
  const latestPeriodRev = periodSeries.length > 0 ? periodSeries[periodSeries.length - 1].revenue : 0;
  const prevLatestRev = periodSeries.length > 1 ? periodSeries[periodSeries.length - 2].revenue : 0;
  const latestQoQGrowthPct = prevLatestRev > 0 ? ((latestPeriodRev - prevLatestRev) / prevLatestRev) * 100 : 0;
  const overallSpanGrowthPct = firstPeriodRev > 0 ? ((latestPeriodRev - firstPeriodRev) / firstPeriodRev) * 100 : 0;

  const weightedArpu =
    totalSubMonths > 0 ? totalArpuXSubMonths / totalSubMonths : arpuRowCount > 0 ? simpleArpuSum / arpuRowCount : 0;
  const arpuMethod =
    totalSubMonths > 0
      ? 'Weighted by Subscriber-Months: SUM(ARPU × Sub_Months) / SUM(Sub_Months)'
      : 'Simple Arithmetic Mean across rows';

  const latestPeriodObj = periodSeries.length > 0 ? periodSeries[periodSeries.length - 1] : null;
  const latestClosingSubscribers = latestPeriodObj ? latestPeriodObj.closingSubs : 0;
  const latestPeriodLabel = latestPeriodObj ? latestPeriodObj.label : 'N/A';

  const bsSource =
    audit.hasBalanceSheet && latestPeriodObj
      ? {
          available: true,
          sourceLabel: `Dataset Balance Sheet (${latestPeriodObj.label} Snapshot)`,
          ca: latestPeriodObj.ca,
          inv: latestPeriodObj.inv,
          cl: latestPeriodObj.cl,
          debt: latestPeriodObj.debt,
          eq: latestPeriodObj.eq,
          ta: latestPeriodObj.ta
        }
      : bsSupplement.enabled && toNum(bsSupplement.currentLiabilities) > 0
      ? {
          available: true,
          sourceLabel: 'User-Supplied Balance Sheet Supplement',
          ca: toNum(bsSupplement.currentAssets),
          inv: toNum(bsSupplement.inventory),
          cl: toNum(bsSupplement.currentLiabilities),
          debt: toNum(bsSupplement.totalDebt),
          eq: toNum(bsSupplement.totalEquity),
          ta: toNum(bsSupplement.totalAssets)
        }
      : { available: false, sourceLabel: 'Not present in uploaded P&L/Operating CSV' };

  const ratios = {
    currentRatio: bsSource.available && bsSource.cl && bsSource.cl > 0 ? (bsSource.ca ?? 0) / bsSource.cl : null,
    quickRatio:
      bsSource.available && bsSource.cl && bsSource.cl > 0
        ? ((bsSource.ca ?? 0) - (bsSource.inv ?? 0)) / bsSource.cl
        : null,
    debtToEquity: bsSource.available && bsSource.eq && bsSource.eq > 0 ? (bsSource.debt ?? 0) / bsSource.eq : null,
    roa: bsSource.available && bsSource.ta && bsSource.ta > 0 ? (effectiveNetProfit / bsSource.ta) * 100 : null,
    roe: bsSource.available && bsSource.eq && bsSource.eq > 0 ? (effectiveNetProfit / bsSource.eq) * 100 : null,
    grossProfitMargin: grossMarginPct,
    netProfitMargin: netProfitMarginPct,
    weightedEbitdaMargin: weightedOperatingMarginPct,
    churnRatePct: totalOpeningSubs > 0 ? (totalChurned / totalOpeningSubs) * 100 : null
  };

  return {
    isTelecom,
    unit,
    hasExplicitNetProfit,
    totalRevenue,
    totalCOGS,
    grossProfit,
    grossMarginPct,
    totalMktSpend,
    totalFixedCost,
    totalOpex,
    operatingProfit,
    weightedOperatingMarginPct,
    effectiveNetProfit,
    netProfitMarginPct,
    latestQoQGrowthPct,
    overallSpanGrowthPct,
    weightedArpu,
    arpuMethod,
    totalGrossAdds,
    totalChurned,
    totalMigrationNet,
    totalNetAdds,
    latestClosingSubscribers,
    latestPeriodLabel,
    periodSeries,
    yearSeries,
    bsSource,
    ratios
  };
};

export const computeDimensionBreakdown = (
  filteredData: DataRow[],
  breakdownDim: string,
  breakdownMetric: 'revenue' | 'ebitda' | 'arpu' | 'netAdds',
  schemaType: DatasetAudit['schemaType']
): DimensionBreakdownItem[] => {
  if (!filteredData || filteredData.length === 0) return [];
  const dimKey =
    filteredData[0][breakdownDim] !== undefined
      ? breakdownDim
      : filteredData[0].Segment !== undefined
      ? 'Segment'
      : 'Fiscal_Year';
  const map = new Map<
    string,
    Omit<DimensionBreakdownItem, 'ebitdaMargin' | 'arpu' | 'churnPct'>
  >();

  filteredData.forEach(r => {
    const key = String(r[dimKey] || 'Unspecified');
    if (!map.has(key)) {
      map.set(key, {
        name: key,
        revenue: 0,
        ebitda: 0,
        netAdds: 0,
        subMonths: 0,
        arpuXSub: 0,
        churned: 0,
        opening: 0
      });
    }
    const item = map.get(key)!;
    const rev = schemaType === 'telecom' ? toNum(r.Revenue_Cr) : toNum(r.Revenue);
    const ebitda = schemaType === 'telecom' ? toNum(r.EBITDA_Cr) : toNum(r.Operating_Profit);
    item.revenue += rev;
    item.ebitda += ebitda;
    item.netAdds += toNum(r.Net_Adds);
    item.subMonths += toNum(r.Sub_Months);
    item.arpuXSub += toNum(r.ARPU_x_Sub_Months);
    item.churned += toNum(r.Churned);
    item.opening += toNum(r.Opening_Subscribers);
  });

  return Array.from(map.values())
    .map(d => ({
      ...d,
      revenue: Number(d.revenue.toFixed(2)),
      ebitda: Number(d.ebitda.toFixed(2)),
      ebitdaMargin: d.revenue > 0 ? Number(((d.ebitda / d.revenue) * 100).toFixed(2)) : 0,
      arpu: d.subMonths > 0 ? Number((d.arpuXSub / d.subMonths).toFixed(2)) : 0,
      churnPct: d.opening > 0 ? Number(((d.churned / d.opening) * 100).toFixed(2)) : 0
    }))
    .sort((a, b) => b[breakdownMetric] - a[breakdownMetric]);
};

export const computeExpensePie = (financials: ComputedFinancials | null): ExpensePieSlice[] => {
  if (!financials) return [];
  if (financials.isTelecom) {
    return [
      { name: 'Variable / Network Direct Cost', value: Number(financials.totalCOGS.toFixed(2)), color: '#0F2342' },
      { name: 'Fixed Infrastructure & Ops Cost', value: Number(financials.totalFixedCost.toFixed(2)), color: '#2563EB' },
      { name: 'Marketing & Acquisition Spend', value: Number(financials.totalMktSpend.toFixed(2)), color: '#F59E0B' }
    ].filter(x => x.value > 0);
  }
  return [
    { name: 'Cost of Goods Sold (COGS)', value: Number(financials.totalCOGS.toFixed(2)), color: '#0F2342' },
    { name: 'Operating Expenses (SG&A)', value: Number(financials.totalOpex.toFixed(2)), color: '#2563EB' }
  ].filter(x => x.value > 0);
};

export const computeOLSForecast = (
  series: PeriodPoint[],
  valueKey: 'revenue' | 'opex',
  steps = 3
): OLSRegressionResult => {
  const n = series.length;
  if (n < 2) return { forecastPoints: [], slope: 0, intercept: 0, rSquared: 0, stdError: 0 };

  let sumX = 0;
  let sumY = 0;
  let sumXY = 0;
  let sumX2 = 0;

  series.forEach((pt, idx) => {
    const x = idx + 1;
    const y = toNum(pt[valueKey]);
    sumX += x;
    sumY += y;
    sumXY += x * y;
    sumX2 += x * x;
  });

  const denom = n * sumX2 - sumX * sumX;
  const slope = denom !== 0 ? (n * sumXY - sumX * sumY) / denom : 0;
  const intercept = (sumY - slope * sumX) / n;

  const meanY = sumY / n;
  let ssTot = 0;
  let ssRes = 0;

  series.forEach((pt, idx) => {
    const x = idx + 1;
    const y = toNum(pt[valueKey]);
    const yHat = intercept + slope * x;
    ssTot += Math.pow(y - meanY, 2);
    ssRes += Math.pow(y - yHat, 2);
  });

  const rSquared = ssTot > 0 ? Math.max(0, Math.min(1, 1 - ssRes / ssTot)) : 0;
  const stdError = n > 2 ? Math.sqrt(ssRes / (n - 2)) : Math.abs(meanY * 0.05);

  const seasonalFactors = [1, 1, 1, 1];
  if (n >= 4) {
    const bucketRatios: number[][] = [[], [], [], []];
    series.forEach((pt, idx) => {
      const yHat = intercept + slope * (idx + 1);
      if (yHat > 0) bucketRatios[idx % 4].push(toNum(pt[valueKey]) / yHat);
    });
    bucketRatios.forEach((arr, bIdx) => {
      if (arr.length > 0) {
        const avg = arr.reduce((a, b) => a + b, 0) / arr.length;
        seasonalFactors[bIdx] = Math.max(0.85, Math.min(1.15, avg));
      }
    });
  }

  const forecastPoints = [];
  for (let s = 1; s <= steps; s++) {
    const futureX = n + s;
    const trendVal = intercept + slope * futureX;
    const seasonalMult = seasonalFactors[(futureX - 1) % 4];
    const predicted = Math.max(0, trendVal * seasonalMult);
    const marginOfError =
      1.96 *
      stdError *
      Math.sqrt(
        1 +
          1 / n +
          Math.pow(futureX - (n + 1) / 2, 2) / Math.max(1, sumX2 - n * Math.pow((n + 1) / 2, 2))
      );

    forecastPoints.push({
      step: s,
      periodIndex: futureX,
      label: `Forecast +${s}`,
      predicted: Number(predicted.toFixed(2)),
      lower95: Number(Math.max(0, predicted - marginOfError).toFixed(2)),
      upper95: Number((predicted + marginOfError).toFixed(2))
    });
  }

  return {
    forecastPoints,
    slope: Number(slope.toFixed(4)),
    intercept: Number(intercept.toFixed(2)),
    rSquared: Number(rSquared.toFixed(4)),
    stdError: Number(stdError.toFixed(2))
  };
};

export const buildForecastSummary = (financials: ComputedFinancials | null): ForecastSummary | null => {
  if (!financials || financials.periodSeries.length < 2) return null;
  const series = financials.periodSeries;
  const revForecast = computeOLSForecast(series, 'revenue', 3);
  const opexForecast = computeOLSForecast(series, 'opex', 3);

  const combinedChart: ForecastSummary['combinedChart'] = [
    ...series.map(p => ({
      label: p.label,
      type: 'Actual' as const,
      actualRevenue: p.revenue,
      predictedRevenue: null,
      actualOpex: p.opex,
      predictedOpex: null
    })),
    ...revForecast.forecastPoints.map((fp, idx) => ({
      label: fp.label,
      type: 'Forecast' as const,
      actualRevenue: null,
      predictedRevenue: fp.predicted,
      revLower: fp.lower95,
      revUpper: fp.upper95,
      actualOpex: null,
      predictedOpex: opexForecast.forecastPoints[idx]?.predicted ?? null
    }))
  ];

  if (series.length > 0 && combinedChart.length > series.length) {
    combinedChart[series.length - 1].predictedRevenue = series[series.length - 1].revenue;
    combinedChart[series.length - 1].predictedOpex = series[series.length - 1].opex;
  }

  const estDirectCostRatio = financials.totalRevenue > 0 ? financials.totalCOGS / financials.totalRevenue : 0.2;

  return {
    revForecast,
    opexForecast,
    combinedChart,
    schedule: revForecast.forecastPoints.map((fp, idx) => {
      const opFp = opexForecast.forecastPoints[idx];
      const projDirectCost = fp.predicted * estDirectCostRatio;
      const projEbitda = fp.predicted - projDirectCost - (opFp?.predicted || 0);
      return {
        period: fp.label,
        predictedRev: fp.predicted,
        lower95: fp.lower95,
        upper95: fp.upper95,
        predictedOpex: opFp?.predicted || 0,
        projectedOperatingProfit: Number(projEbitda.toFixed(2)),
        projectedMarginPct: fp.predicted > 0 ? Number(((projEbitda / fp.predicted) * 100).toFixed(2)) : 0
      };
    })
  };
};

export const generateExecutiveInsights = (
  financials: ComputedFinancials | null,
  filters: GlobalFilters,
  filterOptions: FilterOptions
): ExecutiveInsights | null => {
  if (!financials || financials.periodSeries.length === 0) return null;
  const ps = financials.periodSeries;
  const bestRevPeriod = [...ps].sort((a, b) => b.revenue - a.revenue)[0];
  const bestMarginPeriod = [...ps].sort((a, b) => b.weightedEbitdaMargin - a.weightedEbitdaMargin)[0];
  const lowestMarginPeriod = [...ps].sort((a, b) => a.weightedEbitdaMargin - b.weightedEbitdaMargin)[0];

  const positives = [
    {
      title: 'Peak Periodic Revenue Generation',
      metric: `${bestRevPeriod.label}: ${fmtCurrency(bestRevPeriod.revenue, financials.unit)}`,
      detail: `Achieved highest top-line output across the selected scope, reflecting ${fmtNumber(
        financials.overallSpanGrowthPct,
        1
      )}% cumulative expansion from ${ps[0].label} to ${ps[ps.length - 1].label}.`
    },
    {
      title: 'Operating & EBITDA Margin Resilience',
      metric: `Weighted Margin: ${fmtNumber(financials.weightedOperatingMarginPct, 2)}% (Peak: ${fmtNumber(
        bestMarginPeriod.weightedEbitdaMargin,
        2
      )}% in ${bestMarginPeriod.label})`,
      detail: `Total Operating Profit / EBITDA reached ${fmtCurrency(
        financials.operatingProfit,
        financials.unit
      )} on ${fmtCurrency(financials.totalRevenue, financials.unit)} total revenue.`
    },
    financials.isTelecom
      ? {
          title: 'Subscriber Base & ARPU Monetization',
          metric: `Weighted ARPU: ₹${fmtNumber(financials.weightedArpu, 2)}/mo · Net Adds: ${fmtCompactInt(
            financials.totalNetAdds
          )}`,
          detail: `Closing subscriber snapshot stands at ${fmtCompactInt(
            financials.latestClosingSubscribers
          )} (${financials.latestPeriodLabel}), driven by high-ARPU 5G and Home Broadband adoption.`
        }
      : {
          title: 'Gross Margin & Cost Absorption',
          metric: `Gross Profit: ${fmtCurrency(financials.grossProfit, financials.unit)} (${fmtNumber(
            financials.grossMarginPct,
            2
          )}% Margin)`,
          detail: `Direct production/service costs were contained at ${fmtNumber(
            100 - financials.grossMarginPct,
            2
          )}% of revenue.`
        }
  ];

  const hasHalfYear = filters.fiscalYear === 'ALL' && filterOptions.fiscalYears.some(y => y.includes('H1'));

  const risks = [
    {
      title: 'Margin Compression in Trough Period',
      metric: `${lowestMarginPeriod.label}: ${fmtNumber(lowestMarginPeriod.weightedEbitdaMargin, 2)}% Margin`,
      detail: `Represents a ${fmtNumber(
        bestMarginPeriod.weightedEbitdaMargin - lowestMarginPeriod.weightedEbitdaMargin,
        2
      )} percentage-point spread below peak efficiency due to elevated OpEx/Marketing intensity.`
    },
    financials.isTelecom
      ? {
          title: 'Subscriber Churn & Acquisition Cost Drag',
          metric: `Total Churned: ${fmtCompactInt(financials.totalChurned)} (${fmtNumber(
            financials.ratios.churnRatePct || 0,
            2
          )}% period churn rate)`,
          detail: `Marketing spend totaled ${fmtCurrency(financials.totalMktSpend, financials.unit)} (${fmtNumber(
            (financials.totalMktSpend / Math.max(1, financials.totalRevenue)) * 100,
            2
          )}% of revenue) to offset competitive churn.`
        }
      : {
          title: 'Operating Expense Scaling Pressure',
          metric: `Total OpEx: ${fmtCurrency(financials.totalOpex, financials.unit)} (${fmtNumber(
            (financials.totalOpex / Math.max(1, financials.totalRevenue)) * 100,
            2
          )}% of Revenue)`,
          detail: `Overhead and SG&A expenses require disciplined operating leverage to protect bottom-line Net Profit (${fmtCurrency(
            financials.effectiveNetProfit,
            financials.unit
          )}).`
        },
    {
      title: hasHalfYear ? 'Half-Year Period Comparability Distortion (FY27 H1)' : 'Balance Sheet Liquidity Visibility',
      metric: hasHalfYear
        ? 'FY27 H1 covers 6 months (Q1–Q2) vs. 12 months for FY24–FY26'
        : financials.bsSource.available
        ? `Current Ratio: ${fmtNumber(financials.ratios.currentRatio, 2)}x`
        : 'Balance Sheet columns absent in CSV',
      detail: hasHalfYear
        ? 'Management must annualize H1 run-rates before benchmarking full-year revenue or EBITDA totals.'
        : 'Working capital and debt-service coverage ratios must be monitored alongside operating cash flows.'
    }
  ];

  const recommendations = [
    {
      action: financials.isTelecom
        ? 'Accelerate 4G-to-5G & FTTH/FWA Plan Migration'
        : 'Optimize Product Mix Toward Higher-Margin Segments',
      rationale: financials.isTelecom
        ? `Linked to ARPU differential (Weighted ARPU ₹${fmtNumber(
            financials.weightedArpu,
            2
          )}) and superior contribution margin in premium tiers.`
        : `Focus commercial capacity on top-margin lines where Gross Margin (${fmtNumber(
            financials.grossMarginPct,
            2
          )}%) expands operating leverage.`
    },
    {
      action: financials.isTelecom
        ? 'Reallocate Marketing Spend to High-Churn / High-CAC Circles'
        : 'Tighten SG&A Cost Absorption Across Peak Revenue Quarters',
      rationale: financials.isTelecom
        ? `Target regions/segments where Marketing Spend (${fmtCurrency(
            financials.totalMktSpend,
            financials.unit
          )}) exhibits diminishing net subscriber yield.`
        : `Benchmark OpEx intensity (${fmtNumber(
            (financials.totalOpex / Math.max(1, financials.totalRevenue)) * 100,
            2
          )}% of revenue) against trough-period conversion.`
    },
    {
      action: 'Enforce Zero-Based Fixed Cost & Overhead Governance',
      rationale: `Stabilize fixed cost ratio (${fmtNumber(
        ((financials.isTelecom ? financials.totalFixedCost : financials.totalOpex) /
          Math.max(1, financials.totalRevenue)) *
          100,
        2
      )}% of revenue) to expand Operating Margin by 100–150 bps over the next 3 quarters.`
    }
  ];

  return { positives, risks, recommendations };
};
