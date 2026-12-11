import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  LineChart, Line, BarChart, Bar, PieChart, Pie, Cell, ComposedChart, Area,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, ReferenceLine
} from 'recharts';
import {
  Upload, FileSpreadsheet, BarChart3, Calculator, PieChart as PieChartIcon,
  Bot, TrendingUp, FileText, Download, AlertTriangle, CheckCircle2,
  Filter, RefreshCw, Search, Info, ArrowUpRight, ArrowDownRight,
  ChevronLeft, ChevronRight, Database, ShieldAlert, Sparkles, BookOpen,
  Layers, Building2, Smartphone, SlidersHorizontal, HelpCircle, X
} from 'lucide-react';

// ============================================================================
// UTILITY: DYNAMIC SCRIPT LOADER FOR PAPAPARSE, XLSX (SHEETJS), AND JSPDF
// ============================================================================
const useExternalScripts = () => {
  const [libsReady, setLibsReady] = useState({ papa: false, xlsx: false, jspdf: false });

  useEffect(() => {
    const loadScript = (src, key, checkGlobal) => {
      if (checkGlobal()) {
        setLibsReady(prev => ({ ...prev, [key]: true }));
        return;
      }
      const existing = document.querySelector(`script[src="${src}"]`);
      if (existing) {
        existing.addEventListener('load', () => setLibsReady(prev => ({ ...prev, [key]: true })));
        return;
      }
      const script = document.createElement('script');
      script.src = src;
      script.async = true;
      script.onload = () => setLibsReady(prev => ({ ...prev, [key]: true }));
      document.body.appendChild(script);
    };

    loadScript('https://cdnjs.cloudflare.com/ajax/libs/PapaParse/5.4.1/papaparse.min.js', 'papa', () => !!window.Papa);
    loadScript('https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js', 'xlsx', () => !!window.XLSX);
    loadScript('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js', 'jspdf', () => !!window.jspdf);
  }, []);

  return libsReady;
};

// ============================================================================
// BUILT-IN SAMPLE DATASETS (1: RELIANCE JIO TELECOM, 2: CORPORATE P&L + BS)
// ============================================================================
const generateJioSampleDataset = () => {
  const periods = [
    { fy: 'FY24', fq: 'Q1', pNo: 1, start: '01-04-2023', end: '30-06-2023', days: 91, mult: 0.86 },
    { fy: 'FY24', fq: 'Q2', pNo: 2, start: '01-07-2023', end: '30-09-2023', days: 92, mult: 0.89 },
    { fy: 'FY24', fq: 'Q3', pNo: 3, start: '01-10-2023', end: '31-12-2023', days: 92, mult: 0.92 },
    { fy: 'FY24', fq: 'Q4', pNo: 4, start: '01-01-2024', end: '31-03-2024', days: 91, mult: 0.95 },
    { fy: 'FY25', fq: 'Q1', pNo: 5, start: '01-04-2024', end: '30-06-2024', days: 91, mult: 0.98 },
    { fy: 'FY25', fq: 'Q2', pNo: 6, start: '01-07-2024', end: '30-09-2024', days: 92, mult: 1.04 },
    { fy: 'FY25', fq: 'Q3', pNo: 7, start: '01-10-2024', end: '31-12-2024', days: 92, mult: 1.08 },
    { fy: 'FY25', fq: 'Q4', pNo: 8, start: '01-01-2025', end: '31-03-2025', days: 90, mult: 1.12 },
    { fy: 'FY26', fq: 'Q1', pNo: 9, start: '01-04-2025', end: '30-06-2025', days: 91, mult: 1.15 },
    { fy: 'FY26', fq: 'Q2', pNo: 10, start: '01-07-2025', end: '30-09-2025', days: 92, mult: 1.18 },
    { fy: 'FY26', fq: 'Q3', pNo: 11, start: '01-10-2025', end: '31-12-2025', days: 92, mult: 1.21 },
    { fy: 'FY26', fq: 'Q4', pNo: 12, start: '01-01-2026', end: '31-03-2026', days: 90, mult: 1.24 },
    { fy: 'FY27 H1', fq: 'Q1', pNo: 13, start: '01-04-2026', end: '30-06-2026', days: 91, mult: 1.27 },
    { fy: 'FY27 H1', fq: 'Q2', pNo: 14, start: '01-07-2026', end: '30-09-2026', days: 92, mult: 1.30 }
  ];

  const circles = [
    { name: 'Maharashtra', weight: 1.35, arpuAdj: 1.06, churnAdj: 0.92 },
    { name: 'Delhi', weight: 1.25, arpuAdj: 1.15, churnAdj: 0.95 },
    { name: 'Karnataka', weight: 1.15, arpuAdj: 1.10, churnAdj: 0.90 },
    { name: 'Gujarat', weight: 1.10, arpuAdj: 1.03, churnAdj: 0.94 },
    { name: 'Tamil Nadu', weight: 1.08, arpuAdj: 1.04, churnAdj: 0.96 },
    { name: 'Andhra Pradesh', weight: 1.02, arpuAdj: 0.98, churnAdj: 1.02 },
    { name: 'Bihar', weight: 1.18, arpuAdj: 0.84, churnAdj: 1.18 },
    { name: 'Assam', weight: 0.65, arpuAdj: 0.88, churnAdj: 1.15 }
  ];

  const plans = [
    { plan: 'Mobile 4G Entry', segment: 'Mobile', network: '4G', baseSubs: 6800000, baseArpu: 142, varRatio: 0.24, mktRatio: 0.08, fixRatio: 0.22 },
    { plan: 'Mobile 4G Standard', segment: 'Mobile', network: '4G', baseSubs: 9200000, baseArpu: 198, varRatio: 0.20, mktRatio: 0.06, fixRatio: 0.20 },
    { plan: 'Mobile 5G', segment: 'Mobile', network: '5G', baseSubs: 5400000, baseArpu: 268, varRatio: 0.18, mktRatio: 0.09, fixRatio: 0.19 },
    { plan: 'JioFiber', segment: 'Home Broadband', network: 'FTTH', baseSubs: 950000, baseArpu: 540, varRatio: 0.16, mktRatio: 0.07, fixRatio: 0.21 },
    { plan: 'JioAirFiber', segment: 'Home Broadband', network: 'FWA 5G', baseSubs: 420000, baseArpu: 615, varRatio: 0.21, mktRatio: 0.12, fixRatio: 0.24 }
  ];

  const rows = [];
  let rowId = 1;
  const subTracker = {};

  periods.forEach((p, pIdx) => {
    circles.forEach((c, cIdx) => {
      plans.forEach((pl, plIdx) => {
        const key = `${c.name}_${pl.plan}`;
        // Deterministic pseudo-variation for realistic analytical patterns
        const wave = Math.sin(pIdx * 0.7 + cIdx * 1.1 + plIdx * 0.5);
        const opening = subTracker[key] || Math.round(pl.baseSubs * c.weight * (pl.network === '5G' || pl.network === 'FWA 5G' ? 0.65 : 1.0));

        // 5G & AirFiber grow faster, 4G Entry sees net migration out
        const growthBoost = (pl.network === '5G' || pl.network === 'FWA 5G') ? (1 + pIdx * 0.045) : (pl.plan === 'Mobile 4G Entry' ? 0.85 : 1.0);
        const grossAdds = Math.round(opening * (0.052 + 0.008 * wave) * growthBoost);
        const churnRate = (pl.plan === 'Mobile 4G Entry' ? 0.036 : 0.021) * c.churnAdj * (1 + 0.05 * wave);
        const churned = Math.round(opening * churnRate);
        const migrationNet = pl.plan === 'Mobile 4G Entry'
          ? -Math.round(opening * 0.014)
          : (pl.plan === 'Mobile 5G' ? Math.round(opening * 0.018) : Math.round(opening * 0.002));

        const netAdds = grossAdds - churned + migrationNet;
        const closing = Math.max(50000, opening + netAdds);
        subTracker[key] = closing;
        const avgSubs = Math.round((opening + closing) / 2);

        // Tariff hike bump starting FY25 Q2 (pIdx >= 5)
        const tariffChangePct = pIdx === 5 ? 12.5 : (pIdx === 10 ? 4.2 : Number((0.4 * wave).toFixed(2)));
        const arpu = Number((pl.baseArpu * c.arpuAdj * p.mult * (1 + 0.02 * wave)).toFixed(2));
        const subMonths = Number(((avgSubs * (p.days / 30.4167)) / 10000000).toFixed(4)); // In Crore subscriber-months
        const arpuXSubMonths = Number((arpu * subMonths).toFixed(2));
        const revenueCr = arpuXSubMonths;

        // Cost dynamics: slightly higher marketing in festive Q3 and Bihar/Assam; rising fixed cost in 5G rollout
        const festiveBoost = p.fq === 'Q3' ? 1.18 : 1.0;
        const varCostCr = Number((revenueCr * pl.varRatio * (1 + 0.04 * wave)).toFixed(2));
        const mktSpendCr = Number((revenueCr * pl.mktRatio * festiveBoost * (c.churnAdj > 1.1 ? 1.25 : 1.0)).toFixed(2));
        const fixCostCr = Number((revenueCr * pl.fixRatio * (pIdx >= 11 ? 1.08 : 1.0)).toFixed(2));
        const ebitdaCr = Number((revenueCr - varCostCr - mktSpendCr - fixCostCr).toFixed(2));
        const ebitdaMargin = revenueCr > 0 ? Number((ebitdaCr / revenueCr).toFixed(4)) : 0;

        rows.push({
          Row_ID: rowId++,
          Fiscal_Year: p.fy,
          Fiscal_Quarter: p.fq,
          Period_No: p.pNo,
          Period_Start: p.start,
          Period_End: p.end,
          Period_Days: p.days,
          Circle: c.name,
          Plan: pl.plan,
          Segment: pl.segment,
          Network: pl.network,
          Opening_Subscribers: opening,
          Gross_Adds: grossAdds,
          Churned: churned,
          Migration_Net: migrationNet,
          Net_Adds: netAdds,
          Closing_Subscribers: closing,
          Avg_Subscribers: avgSubs,
          Tariff_Change_Pct: tariffChangePct,
          Price_Premium_vs_Competitors_Pct: Number((pl.network === '5G' ? 3.5 : -1.2 + 0.5 * wave).toFixed(2)),
          Campaign_Intensity_Index: Number((62 + 18 * festiveBoost + 8 * wave).toFixed(1)),
          ARPU_Rs_per_month: arpu,
          Sub_Months: subMonths,
          ARPU_x_Sub_Months: arpuXSubMonths,
          Revenue_Cr: revenueCr,
          Variable_Cost_Cr: varCostCr,
          Marketing_Spend_Cr: mktSpendCr,
          Fixed_Cost_Cr: fixCostCr,
          EBITDA_Cr: ebitdaCr,
          EBITDA_Margin: ebitdaMargin
        });
      });
    });
  });

  return rows;
};

const generateCorporateSampleDataset = () => {
  const quarters = [
    { fy: 'FY23', fq: 'Q1', pNo: 1, start: '01-04-2022', end: '30-06-2022', rev: 4200, cogs: 2310, opex: 980, da: 210, int: 95, tax: 151, ca: 3100, inv: 780, cl: 1850, debt: 2400, eq: 4100, ta: 8350 },
    { fy: 'FY23', fq: 'Q2', pNo: 2, start: '01-07-2022', end: '30-09-2022', rev: 4450, cogs: 2420, opex: 1020, da: 215, int: 92, tax: 176, ca: 3240, inv: 810, cl: 1900, debt: 2350, eq: 4280, ta: 8530 },
    { fy: 'FY23', fq: 'Q3', pNo: 3, start: '01-10-2022', end: '31-12-2022', rev: 4820, cogs: 2610, opex: 1140, da: 220, int: 90, tax: 190, ca: 3480, inv: 860, cl: 2010, debt: 2300, eq: 4490, ta: 8800 },
    { fy: 'FY23', fq: 'Q4', pNo: 4, start: '01-01-2023', end: '31-03-2023', rev: 4690, cogs: 2560, opex: 1090, da: 225, int: 88, tax: 182, ca: 3410, inv: 830, cl: 1960, debt: 2250, eq: 4680, ta: 8890 },
    { fy: 'FY24', fq: 'Q1', pNo: 5, start: '01-04-2023', end: '30-06-2023', rev: 4950, cogs: 2680, opex: 1120, da: 230, int: 85, tax: 209, ca: 3620, inv: 850, cl: 2020, debt: 2200, eq: 4910, ta: 9130 },
    { fy: 'FY24', fq: 'Q2', pNo: 6, start: '01-07-2023', end: '30-09-2023', rev: 5180, cogs: 2790, opex: 1160, da: 235, int: 82, tax: 228, ca: 3790, inv: 880, cl: 2080, debt: 2120, eq: 5160, ta: 9360 },
    { fy: 'FY24', fq: 'Q3', pNo: 7, start: '01-10-2023', end: '31-12-2023', rev: 5540, cogs: 2990, opex: 1280, da: 240, int: 80, tax: 237, ca: 4050, inv: 940, cl: 2210, debt: 2050, eq: 5440, ta: 9700 },
    { fy: 'FY24', fq: 'Q4', pNo: 8, start: '01-01-2024', end: '31-03-2024', rev: 5390, cogs: 2940, opex: 1240, da: 245, int: 78, tax: 222, ca: 3980, inv: 910, cl: 2150, debt: 1980, eq: 5690, ta: 9820 },
    { fy: 'FY25', fq: 'Q1', pNo: 9, start: '01-04-2024', end: '30-06-2024', rev: 5680, cogs: 3120, opex: 1310, da: 255, int: 76, tax: 230, ca: 4180, inv: 960, cl: 2240, debt: 1920, eq: 5960, ta: 10120 },
    { fy: 'FY25', fq: 'Q2', pNo: 10, start: '01-07-2024', end: '30-09-2024', rev: 5910, cogs: 3280, opex: 1390, da: 260, int: 75, tax: 226, ca: 4320, inv: 1020, cl: 2340, debt: 1880, eq: 6220, ta: 10440 },
    { fy: 'FY25', fq: 'Q3', pNo: 11, start: '01-10-2024', end: '31-12-2024', rev: 6250, cogs: 3510, opex: 1490, da: 270, int: 74, tax: 226, ca: 4510, inv: 1110, cl: 2490, debt: 1850, eq: 6490, ta: 10830 },
    { fy: 'FY25', fq: 'Q4', pNo: 12, start: '01-01-2025', end: '31-03-2025', rev: 6120, cogs: 3460, opex: 1460, da: 275, int: 72, tax: 213, ca: 4460, inv: 1080, cl: 2440, debt: 1800, eq: 6740, ta: 10980 }
  ];

  return quarters.map((q, idx) => {
    const grossProfit = q.rev - q.cogs;
    const operatingProfit = grossProfit - q.opex;
    const netProfit = operatingProfit - q.da - q.int - q.tax;
    return {
      Row_ID: idx + 1,
      Fiscal_Year: q.fy,
      Fiscal_Quarter: q.fq,
      Period_No: q.pNo,
      Period_Start: q.start,
      Period_End: q.end,
      Segment: idx % 2 === 0 ? 'Enterprise Solutions' : 'Consumer Products',
      Revenue: q.rev,
      COGS: q.cogs,
      Gross_Profit: grossProfit,
      Operating_Expenses: q.opex,
      Operating_Profit: operatingProfit,
      Depreciation_Amortization: q.da,
      Interest_Expense: q.int,
      Tax_Expense: q.tax,
      Net_Profit: netProfit,
      Current_Assets: q.ca,
      Inventory: q.inv,
      Current_Liabilities: q.cl,
      Total_Debt: q.debt,
      Total_Equity: q.eq,
      Total_Assets: q.ta
    };
  });
};

// ============================================================================
// UTILITY: DATE PARSING (DD-MM-YYYY & ISO) AND FORMATTING
// ============================================================================
const parseFlexibleDate = (val) => {
  if (!val) return null;
  if (val instanceof Date && !isNaN(val)) return val;
  const str = String(val).trim();
  // Match DD-MM-YYYY or DD/MM/YYYY
  const dmy = str.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/);
  if (dmy) {
    const day = parseInt(dmy[1], 10);
    const month = parseInt(dmy[2], 10) - 1;
    const year = parseInt(dmy[3], 10);
    const d = new Date(year, month, day);
    if (d.getFullYear() === year && d.getMonth() === month && d.getDate() === day) return d;
  }
  // Match YYYY-MM-DD
  const ymd = str.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
  if (ymd) {
    const d = new Date(parseInt(ymd[1], 10), parseInt(ymd[2], 10) - 1, parseInt(ymd[3], 10));
    if (!isNaN(d)) return d;
  }
  const fallback = new Date(str);
  return isNaN(fallback) ? null : fallback;
};

const formatDateISO = (dateObj) => {
  if (!dateObj || isNaN(dateObj)) return '';
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  const d = String(dateObj.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const toNum = (val) => {
  if (val === null || val === undefined || val === '') return 0;
  if (typeof val === 'number') return isFinite(val) ? val : 0;
  const cleaned = String(val).replace(/[₹$,%\s,]/g, '');
  const parsed = parseFloat(cleaned);
  return isFinite(parsed) ? parsed : 0;
};

const fmtCurrency = (val, unit = 'Cr') => {
  if (val === null || val === undefined || !isFinite(val)) return 'N/A';
  const abs = Math.abs(val);
  const sign = val < 0 ? '-' : '';
  if (abs >= 100000) return `${sign}₹${(abs / 100000).toFixed(2)}L ${unit}`;
  return `${sign}₹${abs.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${unit}`;
};

const fmtNumber = (val, decimals = 2) => {
  if (val === null || val === undefined || !isFinite(val)) return 'N/A';
  return val.toLocaleString('en-IN', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
};

const fmtCompactInt = (val) => {
  if (val === null || val === undefined || !isFinite(val)) return 'N/A';
  const abs = Math.abs(val);
  const sign = val < 0 ? '-' : '';
  if (abs >= 10000000) return `${sign}${(abs / 10000000).toFixed(2)} Cr`;
  if (abs >= 100000) return `${sign}${(abs / 100000).toFixed(2)} L`;
  return `${sign}${Math.round(abs).toLocaleString('en-IN')}`;
};

// ============================================================================
// SCHEMA DETECTION & DATA VALIDATION ENGINE
// ============================================================================
const analyzeDatasetSchemaAndQuality = (rows) => {
  if (!rows || rows.length === 0) {
    return {
      schemaType: 'empty',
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

  const isTelecom = keySet.has('revenue_cr') || keySet.has('arpu_rs_per_month') || keySet.has('ebitda_cr') || keySet.has('circle');
  const hasBalanceSheet = keySet.has('current_assets') && keySet.has('current_liabilities');

  const rowIds = new Set();
  let duplicateRowIds = 0;
  let zeroRevenueRows = 0;
  let invalidDateRows = 0;

  const colStats = keys.map(col => ({
    name: col,
    missing: 0,
    numericCount: 0,
    sampleValue: rows[0][col],
    inferredType: 'string'
  }));

  rows.forEach((row) => {
    if (row.Row_ID !== undefined && row.Row_ID !== null && row.Row_ID !== '') {
      if (rowIds.has(row.Row_ID)) duplicateRowIds++;
      else rowIds.add(row.Row_ID);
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
      } else if (typeof v === 'number' || (!isNaN(parseFloat(String(v).replace(/,/g, ''))) && isFinite(String(v).replace(/,/g, '')))) {
        stat.numericCount++;
      }
    });
  });

  colStats.forEach(stat => {
    const nonMissing = rows.length - stat.missing;
    if (stat.name.toLowerCase().includes('date') || stat.name.toLowerCase().includes('period_start') || stat.name.toLowerCase().includes('period_end')) {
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

// ============================================================================
// OLS LINEAR REGRESSION + SEASONAL FORECASTING ENGINE
// ============================================================================
const computeOLSForecast = (series, valueKey, steps = 3) => {
  // series: [{ label, [valueKey], ... }]
  const n = series.length;
  if (n < 2) return { forecastPoints: [], slope: 0, intercept: 0, rSquared: 0, stdError: 0 };

  let sumX = 0, sumY = 0, sumXY = 0, sumX2 = 0;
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

  // Compute R^2 and Residual Standard Error
  const meanY = sumY / n;
  let ssTot = 0, ssRes = 0;
  const residuals = [];

  series.forEach((pt, idx) => {
    const x = idx + 1;
    const y = toNum(pt[valueKey]);
    const yHat = intercept + slope * x;
    ssTot += Math.pow(y - meanY, 2);
    ssRes += Math.pow(y - yHat, 2);
    residuals.push(y - yHat);
  });

  const rSquared = ssTot > 0 ? Math.max(0, Math.min(1, 1 - ssRes / ssTot)) : 0;
  const stdError = n > 2 ? Math.sqrt(ssRes / (n - 2)) : Math.abs(meanY * 0.05);

  // Quarter-of-year seasonal index (period % 4) for subtle quarterly seasonality
  const seasonalFactors = [1, 1, 1, 1];
  if (n >= 4) {
    const bucketRatios = [[], [], [], []];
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
    // 95% Prediction Interval (~1.96 * SE * sqrt(1 + 1/n + ...))
    const marginOfError = 1.96 * stdError * Math.sqrt(1 + 1 / n + Math.pow(futureX - (n + 1) / 2, 2) / Math.max(1, sumX2 - n * Math.pow((n + 1) / 2, 2)));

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

// ============================================================================
// MAIN APPLICATION COMPONENT
// ============================================================================
export default function App() {
  const libsReady = useExternalScripts();

  // Dataset & Source State
  const [rawData, setRawData] = useState(() => generateJioSampleDataset());
  const [datasetName, setDatasetName] = useState('Reliance_Jio_Corrected_Data_FY24_FY27 (Built-in Sample)');
  const [activeTab, setActiveTab] = useState('dashboard');
  const [isDragging, setIsDragging] = useState(false);
  const [uploadError, setUploadError] = useState('');

  // Optional Balance Sheet Supplement for Telecom/P&L-only CSVs (never fabricated unless user enters)
  const [bsSupplement, setBsSupplement] = useState({
    enabled: false,
    currentAssets: '',
    inventory: '',
    currentLiabilities: '',
    totalDebt: '',
    totalEquity: '',
    totalAssets: '',
    taxRatePct: '25.17'
  });

  // Global Filter State
  const [filters, setFilters] = useState({
    fiscalYear: 'ALL',
    fiscalQuarter: 'ALL',
    circle: 'ALL',
    plan: 'ALL',
    segment: 'ALL',
    network: 'ALL',
    startDate: '',
    endDate: ''
  });

  // Chart Metric Switchers
  const [breakdownDim, setBreakdownDim] = useState('Circle');
  const [breakdownMetric, setBreakdownMetric] = useState('revenue');

  // Table Pagination & Search
  const [tableSearch, setTableSearch] = useState('');
  const [tablePage, setTablePage] = useState(1);
  const rowsPerPage = 15;

  // AI Analyst State
  const [aiMessages, setAiMessages] = useState([]);
  const [aiInput, setAiInput] = useState('');
  const [aiLoading, setAiLoading] = useState(false);

  const fileInputRef = useRef(null);

  // Schema & Validation Audit
  const audit = useMemo(() => analyzeDatasetSchemaAndQuality(rawData), [rawData]);

  // Extract Distinct Filter Options Dynamically from Uploaded Data
  const filterOptions = useMemo(() => {
    const getUnique = (field) => {
      const vals = new Set();
      rawData.forEach(r => {
        if (r[field] !== undefined && r[field] !== null && String(r[field]).trim() !== '') {
          vals.add(String(r[field]).trim());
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
  }, [rawData]);

  // Apply Global Filters to Dataset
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

  // Reset filters when dataset changes
  const resetFilters = () => {
    setFilters({
      fiscalYear: 'ALL',
      fiscalQuarter: 'ALL',
      circle: 'ALL',
      plan: 'ALL',
      segment: 'ALL',
      network: 'ALL',
      startDate: '',
      endDate: ''
    });
    setTablePage(1);
  };

  // ==========================================================================
  // CORE FINANCIAL AGGREGATION & PERIOD SERIES ENGINE (MODULES 2, 3, 4)
  // ==========================================================================
  const financials = useMemo(() => {
    if (!filteredData || filteredData.length === 0) {
      return null;
    }

    const isTelecom = audit.schemaType === 'telecom';
    const unit = audit.unitLabel;

    let totalRevenue = 0;
    let totalCOGS = 0; // Variable_Cost_Cr for Telecom or COGS for Corporate
    let totalMktSpend = 0;
    let totalFixedCost = 0;
    let totalOpex = 0;
    let totalEBITDA = 0;
    let totalNetProfit = 0;
    let hasExplicitNetProfit = false;

    // Telecom Operational Aggregators
    let totalSubMonths = 0;
    let totalArpuXSubMonths = 0;
    let simpleArpuSum = 0;
    let arpuRowCount = 0;
    let totalGrossAdds = 0;
    let totalChurned = 0;
    let totalMigrationNet = 0;
    let totalNetAdds = 0;
    let totalOpeningSubs = 0;

    // Period grouping map
    const periodMap = new Map();
    const yearMap = new Map();

    filteredData.forEach(row => {
      const rev = isTelecom ? toNum(row.Revenue_Cr) : toNum(row.Revenue);
      const cogs = isTelecom ? toNum(row.Variable_Cost_Cr) : toNum(row.COGS);
      const mkt = isTelecom ? toNum(row.Marketing_Spend_Cr) : 0;
      const fix = isTelecom ? toNum(row.Fixed_Cost_Cr) : 0;
      const opex = isTelecom ? (mkt + fix) : toNum(row.Operating_Expenses);
      const ebitda = isTelecom
        ? (row.EBITDA_Cr !== undefined ? toNum(row.EBITDA_Cr) : (rev - cogs - opex))
        : (row.Operating_Profit !== undefined ? toNum(row.Operating_Profit) : (rev - cogs - opex));

      let rowNetProfit = 0;
      if (row.Net_Profit !== undefined && row.Net_Profit !== '') {
        rowNetProfit = toNum(row.Net_Profit);
        hasExplicitNetProfit = true;
      } else {
        // For telecom EBITDA-level dataset, derive estimated PAT only if user enabled tax/D&A or show EBITDA as Operating Profit
        rowNetProfit = ebitda;
      }

      totalRevenue += rev;
      totalCOGS += cogs;
      totalMktSpend += mkt;
      totalFixedCost += fix;
      totalOpex += opex;
      totalEBITDA += ebitda;
      totalNetProfit += rowNetProfit;

      // Telecom metrics
      const subM = toNum(row.Sub_Months);
      const arpuXSub = toNum(row.ARPU_x_Sub_Months);
      const arpu = toNum(row.ARPU_Rs_per_month);
      if (arpu > 0) {
        simpleArpuSum += arpu;
        arpuRowCount++;
      }
      totalSubMonths += subM;
      totalArpuXSubMonths += arpuXSub > 0 ? arpuXSub : (arpu * subM);
      totalGrossAdds += toNum(row.Gross_Adds);
      totalChurned += toNum(row.Churned);
      totalMigrationNet += toNum(row.Migration_Net);
      totalNetAdds += toNum(row.Net_Adds);
      totalOpeningSubs += toNum(row.Opening_Subscribers);

      // Group by Period_No or Fiscal_Year + Fiscal_Quarter
      const fy = row.Fiscal_Year || 'Period';
      const fq = row.Fiscal_Quarter || '';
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
          periodStart: row.Period_Start || '',
          periodEnd: row.Period_End || '',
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
          ca: 0, inv: 0, cl: 0, debt: 0, eq: 0, ta: 0
        });
      }

      const pObj = periodMap.get(periodKey);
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
      pObj.arpuXSubMonths += arpuXSub > 0 ? arpuXSub : (arpu * subM);
      pObj.ca += toNum(row.Current_Assets);
      pObj.inv += toNum(row.Inventory);
      pObj.cl += toNum(row.Current_Liabilities);
      pObj.debt += toNum(row.Total_Debt);
      pObj.eq += toNum(row.Total_Equity);
      pObj.ta += toNum(row.Total_Assets);

      // Group by Fiscal Year
      if (!yearMap.has(fy)) {
        yearMap.set(fy, {
          fiscalYear: fy,
          isHalfYear: String(fy).toUpperCase().includes('H1') || String(fy).toUpperCase().includes('H2'),
          revenue: 0,
          cogs: 0,
          opex: 0,
          ebitda: 0,
          netProfit: 0,
          netAdds: 0,
          quartersCount: new Set()
        });
      }
      const yObj = yearMap.get(fy);
      yObj.revenue += rev;
      yObj.cogs += cogs;
      yObj.opex += opex;
      yObj.ebitda += ebitda;
      yObj.netProfit += rowNetProfit;
      yObj.netAdds += toNum(row.Net_Adds);
      if (fq) yObj.quartersCount.add(fq);
    });

    // Sort periods chronologically
    const periodSeries = Array.from(periodMap.values())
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

    const yearSeries = Array.from(yearMap.values()).map(y => ({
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
    const operatingProfit = totalEBITDA; // Gross Profit - OpEx = EBITDA in this schema
    const weightedOperatingMarginPct = totalRevenue > 0 ? (operatingProfit / totalRevenue) * 100 : 0;

    // Net Profit handling: if dataset has Net_Profit column use exact sum; otherwise if telecom, apply effective tax rate if user opted or show Operating Profit after tax note
    const effectiveNetProfit = hasExplicitNetProfit
      ? totalNetProfit
      : (bsSupplement.enabled ? operatingProfit * (1 - toNum(bsSupplement.taxRatePct) / 100) : operatingProfit);

    const netProfitMarginPct = totalRevenue > 0 ? (effectiveNetProfit / totalRevenue) * 100 : 0;

    // Period-over-Period Revenue Growth (Latest period vs First period, plus latest QoQ)
    const firstPeriodRev = periodSeries.length > 0 ? periodSeries[0].revenue : 0;
    const latestPeriodRev = periodSeries.length > 0 ? periodSeries[periodSeries.length - 1].revenue : 0;
    const prevLatestRev = periodSeries.length > 1 ? periodSeries[periodSeries.length - 2].revenue : 0;
    const latestQoQGrowthPct = prevLatestRev > 0 ? ((latestPeriodRev - prevLatestRev) / prevLatestRev) * 100 : 0;
    const overallSpanGrowthPct = firstPeriodRev > 0 ? ((latestPeriodRev - firstPeriodRev) / firstPeriodRev) * 100 : 0;

    // Weighted ARPU & Latest Subscriber Snapshot (never sum stock across periods!)
    const weightedArpu = totalSubMonths > 0
      ? totalArpuXSubMonths / totalSubMonths
      : (arpuRowCount > 0 ? simpleArpuSum / arpuRowCount : 0);
    const arpuMethod = totalSubMonths > 0
      ? 'Weighted by Subscriber-Months: SUM(ARPU × Sub_Months) / SUM(Sub_Months)'
      : 'Simple Arithmetic Mean across rows';

    const latestPeriodObj = periodSeries.length > 0 ? periodSeries[periodSeries.length - 1] : null;
    const latestClosingSubscribers = latestPeriodObj ? latestPeriodObj.closingSubs : 0;
    const latestPeriodLabel = latestPeriodObj ? latestPeriodObj.label : 'N/A';

    // Balance Sheet snapshot (take latest period snapshot for stock BS items, or user supplement)
    const bsSource = audit.hasBalanceSheet && latestPeriodObj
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
      : (bsSupplement.enabled && toNum(bsSupplement.currentLiabilities) > 0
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
          : { available: false, sourceLabel: 'Not present in uploaded P&L/Operating CSV' });

    // Financial Ratios (Module 3)
    const ratios = {
      currentRatio: bsSource.available && bsSource.cl > 0 ? bsSource.ca / bsSource.cl : null,
      quickRatio: bsSource.available && bsSource.cl > 0 ? (bsSource.ca - bsSource.inv) / bsSource.cl : null,
      debtToEquity: bsSource.available && bsSource.eq > 0 ? bsSource.debt / bsSource.eq : null,
      roa: bsSource.available && bsSource.ta > 0 ? (effectiveNetProfit / bsSource.ta) * 100 : null,
      roe: bsSource.available && bsSource.eq > 0 ? (effectiveNetProfit / bsSource.eq) * 100 : null,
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
  }, [filteredData, audit, bsSupplement]);

  // Dimension Breakdown Data for Interactive Chart (Circle / Plan / Segment / Network)
  const dimensionBreakdown = useMemo(() => {
    if (!filteredData || filteredData.length === 0) return [];
    const dimKey = filteredData[0][breakdownDim] !== undefined ? breakdownDim : (filteredData[0].Segment !== undefined ? 'Segment' : 'Fiscal_Year');
    const map = new Map();

    filteredData.forEach(r => {
      const key = String(r[dimKey] || 'Unspecified');
      if (!map.has(key)) {
        map.set(key, { name: key, revenue: 0, ebitda: 0, netAdds: 0, subMonths: 0, arpuXSub: 0, churned: 0, opening: 0 });
      }
      const item = map.get(key);
      const rev = audit.schemaType === 'telecom' ? toNum(r.Revenue_Cr) : toNum(r.Revenue);
      const ebitda = audit.schemaType === 'telecom' ? toNum(r.EBITDA_Cr) : toNum(r.Operating_Profit);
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
  }, [filteredData, breakdownDim, breakdownMetric, audit]);

  // Expense Distribution Pie Data
  const expensePieData = useMemo(() => {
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
  }, [financials]);

  // Statistical Forecast Calculation (Module 6)
  const forecastData = useMemo(() => {
    if (!financials || financials.periodSeries.length < 2) return null;
    const series = financials.periodSeries;
    const revForecast = computeOLSForecast(series, 'revenue', 3);
    const opexForecast = computeOLSForecast(series, 'opex', 3);

    const combinedChart = [
      ...series.map(p => ({
        label: p.label,
        type: 'Actual',
        actualRevenue: p.revenue,
        predictedRevenue: null,
        revRange: null,
        actualOpex: p.opex,
        predictedOpex: null
      })),
      // Bridge last actual point so dashed line connects smoothly
      ...revForecast.forecastPoints.map((fp, idx) => ({
        label: fp.label,
        type: 'Forecast',
        actualRevenue: null,
        predictedRevenue: fp.predicted,
        revLower: fp.lower95,
        revUpper: fp.upper95,
        actualOpex: null,
        predictedOpex: opexForecast.forecastPoints[idx]?.predicted ?? null
      }))
    ];

    // Connect last actual to first forecast visually
    if (series.length > 0 && combinedChart.length > series.length) {
      combinedChart[series.length - 1].predictedRevenue = series[series.length - 1].revenue;
      combinedChart[series.length - 1].predictedOpex = series[series.length - 1].opex;
    }

    return {
      revForecast,
      opexForecast,
      combinedChart,
      schedule: revForecast.forecastPoints.map((fp, idx) => {
        const opFp = opexForecast.forecastPoints[idx];
        const estDirectCostRatio = financials.totalRevenue > 0 ? financials.totalCOGS / financials.totalRevenue : 0.2;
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
  }, [financials]);

  // Automated Evidence-Based Executive Observations (Module 7)
  const executiveInsights = useMemo(() => {
    if (!financials || financials.periodSeries.length === 0) return null;
    const ps = financials.periodSeries;
    const bestRevPeriod = [...ps].sort((a, b) => b.revenue - a.revenue)[0];
    const bestMarginPeriod = [...ps].sort((a, b) => b.weightedEbitdaMargin - a.weightedEbitdaMargin)[0];
    const lowestMarginPeriod = [...ps].sort((a, b) => a.weightedEbitdaMargin - b.weightedEbitdaMargin)[0];

    const positives = [
      {
        title: 'Peak Periodic Revenue Generation',
        metric: `${bestRevPeriod.label}: ${fmtCurrency(bestRevPeriod.revenue, financials.unit)}`,
        detail: `Achieved highest top-line output across the selected scope, reflecting ${fmtNumber(financials.overallSpanGrowthPct, 1)}% cumulative expansion from ${ps[0].label} to ${ps[ps.length - 1].label}.`
      },
      {
        title: 'Operating & EBITDA Margin Resilience',
        metric: `Weighted Margin: ${fmtNumber(financials.weightedOperatingMarginPct, 2)}% (Peak: ${fmtNumber(bestMarginPeriod.weightedEbitdaMargin, 2)}% in ${bestMarginPeriod.label})`,
        detail: `Total Operating Profit / EBITDA reached ${fmtCurrency(financials.operatingProfit, financials.unit)} on ${fmtCurrency(financials.totalRevenue, financials.unit)} total revenue.`
      },
      financials.isTelecom
        ? {
            title: 'Subscriber Base & ARPU Monetization',
            metric: `Weighted ARPU: ₹${fmtNumber(financials.weightedArpu, 2)}/mo | Net Adds: ${fmtCompactInt(financials.totalNetAdds)}`,
            detail: `Closing subscriber snapshot stands at ${fmtCompactInt(financials.latestClosingSubscribers)} (${financials.latestPeriodLabel}), driven by high-ARPU 5G and Home Broadband adoption.`
          }
        : {
            title: 'Gross Margin & Cost Absorption',
            metric: `Gross Profit: ${fmtCurrency(financials.grossProfit, financials.unit)} (${fmtNumber(financials.grossMarginPct, 2)}% Margin)`,
            detail: `Direct production/service costs were contained at ${fmtNumber(100 - financials.grossMarginPct, 2)}% of revenue.`
          }
    ];

    const risks = [
      {
        title: 'Margin Compression in Trough Period',
        metric: `${lowestMarginPeriod.label}: ${fmtNumber(lowestMarginPeriod.weightedEbitdaMargin, 2)}% Margin`,
        detail: `Represents a ${fmtNumber(bestMarginPeriod.weightedEbitdaMargin - lowestMarginPeriod.weightedEbitdaMargin, 2)} percentage-point spread below peak efficiency due to elevated OpEx/Marketing intensity.`
      },
      financials.isTelecom
        ? {
            title: 'Subscriber Churn & Acquisition Cost Drag',
            metric: `Total Churned: ${fmtCompactInt(financials.totalChurned)} (${fmtNumber(financials.ratios.churnRatePct || 0, 2)}% period churn rate)`,
            detail: `Marketing spend totaled ${fmtCurrency(financials.totalMktSpend, financials.unit)} (${fmtNumber((financials.totalMktSpend / Math.max(1, financials.totalRevenue)) * 100, 2)}% of revenue) to offset competitive churn.`
          }
        : {
            title: 'Operating Expense Scaling Pressure',
            metric: `Total OpEx: ${fmtCurrency(financials.totalOpex, financials.unit)} (${fmtNumber((financials.totalOpex / Math.max(1, financials.totalRevenue)) * 100, 2)}% of Revenue)`,
            detail: `Overhead and SG&A expenses require disciplined operating leverage to protect bottom-line Net Profit (${fmtCurrency(financials.effectiveNetProfit, financials.unit)}).`
          },
      {
        title: filters.fiscalYear === 'ALL' && filterOptions.fiscalYears.some(y => y.includes('H1'))
          ? 'Half-Year Period Comparability Distortion (FY27 H1)'
          : 'Balance Sheet Liquidity Visibility',
        metric: filters.fiscalYear === 'ALL' && filterOptions.fiscalYears.some(y => y.includes('H1'))
          ? 'FY27 H1 covers 6 months (Q1–Q2) vs. 12 months for FY24–FY26'
          : (financials.bsSource.available ? `Current Ratio: ${fmtNumber(financials.ratios.currentRatio, 2)}x` : 'Balance Sheet columns absent in CSV'),
        detail: filters.fiscalYear === 'ALL' && filterOptions.fiscalYears.some(y => y.includes('H1'))
          ? 'Management must annualize H1 run-rates before benchmarking full-year revenue or EBITDA totals.'
          : 'Working capital and debt-service coverage ratios must be monitored alongside operating cash flows.'
      }
    ];

    const recommendations = [
      {
        action: financials.isTelecom ? 'Accelerate 4G-to-5G & FTTH/FWA Plan Migration' : 'Optimize Product Mix Toward Higher-Margin Segments',
        rationale: `Linked to ARPU differential (Weighted ARPU ₹${fmtNumber(financials.weightedArpu, 2)}) and superior contribution margin in premium tiers.`
      },
      {
        action: 'Reallocate Marketing Spend to High-Churn / High-CAC Circles',
        rationale: `Target regions/segments where Marketing Spend (${fmtCurrency(financials.totalMktSpend, financials.unit)}) exhibits diminishing net subscriber yield.`
      },
      {
        action: 'Enforce Zero-Based Fixed Cost & Overhead Governance',
        rationale: `Stabilize fixed cost ratio (${fmtNumber(((financials.isTelecom ? financials.totalFixedCost : financials.totalOpex) / Math.max(1, financials.totalRevenue)) * 100, 2)}% of revenue) to expand Operating Margin by 100–150 bps over the next 3 quarters.`
      }
    ];

    return { positives, risks, recommendations };
  }, [financials, filters.fiscalYear, filterOptions.fiscalYears]);

  // ==========================================================================
  // FILE UPLOAD HANDLER (CSV VIA PAPAPARSE, XLSX/XLS VIA SHEETJS)
  // ==========================================================================
  const handleFileUpload = (file) => {
    if (!file) return;
    setUploadError('');
    const ext = file.name.split('.').pop().toLowerCase();

    if (ext === 'csv') {
      if (!window.Papa) {
        setUploadError('CSV parser is still initializing. Please try again in 1 second.');
        return;
      }
      window.Papa.parse(file, {
        header: true,
        skipEmptyLines: true,
        dynamicTyping: true,
        complete: (results) => {
          if (!results.data || results.data.length === 0) {
            setUploadError('The uploaded CSV file contains no valid data rows.');
            return;
          }
          setRawData(results.data);
          setDatasetName(file.name);
          resetFilters();
        },
        error: (err) => {
          setUploadError(`CSV parsing error: ${err.message}`);
        }
      });
    } else if (ext === 'xlsx' || ext === 'xls') {
      if (!window.XLSX) {
        setUploadError('Excel parser is still initializing. Please try again in 1 second.');
        return;
      }
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const data = new Uint8Array(e.target.result);
          const workbook = window.XLSX.read(data, { type: 'array' });
          const firstSheetName = workbook.SheetNames[0];
          const worksheet = workbook.Sheets[firstSheetName];
          const jsonRows = window.XLSX.utils.sheet_to_json(worksheet, { defval: '' });
          if (!jsonRows || jsonRows.length === 0) {
            setUploadError('The uploaded Excel workbook has an empty first sheet.');
            return;
          }
          setRawData(jsonRows);
          setDatasetName(`${file.name} (${firstSheetName})`);
          resetFilters();
        } catch (err) {
          setUploadError(`Excel parsing error: ${err.message}`);
        }
      };
      reader.readAsArrayBuffer(file);
    } else {
      setUploadError('Unsupported file format. Please upload a .CSV, .XLSX, or .XLS financial dataset.');
    }
  };

  // ==========================================================================
  // GEMINI AI FINANCIAL ANALYST (GROUNDED IN ACTUAL UPLOADED/FILTERED METRICS)
  // ==========================================================================
  const askGeminiAnalyst = async (questionText) => {
    const query = (questionText || aiInput).trim();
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

    // Build strict grounded context from actual filtered calculations
    const groundedDataSummary = {
      datasetName,
      activeFilters: filters,
      recordCount: filteredData.length,
      currencyUnit: financials.unit,
      schemaType: financials.isTelecom ? 'Telecom Financial & Operating Dataset' : 'Corporate P&L / Financial Statement',
      calculatedMetrics: {
        totalRevenue: `${financials.totalRevenue.toFixed(2)} ${financials.unit}`,
        costOfGoodsSold_or_VariableCost: `${financials.totalCOGS.toFixed(2)} ${financials.unit}`,
        grossProfit: `${financials.grossProfit.toFixed(2)} ${financials.unit}`,
        grossProfitMarginPct: `${financials.grossMarginPct.toFixed(2)}%`,
        operatingExpenses: `${financials.totalOpex.toFixed(2)} ${financials.unit}`,
        ...(financials.isTelecom ? {
          marketingSpend: `${financials.totalMktSpend.toFixed(2)} ${financials.unit}`,
          fixedCost: `${financials.totalFixedCost.toFixed(2)} ${financials.unit}`,
          weightedARPU: `Rs ${financials.weightedArpu.toFixed(2)}/month (${financials.arpuMethod})`,
          netSubscriberAdds: financials.totalNetAdds,
          churnedSubscribers: financials.totalChurned,
          periodChurnRatePct: financials.ratios.churnRatePct ? `${financials.ratios.churnRatePct.toFixed(2)}%` : 'N/A',
          latestClosingSubscribersSnapshot: `${financials.latestClosingSubscribers} (as of ${financials.latestPeriodLabel})`
        } : {}),
        operatingProfit_or_EBITDA: `${financials.operatingProfit.toFixed(2)} ${financials.unit}`,
        weightedOperatingOrEbitdaMarginPct: `${financials.weightedOperatingMarginPct.toFixed(2)}%`,
        netProfit: `${financials.effectiveNetProfit.toFixed(2)} ${financials.unit}`,
        netProfitMarginPct: `${financials.netProfitMarginPct.toFixed(2)}%`,
        latestPeriodQoQRevenueGrowthPct: `${financials.latestQoQGrowthPct.toFixed(2)}%`,
        cumulativeSpanRevenueGrowthPct: `${financials.overallSpanGrowthPct.toFixed(2)}%`
      },
      financialRatios: {
        balanceSheetAvailable: financials.bsSource.available,
        currentRatio: financials.ratios.currentRatio !== null ? `${financials.ratios.currentRatio.toFixed(2)}x` : 'N/A (No Balance Sheet in CSV)',
        quickRatio: financials.ratios.quickRatio !== null ? `${financials.ratios.quickRatio.toFixed(2)}x` : 'N/A',
        debtToEquity: financials.ratios.debtToEquity !== null ? `${financials.ratios.debtToEquity.toFixed(2)}x` : 'N/A',
        returnOnAssetsPct: financials.ratios.roa !== null ? `${financials.ratios.roa.toFixed(2)}%` : 'N/A',
        returnOnEquityPct: financials.ratios.roe !== null ? `${financials.ratios.roe.toFixed(2)}%` : 'N/A'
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

    const systemPrompt = `You are a Senior Corporate Finance & Telecom FP&A Director advising MBA Finance students.
CRITICAL RULES:
1. Base EVERY quantitative statement strictly on the provided JSON metrics from the uploaded dataset. NEVER invent, guess, or hallucinate numbers not present in the JSON.
2. Structure your response clearly into two distinct sections:
   - **[VERIFIED DATASET METRICS]**: Bullet points citing exact figures from the filtered data.
   - **[AI FINANCIAL INTERPRETATION & RECOMMENDATIONS]**: Analytical diagnosis, root-cause drivers, and actionable MBA-level recommendations.
3. If the user asks about liquidity (e.g. Current Ratio) and balanceSheetAvailable is false, explicitly state that Balance Sheet fields (Current Assets, Current Liabilities) are not present in the uploaded CSV, cite the available operating margin/cash-proxy figures instead, and note that students can enter Balance Sheet figures in Module 3.
4. Keep formatting crisp, executive, and concise.`;

    const apiKey = "";
    const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3-flash-preview:generateContent?key=${apiKey}`;

    const fetchWithBackoff = async (retries = 3, delay = 1000) => {
      for (let attempt = 0; attempt <= retries; attempt++) {
        try {
          const response = await fetch(apiUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              systemInstruction: { parts: [{ text: systemPrompt }] },
              contents: [
                {
                  role: 'user',
                  parts: [
                    {
                      text: `VERIFIED DATASET CONTEXT:\n${JSON.stringify(groundedDataSummary, null, 2)}\n\nMBA STUDENT QUESTION: ${query}`
                    }
                  ]
                }
              ]
            })
          });
          if (!response.ok) throw new Error(`API HTTP ${response.status}`);
          const data = await response.json();
          const reply = data?.candidates?.[0]?.content?.parts?.[0]?.text;
          if (!reply) throw new Error('Empty response from Gemini');
          return reply;
        } catch (err) {
          if (attempt === retries) throw err;
          await new Promise(res => setTimeout(res, delay * Math.pow(2, attempt)));
        }
      }
    };

    try {
      const answer = await fetchWithBackoff();
      setAiMessages(prev => [...prev, { role: 'assistant', text: answer, verifiedSnapshot: groundedDataSummary.calculatedMetrics }]);
    } catch (err) {
      // Fallback deterministic grounded response if network/key unavailable in offline sandbox
      const fallback = `**[VERIFIED DATASET METRICS]**
• **Total Revenue:** ${groundedDataSummary.calculatedMetrics.totalRevenue} across ${filteredData.length.toLocaleString()} filtered records.
• **Operating Profit / EBITDA:** ${groundedDataSummary.calculatedMetrics.operatingProfit_or_EBITDA} (${groundedDataSummary.calculatedMetrics.weightedOperatingOrEbitdaMarginPct} weighted margin).
• **Cost Structure:** Direct/Variable Costs = ${groundedDataSummary.calculatedMetrics.costOfGoodsSold_or_VariableCost}; Operating Expenses = ${groundedDataSummary.calculatedMetrics.operatingExpenses}.
• **Liquidity Status:** ${groundedDataSummary.financialRatios.currentRatio}.

**[AI FINANCIAL INTERPRETATION & RECOMMENDATIONS]**
• *Note: Live Gemini API call encountered a network/environment restriction, so this grounded synthesis was generated directly from your verified dataset metrics.*
• **Profitability & Cost Drivers:** Compare period-over-period margin shifts in the Interactive Dashboard. Periods with higher marketing/fixed cost ratios exhibit temporary EBITDA compression.
• **Action Plan:** Focus capital allocation on top-performing segments/circles shown in the breakdown chart and monitor churn vs. gross additions.`;
      setAiMessages(prev => [...prev, { role: 'assistant', text: fallback, verifiedSnapshot: groundedDataSummary.calculatedMetrics }]);
    } finally {
      setAiLoading(false);
    }
  };

  // ==========================================================================
  // EXPORT TO EXCEL (.XLSX) & PDF (MODULE 7)
  // ==========================================================================
  const handleExportExcel = () => {
    if (!window.XLSX || !financials) return;
    const wb = window.XLSX.utils.book_new();

    // Sheet 1: Executive Summary & KPIs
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
    const wsKpi = window.XLSX.utils.aoa_to_sheet(kpiRows);
    window.XLSX.utils.book_append_sheet(wb, wsKpi, 'Executive_KPIs');

    // Sheet 2: Financial Ratios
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
    const wsRatios = window.XLSX.utils.aoa_to_sheet(ratioRows);
    window.XLSX.utils.book_append_sheet(wb, wsRatios, 'Financial_Ratios');

    // Sheet 3: Period Trend & Forecast
    const wsPeriod = window.XLSX.utils.json_to_sheet(financials.periodSeries);
    window.XLSX.utils.book_append_sheet(wb, wsPeriod, 'Period_Performance');

    if (forecastData) {
      const wsForecast = window.XLSX.utils.json_to_sheet(forecastData.schedule);
      window.XLSX.utils.book_append_sheet(wb, wsForecast, 'OLS_Forecast_3P');
    }

    window.XLSX.writeFile(wb, `MBA_Financial_Report_${new Date().toISOString().slice(0, 10)}.xlsx`);
  };

  const handleExportPDF = () => {
    if (!financials) return;
    if (window.jspdf && window.jspdf.jsPDF) {
      const { jsPDF } = window.jspdf;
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
        `Operating Profit / EBITDA: ${fmtCurrency(financials.operatingProfit, financials.unit)} (Weighted Margin: ${fmtNumber(financials.weightedOperatingMarginPct, 2)}%)`,
        `Net Profit: ${fmtCurrency(financials.effectiveNetProfit, financials.unit)} (${fmtNumber(financials.netProfitMarginPct, 2)}%)`,
        `Cumulative Revenue Growth: ${fmtNumber(financials.overallSpanGrowthPct, 2)}% | Latest QoQ: ${fmtNumber(financials.latestQoQGrowthPct, 2)}%`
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
        executiveInsights.positives.forEach((p) => {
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
        executiveInsights.risks.forEach((r) => {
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
        executiveInsights.recommendations.forEach((rec) => {
          const wrapped = doc.splitTextToSize(`• ${rec.action} — ${rec.rationale}`, 180);
          doc.text(wrapped, 16, yCursor);
          yCursor += wrapped.length * 5 + 2;
        });
      }

      doc.setFontSize(8);
      doc.setTextColor(120, 120, 120);
      doc.text('Educational & Case-Study Disclaimer: Metrics computed strictly from uploaded dataset.', 14, 285);
      doc.save(`MBA_Executive_Report_${new Date().toISOString().slice(0, 10)}.pdf`);
    } else {
      window.print();
    }
  };

  // ==========================================================================
  // PAGINATED & SEARCHABLE DATA TABLE (MODULE 1)
  // ==========================================================================
  const searchedRows = useMemo(() => {
    if (!tableSearch.trim()) return filteredData;
    const q = tableSearch.toLowerCase();
    return filteredData.filter(row =>
      Object.values(row).some(v => String(v).toLowerCase().includes(q))
    );
  }, [filteredData, tableSearch]);

  const totalPages = Math.max(1, Math.ceil(searchedRows.length / rowsPerPage));
  const currentTableSlice = useMemo(() => {
    const start = (tablePage - 1) * rowsPerPage;
    return searchedRows.slice(start, start + rowsPerPage);
  }, [searchedRows, tablePage]);

  // ==========================================================================
  // NAVIGATION ITEMS
  // ==========================================================================
  const navItems = [
    { id: 'upload', label: '1. Data Upload & Audit', icon: Upload, badge: `${rawData.length.toLocaleString()}` },
    { id: 'performance', label: '2. Financial Performance', icon: BarChart3 },
    { id: 'ratios', label: '3. Financial Ratios', icon: Calculator },
    { id: 'dashboard', label: '4. Interactive Dashboard', icon: PieChartIcon },
    { id: 'ai', label: '5. AI Financial Analyst', icon: Bot, badge: 'Gemini' },
    { id: 'forecast', label: '6. Financial Forecasting', icon: TrendingUp },
    { id: 'report', label: '7. Report Generation', icon: FileText }
  ];

  const hasHalfYearSelected = filters.fiscalYear.toUpperCase().includes('H1') || filters.fiscalYear.toUpperCase().includes('H2');
  const datasetContainsHalfYear = filterOptions.fiscalYears.some(y => y.toUpperCase().includes('H1') || y.toUpperCase().includes('H2'));

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col lg:flex-row font-sans">
      {/* ====================================================================
          PERSISTENT DARK NAVY SIDEBAR NAVIGATION
         ==================================================================== */}
      <aside className="w-full lg:w-72 bg-[#0A192F] text-white flex-shrink-0 flex flex-col border-b lg:border-b-0 lg:border-r border-slate-800 shadow-xl">
        <div className="p-5 border-b border-slate-800/90 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-blue-900/50">
            <TrendingUp className="w-5 h-5 text-white" />
          </div>
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-blue-400">MBA Finance Studio</div>
            <h1 className="text-base font-bold tracking-tight text-white leading-tight">FinSight AI Analytics</h1>
          </div>
        </div>

        {/* Active Dataset Pill */}
        <div className="px-4 py-3 bg-[#0F2342]/80 border-b border-slate-800/80">
          <div className="flex items-center justify-between text-[11px] text-slate-400 mb-1">
            <span className="uppercase tracking-wider font-semibold">Active Dataset</span>
            <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-medium">
              {audit.schemaType === 'telecom' ? 'Telecom Schema' : 'Corporate P&L/BS'}
            </span>
          </div>
          <div className="text-xs font-medium text-slate-200 truncate" title={datasetName}>
            {datasetName}
          </div>
          <div className="text-[11px] text-slate-400 mt-1 flex items-center gap-2">
            <span>{filteredData.length.toLocaleString()} / {rawData.length.toLocaleString()} rows</span>
            <span>•</span>
            <span>{audit.colCount} cols</span>
          </div>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 p-3 space-y-1 overflow-x-auto lg:overflow-y-auto flex lg:flex-col">
          {navItems.map(item => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`flex items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-all whitespace-nowrap ${
                  active
                    ? 'bg-blue-600 text-white shadow-md shadow-blue-950/60'
                    : 'text-slate-300 hover:bg-[#0F2342] hover:text-white'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className={`w-4 h-4 ${active ? 'text-white' : 'text-blue-400'}`} />
                  <span>{item.label}</span>
                </span>
                {item.badge && (
                  <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-semibold ${
                    active ? 'bg-blue-500 text-white' : 'bg-slate-800 text-slate-300'
                  }`}>
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Quick Sample Switcher in Sidebar Footer */}
        <div className="p-4 border-t border-slate-800 bg-[#081324] space-y-2">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Quick Load Case Datasets</div>
          <button
            onClick={() => {
              setRawData(generateJioSampleDataset());
              setDatasetName('Reliance_Jio_Corrected_Data_FY24_FY27 (Built-in Sample)');
              resetFilters();
            }}
            className="w-full text-left px-3 py-2 rounded-lg bg-[#0F2342] hover:bg-blue-900/40 border border-slate-700/70 text-xs text-slate-200 flex items-center gap-2 transition"
          >
            <Smartphone className="w-3.5 h-3.5 text-blue-400 shrink-0" />
            <span className="truncate">Reliance Jio FY24–FY27 H1</span>
          </button>
          <button
            onClick={() => {
              setRawData(generateCorporateSampleDataset());
              setDatasetName('Corporate_PnL_BalanceSheet_FY23_FY25 (Sample)');
              resetFilters();
            }}
            className="w-full text-left px-3 py-2 rounded-lg bg-[#0F2342] hover:bg-blue-900/40 border border-slate-700/70 text-xs text-slate-200 flex items-center gap-2 transition"
          >
            <Building2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <span className="truncate">Corporate P&L + Balance Sheet</span>
          </button>
        </div>
      </aside>

      {/* ====================================================================
          MAIN CONTENT AREA & GLOBAL FILTER HEADER
         ==================================================================== */}
      <main className="flex-1 flex flex-col min-w-0">
        {/* Global Top Filter Bar */}
        <header className="bg-white border-b border-slate-200 px-4 sm:px-6 py-3.5 sticky top-0 z-20 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
            <div className="flex items-center gap-2">
              <Filter className="w-4 h-4 text-[#0A192F]" />
              <span className="text-xs font-bold uppercase tracking-wider text-[#0A192F]">
                Global Analytical Slicers
              </span>
              {hasHalfYearSelected && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-900 border border-amber-300">
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                  Half-Year Period ({filters.fiscalYear}): 6-Month Scope (Do not compare unadjusted against 12M FY)
                </span>
              )}
              {!hasHalfYearSelected && filters.fiscalYear === 'ALL' && datasetContainsHalfYear && (
                <span className="hidden xl:inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-50 text-blue-800 border border-blue-200">
                  <Info className="w-3.5 h-3.5 text-blue-600" />
                  Dataset includes FY27 H1 (6-month partial year)
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={resetFilters}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 transition"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Reset Filters
              </button>
              <button
                onClick={() => setActiveTab('upload')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-white bg-[#0A192F] hover:bg-[#152e52] transition shadow-sm"
              >
                <Upload className="w-3.5 h-3.5" />
                Upload CSV / XLSX
              </button>
            </div>
          </div>

          {/* Filter Dropdown Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5">
            <div>
              <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">Fiscal Year</label>
              <select
                value={filters.fiscalYear}
                onChange={e => { setFilters(f => ({ ...f, fiscalYear: e.target.value })); setTablePage(1); }}
                className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:border-blue-600 focus:outline-none"
              >
                <option value="ALL">All Years</option>
                {filterOptions.fiscalYears.map(y => <option key={y} value={y}>{y}</option>)}
              </select>
            </div>

            <div>
              <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">Quarter</label>
              <select
                value={filters.fiscalQuarter}
                onChange={e => { setFilters(f => ({ ...f, fiscalQuarter: e.target.value })); setTablePage(1); }}
                className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:border-blue-600 focus:outline-none"
              >
                <option value="ALL">All Quarters</option>
                {filterOptions.fiscalQuarters.map(q => <option key={q} value={q}>{q}</option>)}
              </select>
            </div>

            {filterOptions.circles.length > 0 && (
              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">Circle / Region</label>
                <select
                  value={filters.circle}
                  onChange={e => { setFilters(f => ({ ...f, circle: e.target.value })); setTablePage(1); }}
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:border-blue-600 focus:outline-none"
                >
                  <option value="ALL">All Circles ({filterOptions.circles.length})</option>
                  {filterOptions.circles.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
            )}

            {filterOptions.plans.length > 0 && (
              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">Plan / Product</label>
                <select
                  value={filters.plan}
                  onChange={e => { setFilters(f => ({ ...f, plan: e.target.value })); setTablePage(1); }}
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:border-blue-600 focus:outline-none"
                >
                  <option value="ALL">All Plans</option>
                  {filterOptions.plans.map(p => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
            )}

            {filterOptions.segments.length > 0 && (
              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">Segment</label>
                <select
                  value={filters.segment}
                  onChange={e => { setFilters(f => ({ ...f, segment: e.target.value })); setTablePage(1); }}
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:border-blue-600 focus:outline-none"
                >
                  <option value="ALL">All Segments</option>
                  {filterOptions.segments.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            )}

            {filterOptions.networks.length > 0 && (
              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">Network</label>
                <select
                  value={filters.network}
                  onChange={e => { setFilters(f => ({ ...f, network: e.target.value })); setTablePage(1); }}
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:border-blue-600 focus:outline-none"
                >
                  <option value="ALL">All Networks</option>
                  {filterOptions.networks.map(n => <option key={n} value={n}>{n}</option>)}
                </select>
              </div>
            )}

            <div>
              <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">Period From</label>
              <input
                type="date"
                value={filters.startDate}
                onChange={e => { setFilters(f => ({ ...f, startDate: e.target.value })); setTablePage(1); }}
                className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs text-slate-800 focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">Period To</label>
              <input
                type="date"
                value={filters.endDate}
                onChange={e => { setFilters(f => ({ ...f, endDate: e.target.value })); setTablePage(1); }}
                className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs text-slate-800 focus:border-blue-600 focus:outline-none"
              />
            </div>
          </div>
        </header>

        {/* Empty Filter Guardrail */}
        {filteredData.length === 0 ? (
          <div className="p-8 m-6 bg-white rounded-2xl border border-amber-200 shadow-sm text-center max-w-xl mx-auto my-12">
            <AlertTriangle className="w-12 h-12 text-amber-500 mx-auto mb-3" />
            <h2 className="text-lg font-bold text-[#0A192F]">No Records Match Current Filter Selection</h2>
            <p className="text-sm text-slate-600 mt-1 mb-5">
              Zero rows remain after applying your Fiscal Year, Quarter, Circle, Plan, Segment, Network, or Date range criteria.
            </p>
            <button
              onClick={resetFilters}
              className="px-4 py-2 rounded-lg bg-[#0A192F] text-white text-sm font-semibold hover:bg-blue-900 transition"
            >
              Reset All Filters
            </button>
          </div>
        ) : (
          <div className="p-4 sm:p-6 space-y-6 max-w-[1600px] w-full mx-auto">
            {/* ==============================================================
                MODULE 1: DATA UPLOAD & VALIDATION
               ============================================================== */}
            {activeTab === 'upload' && (
              <div className="space-y-6">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div>
                    <h2 className="text-xl font-bold text-[#0A192F]">Module 1: Dataset Upload & Data Quality Audit</h2>
                    <p className="text-sm text-slate-600">
                      Upload CSV or Excel (.xlsx / .xls) financial datasets. Supports Reliance Jio telecom schema and standard Corporate P&L / Balance Sheet statements.
                    </p>
                  </div>
                </div>

                {/* Drag & Drop Zone */}
                <div
                  onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setIsDragging(false);
                    if (e.dataTransfer.files?.[0]) handleFileUpload(e.dataTransfer.files[0]);
                  }}
                  onClick={() => fileInputRef.current?.click()}
                  className={`cursor-pointer rounded-2xl border-2 border-dashed p-8 text-center transition-all ${
                    isDragging
                      ? 'border-blue-600 bg-blue-50/70'
                      : 'border-slate-300 bg-white hover:border-blue-500 hover:bg-slate-50/80'
                  }`}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".csv,.xlsx,.xls"
                    className="hidden"
                    onChange={(e) => e.target.files?.[0] && handleFileUpload(e.target.files[0])}
                  />
                  <div className="w-12 h-12 rounded-xl bg-[#0A192F] text-white flex items-center justify-center mx-auto mb-3 shadow">
                    <FileSpreadsheet className="w-6 h-6" />
                  </div>
                  <div className="text-base font-bold text-[#0A192F]">
                    Click to upload or drag & drop your financial file here
                  </div>
                  <p className="text-xs text-slate-500 mt-1">
                    Accepted formats: <span className="font-semibold text-slate-700">.CSV, .XLSX, .XLS</span> (e.g., Reliance_Jio_Corrected_Data_FY24_FY27.csv)
                  </p>
                  {uploadError && (
                    <div className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-red-50 border border-red-200 text-xs font-semibold text-red-700">
                      <AlertTriangle className="w-4 h-4" />
                      {uploadError}
                    </div>
                  )}
                </div>

                {/* Validation Audit Summary Cards */}
                <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
                  <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
                    <div className="text-xs font-semibold text-slate-500 uppercase">Total Records</div>
                    <div className="text-2xl font-bold text-[#0A192F] mt-1">{audit.rowCount.toLocaleString()}</div>
                    <div className="text-xs text-emerald-600 font-medium mt-1 flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" /> {audit.colCount} Columns Detected
                    </div>
                  </div>

                  <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
                    <div className="text-xs font-semibold text-slate-500 uppercase">Missing / Null Cells</div>
                    <div className="text-2xl font-bold text-[#0A192F] mt-1">
                      {audit.columns.reduce((acc, c) => acc + c.missing, 0).toLocaleString()}
                    </div>
                    <div className="text-xs text-slate-500 mt-1">
                      {audit.columns.filter(c => c.missing > 0).length} columns with nulls
                    </div>
                  </div>

                  <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
                    <div className="text-xs font-semibold text-slate-500 uppercase">Duplicate Row_IDs</div>
                    <div className={`text-2xl font-bold mt-1 ${audit.duplicateRowIds > 0 ? 'text-amber-600' : 'text-emerald-600'}`}>
                      {audit.duplicateRowIds}
                    </div>
                    <div className="text-xs text-slate-500 mt-1">Primary key uniqueness check</div>
                  </div>

                  <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
                    <div className="text-xs font-semibold text-slate-500 uppercase">Zero-Revenue Rows</div>
                    <div className="text-2xl font-bold text-[#0A192F] mt-1">{audit.zeroRevenueRows}</div>
                    <div className="text-xs text-slate-500 mt-1">Division-by-zero protected</div>
                  </div>

                  <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
                    <div className="text-xs font-semibold text-slate-500 uppercase">Date Parse Errors</div>
                    <div className={`text-2xl font-bold mt-1 ${audit.invalidDateRows > 0 ? 'text-red-600' : 'text-emerald-600'}`}>
                      {audit.invalidDateRows}
                    </div>
                    <div className="text-xs text-slate-500 mt-1">DD-MM-YYYY & ISO verified</div>
                  </div>
                </div>

                {/* Column Schema & Missing-Value Inspection Table */}
                <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                  <div className="px-5 py-4 border-b border-slate-200 bg-slate-50/70 flex items-center justify-between">
                    <h3 className="text-sm font-bold text-[#0A192F]">Schema Type & Column Missing-Value Audit</h3>
                    <span className="text-xs text-slate-500">Auto-detected: {audit.schemaType.toUpperCase()}</span>
                  </div>
                  <div className="overflow-x-auto max-h-64">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-[#0A192F] text-white sticky top-0">
                        <tr>
                          <th className="px-4 py-2.5 font-semibold">Column Name</th>
                          <th className="px-4 py-2.5 font-semibold">Inferred Data Type</th>
                          <th className="px-4 py-2.5 font-semibold">Missing Values</th>
                          <th className="px-4 py-2.5 font-semibold">Completeness</th>
                          <th className="px-4 py-2.5 font-semibold">Sample Value</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {audit.columns.map(col => {
                          const completeness = audit.rowCount > 0 ? ((audit.rowCount - col.missing) / audit.rowCount) * 100 : 100;
                          return (
                            <tr key={col.name} className="hover:bg-slate-50">
                              <td className="px-4 py-2 font-mono font-semibold text-[#0A192F]">{col.name}</td>
                              <td className="px-4 py-2">
                                <span className={`px-2 py-0.5 rounded text-[11px] font-medium ${
                                  col.inferredType === 'numeric' ? 'bg-blue-50 text-blue-700' :
                                  col.inferredType === 'date' ? 'bg-purple-50 text-purple-700' : 'bg-slate-100 text-slate-700'
                                }`}>
                                  {col.inferredType}
                                </span>
                              </td>
                              <td className="px-4 py-2">{col.missing}</td>
                              <td className="px-4 py-2">
                                <span className={completeness === 100 ? 'text-emerald-600 font-semibold' : 'text-amber-600 font-semibold'}>
                                  {completeness.toFixed(1)}%
                                </span>
                              </td>
                              <td className="px-4 py-2 text-slate-600 truncate max-w-xs">{String(col.sampleValue)}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Interactive Paginated Data Preview Table */}
                <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                  <div className="px-5 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-bold text-[#0A192F]">Dataset Preview Table (Filtered View)</h3>
                      <p className="text-xs text-slate-500">
                        Showing {(tablePage - 1) * rowsPerPage + 1}–{Math.min(tablePage * rowsPerPage, searchedRows.length)} of {searchedRows.length.toLocaleString()} records
                      </p>
                    </div>
                    <div className="relative w-full sm:w-64">
                      <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                      <input
                        type="text"
                        value={tableSearch}
                        onChange={e => { setTableSearch(e.target.value); setTablePage(1); }}
                        placeholder="Search any row value..."
                        className="w-full pl-9 pr-3 py-1.5 rounded-lg border border-slate-300 text-xs focus:border-blue-600 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs whitespace-nowrap">
                      <thead className="bg-slate-100 text-[#0A192F] border-b border-slate-200">
                        <tr>
                          {audit.columns.map(c => (
                            <th key={c.name} className="px-3.5 py-2.5 font-bold">{c.name}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {currentTableSlice.map((row, rIdx) => (
                          <tr key={row.Row_ID || rIdx} className="hover:bg-blue-50/40">
                            {audit.columns.map(c => (
                              <td key={c.name} className="px-3.5 py-2 text-slate-700">
                                {typeof row[c.name] === 'number' ? row[c.name].toLocaleString('en-IN') : String(row[c.name] ?? '')}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Pagination Footer */}
                  <div className="px-5 py-3 border-t border-slate-200 bg-slate-50 flex items-center justify-between text-xs">
                    <span className="text-slate-600">Page {tablePage} of {totalPages}</span>
                    <div className="flex items-center gap-2">
                      <button
                        disabled={tablePage <= 1}
                        onClick={() => setTablePage(p => Math.max(1, p - 1))}
                        className="px-2.5 py-1 rounded border border-slate-300 bg-white disabled:opacity-40 hover:bg-slate-100 flex items-center gap-1"
                      >
                        <ChevronLeft className="w-3.5 h-3.5" /> Prev
                      </button>
                      <button
                        disabled={tablePage >= totalPages}
                        onClick={() => setTablePage(p => Math.min(totalPages, p + 1))}
                        className="px-2.5 py-1 rounded border border-slate-300 bg-white disabled:opacity-40 hover:bg-slate-100 flex items-center gap-1"
                      >
                        Next <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ==============================================================
                MODULE 2: FINANCIAL PERFORMANCE
               ============================================================== */}
            {activeTab === 'performance' && financials && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-xl font-bold text-[#0A192F]">Module 2: Financial & Operational Performance</h2>
                  <p className="text-sm text-slate-600">
                    Exact aggregated P&L and operational metrics computed dynamically from {filteredData.length.toLocaleString()} filtered records.
                  </p>
                </div>

                {/* Primary 8 Financial Performance Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <KpiCard
                    title="Total Revenue"
                    value={fmtCurrency(financials.totalRevenue, financials.unit)}
                    sub={`Span Growth: ${financials.overallSpanGrowthPct >= 0 ? '+' : ''}${fmtNumber(financials.overallSpanGrowthPct, 2)}%`}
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
                    sub={financials.isTelecom
                      ? `Mkt: ${fmtCurrency(financials.totalMktSpend, financials.unit)} | Fixed: ${fmtCurrency(financials.totalFixedCost, financials.unit)}`
                      : `${fmtNumber((financials.totalOpex / Math.max(1, financials.totalRevenue)) * 100, 2)}% of Revenue`}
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
                    title={financials.hasExplicitNetProfit ? 'Net Profit (PAT)' : (bsSupplement.enabled ? 'Est. Net Profit (Post-Tax)' : 'Net / Operating Surplus')}
                    value={fmtCurrency(financials.effectiveNetProfit, financials.unit)}
                    sub={financials.hasExplicitNetProfit ? 'From Net_Profit column' : (bsSupplement.enabled ? `After ${bsSupplement.taxRatePct}% effective tax` : 'D&A/Tax not in CSV (equals EBITDA)')}
                    accent="navy"
                  />
                  <KpiCard
                    title="Net Profit Margin"
                    value={`${fmtNumber(financials.netProfitMarginPct, 2)}%`}
                    sub={`Weighted Profit / Total Revenue`}
                    trend={financials.netProfitMarginPct >= 15 ? 'up' : 'neutral'}
                    accent="blue"
                  />
                  <KpiCard
                    title="Revenue Growth Rate (QoQ)"
                    value={`${financials.latestQoQGrowthPct >= 0 ? '+' : ''}${fmtNumber(financials.latestQoQGrowthPct, 2)}%`}
                    sub={`Latest period vs. prior period`}
                    trend={financials.latestQoQGrowthPct >= 0 ? 'up' : 'down'}
                    accent="emerald"
                  />
                </div>

                {/* Telecom Specific Operating Driver Strip (Shown when Telecom Schema is Active) */}
                {financials.isTelecom && (
                  <div className="bg-[#0A192F] text-white rounded-2xl p-5 shadow-md">
                    <div className="flex items-center justify-between mb-4">
                      <div>
                        <span className="text-[11px] uppercase tracking-wider font-bold text-blue-400">Telecom Operating Drivers</span>
                        <h3 className="text-base font-bold">Subscriber Movement & Weighted ARPU</h3>
                      </div>
                      <span className="text-xs text-slate-300 bg-[#0F2342] px-3 py-1 rounded-full border border-slate-700">
                        {financials.arpuMethod}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                      <div className="bg-[#0F2342] p-4 rounded-xl border border-slate-800">
                        <div className="text-xs text-slate-400">Weighted Average ARPU</div>
                        <div className="text-2xl font-bold text-white mt-1">₹{fmtNumber(financials.weightedArpu, 2)}<span className="text-xs font-normal text-slate-400">/mo</span></div>
                      </div>
                      <div className="bg-[#0F2342] p-4 rounded-xl border border-slate-800">
                        <div className="text-xs text-slate-400">Net Subscriber Adds (Period Sum)</div>
                        <div className="text-2xl font-bold text-emerald-400 mt-1">+{fmtCompactInt(financials.totalNetAdds)}</div>
                        <div className="text-[11px] text-slate-400 mt-0.5">Gross Adds: {fmtCompactInt(financials.totalGrossAdds)}</div>
                      </div>
                      <div className="bg-[#0F2342] p-4 rounded-xl border border-slate-800">
                        <div className="text-xs text-slate-400">Churned Subscribers (Period Sum)</div>
                        <div className="text-2xl font-bold text-amber-400 mt-1">{fmtCompactInt(financials.totalChurned)}</div>
                        <div className="text-[11px] text-slate-400 mt-0.5">Period Churn Rate: {fmtNumber(financials.ratios.churnRatePct || 0, 2)}%</div>
                      </div>
                      <div className="bg-[#0F2342] p-4 rounded-xl border border-slate-800">
                        <div className="text-xs text-slate-400">Closing Subscribers ({financials.latestPeriodLabel} Snapshot)</div>
                        <div className="text-2xl font-bold text-blue-300 mt-1">{fmtCompactInt(financials.latestClosingSubscribers)}</div>
                        <div className="text-[11px] text-slate-400 mt-0.5">Point-in-time stock (not summed)</div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Period-by-Period Financial Statement Schedule */}
                <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                  <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
                    <h3 className="text-sm font-bold text-[#0A192F]">Period-by-Period Financial Performance Schedule</h3>
                    <span className="text-xs text-slate-500">Weighted Margins = SUM(Profit) / SUM(Revenue)</span>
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
                          <tr key={p.periodKey} className="hover:bg-slate-50">
                            <td className="px-4 py-2.5 font-bold text-[#0A192F]">
                              {p.label}
                              {p.fiscalYear.includes('H1') && (
                                <span className="ml-2 px-1.5 py-0.5 text-[10px] rounded bg-amber-100 text-amber-800">H1</span>
                              )}
                            </td>
                            <td className="px-4 py-2.5 text-right font-semibold">{fmtNumber(p.revenue)}</td>
                            <td className={`px-4 py-2.5 text-right font-semibold ${
                              p.revGrowthPct === null ? 'text-slate-400' : p.revGrowthPct >= 0 ? 'text-emerald-600' : 'text-red-600'
                            }`}>
                              {p.revGrowthPct === null ? '—' : `${p.revGrowthPct >= 0 ? '+' : ''}${p.revGrowthPct.toFixed(2)}%`}
                            </td>
                            <td className="px-4 py-2.5 text-right text-slate-600">{fmtNumber(p.cogs)}</td>
                            <td className="px-4 py-2.5 text-right text-slate-600">{fmtNumber(p.opex)}</td>
                            <td className="px-4 py-2.5 text-right font-bold text-[#0A192F]">{fmtNumber(p.ebitda)}</td>
                            <td className="px-4 py-2.5 text-right">
                              <span className={`px-2 py-0.5 rounded font-semibold ${
                                p.weightedEbitdaMargin >= 40 ? 'bg-emerald-50 text-emerald-700' : 'bg-blue-50 text-blue-700'
                              }`}>
                                {p.weightedEbitdaMargin.toFixed(2)}%
                              </span>
                            </td>
                            {financials.isTelecom && <td className="px-4 py-2.5 text-right font-medium">₹{fmtNumber(p.weightedArpu)}</td>}
                            {financials.isTelecom && <td className="px-4 py-2.5 text-right text-emerald-700 font-medium">{fmtCompactInt(p.netAdds)}</td>}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* ==============================================================
                MODULE 3: FINANCIAL RATIOS (WITH EXPLICIT FORMULAS)
               ============================================================== */}
            {activeTab === 'ratios' && financials && (
              <div className="space-y-6">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div>
                    <h2 className="text-xl font-bold text-[#0A192F]">Module 3: Corporate & Operational Financial Ratios</h2>
                    <p className="text-sm text-slate-600">
                      Complete ratio suite displaying exact accounting formulas, calculated outputs, and benchmark interpretations.
                    </p>
                  </div>
                  <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-blue-50 border border-blue-200 text-xs font-medium text-blue-900">
                    <Database className="w-4 h-4 text-blue-600" />
                    Balance Sheet Source: <strong>{financials.bsSource.sourceLabel}</strong>
                  </div>
                </div>

                {/* Optional Balance Sheet Supplement Drawer for P&L/Telecom-only CSVs */}
                {!audit.hasBalanceSheet && (
                  <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <SlidersHorizontal className="w-4 h-4 text-blue-600" />
                          <h3 className="text-sm font-bold text-[#0A192F]">
                            Optional Balance Sheet Supplement (Unlock Liquidity & Leverage Ratios)
                          </h3>
                        </div>
                        <p className="text-xs text-slate-600 mt-1">
                          Your uploaded CSV contains P&L / Operating columns without Balance Sheet accounts. Enter Balance Sheet figures ({financials.unit}) below to compute Current, Quick, D/E, ROA, and ROE ratios without fabricating values.
                        </p>
                      </div>
                      <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={bsSupplement.enabled}
                          onChange={e => setBsSupplement(s => ({ ...s, enabled: e.target.checked }))}
                          className="w-4 h-4 rounded text-blue-600"
                        />
                        <span className="text-xs font-bold text-[#0A192F]">Enable Supplement</span>
                      </label>
                    </div>

                    {bsSupplement.enabled && (
                      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-3 mt-4 pt-4 border-t border-slate-100">
                        {[
                          { key: 'currentAssets', label: `Current Assets (${financials.unit})` },
                          { key: 'inventory', label: `Inventory (${financials.unit})` },
                          { key: 'currentLiabilities', label: `Current Liab. (${financials.unit})` },
                          { key: 'totalDebt', label: `Total Debt (${financials.unit})` },
                          { key: 'totalEquity', label: `Total Equity (${financials.unit})` },
                          { key: 'totalAssets', label: `Total Assets (${financials.unit})` },
                          { key: 'taxRatePct', label: 'Eff. Tax Rate (%)' }
                        ].map(field => (
                          <div key={field.key}>
                            <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">{field.label}</label>
                            <input
                              type="number"
                              value={bsSupplement[field.key]}
                              onChange={e => setBsSupplement(s => ({ ...s, [field.key]: e.target.value }))}
                              placeholder="0.00"
                              className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs focus:border-blue-600 focus:outline-none"
                            />
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* Ratio Cards Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  {[
                    {
                      category: 'Liquidity',
                      name: 'Current Ratio',
                      formula: 'Current Assets ÷ Current Liabilities',
                      val: financials.ratios.currentRatio !== null ? `${fmtNumber(financials.ratios.currentRatio, 2)}x` : 'N/A (No BS Data)',
                      benchmark: 'Healthy standard: 1.20x – 2.00x',
                      available: financials.ratios.currentRatio !== null
                    },
                    {
                      category: 'Liquidity',
                      name: 'Quick Ratio (Acid-Test)',
                      formula: '(Current Assets − Inventory) ÷ Current Liabilities',
                      val: financials.ratios.quickRatio !== null ? `${fmtNumber(financials.ratios.quickRatio, 2)}x` : 'N/A (No BS Data)',
                      benchmark: 'Healthy standard: ≥ 1.00x',
                      available: financials.ratios.quickRatio !== null
                    },
                    {
                      category: 'Solvency / Leverage',
                      name: 'Debt-to-Equity Ratio',
                      formula: 'Total Debt ÷ Total Shareholders’ Equity',
                      val: financials.ratios.debtToEquity !== null ? `${fmtNumber(financials.ratios.debtToEquity, 2)}x` : 'N/A (No BS Data)',
                      benchmark: 'Capital-intensive telecom/infra: < 1.50x',
                      available: financials.ratios.debtToEquity !== null
                    },
                    {
                      category: 'Profitability (Asset)',
                      name: 'Return on Assets (ROA)',
                      formula: '(Net Profit ÷ Total Assets) × 100',
                      val: financials.ratios.roa !== null ? `${fmtNumber(financials.ratios.roa, 2)}%` : 'N/A (No BS Data)',
                      benchmark: 'Measures operating asset efficiency',
                      available: financials.ratios.roa !== null
                    },
                    {
                      category: 'Profitability (Equity)',
                      name: 'Return on Equity (ROE)',
                      formula: '(Net Profit ÷ Total Equity) × 100',
                      val: financials.ratios.roe !== null ? `${fmtNumber(financials.ratios.roe, 2)}%` : 'N/A (No BS Data)',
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
                  ].map((r, i) => (
                    <div key={i} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col justify-between">
                      <div>
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                            {r.category}
                          </span>
                          <span className={`w-2 h-2 rounded-full ${r.available ? 'bg-emerald-500' : 'bg-amber-400'}`} />
                        </div>
                        <h3 className="text-base font-bold text-[#0A192F] mt-2.5">{r.name}</h3>
                        <div className={`text-2xl font-extrabold mt-1.5 ${r.available ? 'text-[#0A192F]' : 'text-slate-400 text-lg'}`}>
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
            )}

            {/* ==============================================================
                MODULE 4: INTERACTIVE DASHBOARD (RECHARTS)
               ============================================================== */}
            {activeTab === 'dashboard' && financials && (
              <div className="space-y-6">
                {/* Top KPI Summary Ribbon */}
                <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
                  <KpiCard
                    title="Total Revenue"
                    value={fmtCurrency(financials.totalRevenue, financials.unit)}
                    sub={`QoQ: ${financials.latestQoQGrowthPct >= 0 ? '+' : ''}${fmtNumber(financials.latestQoQGrowthPct, 2)}%`}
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
                    value={financials.isTelecom ? `₹${fmtNumber(financials.weightedArpu, 2)}` : `${fmtNumber(financials.netProfitMarginPct, 2)}%`}
                    sub={financials.isTelecom ? `Closing Subs: ${fmtCompactInt(financials.latestClosingSubscribers)}` : `Net Profit: ${fmtCurrency(financials.effectiveNetProfit, financials.unit)}`}
                    accent="navy"
                  />
                </div>

                {/* Row 1: Revenue vs Expenses & Profit Trend */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* Chart 1: Revenue vs Expenses & EBITDA */}
                  <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
                    <div className="mb-4">
                      <h3 className="text-sm font-bold text-[#0A192F]">Revenue vs. Total Costs & Operating Profit / EBITDA</h3>
                      <p className="text-xs text-slate-500">Periodic comparison across fiscal quarters ({financials.unit})</p>
                    </div>
                    <div className="h-72 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <ComposedChart data={financials.periodSeries} margin={{ top: 10, right: 16, left: 0, bottom: 5 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                          <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#475569' }} />
                          <YAxis tick={{ fontSize: 11, fill: '#475569' }} />
                          <Tooltip contentStyle={{ borderRadius: '10px', borderColor: '#CBD5E1', fontSize: '12px' }} />
                          <Legend wrapperStyle={{ fontSize: '12px' }} />
                          <Bar dataKey="revenue" name={`Revenue (${financials.unit})`} fill="#0A192F" radius={[4, 4, 0, 0]} />
                          <Bar dataKey="opex" name={`OpEx (${financials.unit})`} fill="#F59E0B" radius={[4, 4, 0, 0]} />
                          <Line type="monotone" dataKey="ebitda" name={`EBITDA / Op Profit (${financials.unit})`} stroke="#10B981" strokeWidth={3} dot={{ r: 3 }} />
                        </ComposedChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  {/* Chart 2: Periodic Profit & Weighted Margin Trend */}
                  <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
                    <div className="mb-4">
                      <h3 className="text-sm font-bold text-[#0A192F]">Periodic Profit & Weighted Margin Trend</h3>
                      <p className="text-xs text-slate-500">Operating/Net Profit ({financials.unit}) vs. Weighted Margin (%)</p>
                    </div>
                    <div className="h-72 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <ComposedChart data={financials.periodSeries} margin={{ top: 10, right: 16, left: 0, bottom: 5 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                          <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#475569' }} />
                          <YAxis yAxisId="left" tick={{ fontSize: 11, fill: '#475569' }} />
                          <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 11, fill: '#2563EB' }} unit="%" />
                          <Tooltip contentStyle={{ borderRadius: '10px', borderColor: '#CBD5E1', fontSize: '12px' }} />
                          <Legend wrapperStyle={{ fontSize: '12px' }} />
                          <Area yAxisId="left" type="monotone" dataKey="netProfit" name={`Profit (${financials.unit})`} fill="#DBEAFE" stroke="#2563EB" strokeWidth={2} />
                          <Line yAxisId="right" type="monotone" dataKey="weightedEbitdaMargin" name="Weighted Margin (%)" stroke="#0A192F" strokeWidth={2.5} dot={{ r: 3 }} />
                        </ComposedChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                </div>

                {/* Row 2: Revenue Growth Chart & Expense Distribution Pie */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  {/* Chart 3: Period-over-Period Revenue Growth */}
                  <div className="lg:col-span-2 bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
                    <div className="mb-4">
                      <h3 className="text-sm font-bold text-[#0A192F]">Period-over-Period Revenue Growth Rate (%)</h3>
                      <p className="text-xs text-slate-500">Sequential growth momentum across reporting periods</p>
                    </div>
                    <div className="h-72 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={financials.periodSeries.filter(d => d.revGrowthPct !== null)} margin={{ top: 10, right: 16, left: 0, bottom: 5 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                          <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#475569' }} />
                          <YAxis tick={{ fontSize: 11, fill: '#475569' }} unit="%" />
                          <Tooltip contentStyle={{ borderRadius: '10px', borderColor: '#CBD5E1', fontSize: '12px' }} formatter={(v) => [`${v}%`, 'QoQ Growth']} />
                          <ReferenceLine y={0} stroke="#64748B" />
                          <Bar dataKey="revGrowthPct" name="Revenue Growth (%)" radius={[4, 4, 0, 0]}>
                            {financials.periodSeries.filter(d => d.revGrowthPct !== null).map((entry, index) => (
                              <Cell key={`cell-${index}`} fill={entry.revGrowthPct >= 0 ? '#10B981' : '#EF4444'} />
                            ))}
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  {/* Chart 4: Expense Distribution Pie Chart */}
                  <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
                    <div className="mb-4">
                      <h3 className="text-sm font-bold text-[#0A192F]">Total Cost & Expense Distribution</h3>
                      <p className="text-xs text-slate-500">Share of direct, fixed, and acquisition costs ({financials.unit})</p>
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
                          <Tooltip formatter={(val) => fmtCurrency(val, financials.unit)} contentStyle={{ borderRadius: '10px', fontSize: '12px' }} />
                          <Legend wrapperStyle={{ fontSize: '11px' }} />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                </div>

                {/* Row 3: Year-Wise Performance Comparison & Segment/Circle Ranking */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* Chart 5: Year-wise Financial Performance Comparison */}
                  <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
                    <div className="flex items-center justify-between mb-4">
                      <div>
                        <h3 className="text-sm font-bold text-[#0A192F]">Year-Wise Financial Performance Comparison</h3>
                        <p className="text-xs text-slate-500">Aggregated Revenue, Costs & EBITDA by Fiscal Year ({financials.unit})</p>
                      </div>
                      {datasetContainsHalfYear && (
                        <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-amber-100 text-amber-800">
                          Note: H1 = 6 Mos
                        </span>
                      )}
                    </div>
                    <div className="h-72 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={financials.yearSeries} margin={{ top: 10, right: 16, left: 0, bottom: 5 }}>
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

                  {/* Chart 6: Multi-Dimensional Performance Explorer (Circle / Plan / Segment / Network) */}
                  <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                      <div>
                        <h3 className="text-sm font-bold text-[#0A192F]">Dimensional Contribution Ranking</h3>
                        <p className="text-xs text-slate-500">Switch dimension and KPI metric dynamically</p>
                      </div>
                      <div className="flex items-center gap-2">
                        {financials.isTelecom && (
                          <select
                            value={breakdownDim}
                            onChange={e => setBreakdownDim(e.target.value)}
                            className="rounded-lg border border-slate-300 px-2 py-1 text-xs font-semibold text-[#0A192F]"
                          >
                            <option value="Circle">By Circle</option>
                            <option value="Plan">By Plan</option>
                            <option value="Segment">By Segment</option>
                            <option value="Network">By Network</option>
                          </select>
                        )}
                        <select
                          value={breakdownMetric}
                          onChange={e => setBreakdownMetric(e.target.value)}
                          className="rounded-lg border border-slate-300 px-2 py-1 text-xs font-semibold text-[#0A192F]"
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
                        <BarChart data={dimensionBreakdown.slice(0, 8)} layout="vertical" margin={{ top: 5, right: 20, left: 30, bottom: 5 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                          <XAxis type="number" tick={{ fontSize: 11, fill: '#475569' }} />
                          <YAxis type="category" dataKey="name" width={95} tick={{ fontSize: 11, fill: '#0A192F', fontWeight: 600 }} />
                          <Tooltip contentStyle={{ borderRadius: '10px', borderColor: '#CBD5E1', fontSize: '12px' }} />
                          <Bar dataKey={breakdownMetric} fill="#2563EB" radius={[0, 4, 4, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ==============================================================
                MODULE 5: AI FINANCIAL ANALYST (GEMINI GROUNDED Q&A)
               ============================================================== */}
            {activeTab === 'ai' && financials && (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Left Column: Preset MBA Questions & Grounding Guardrail Info */}
                <div className="space-y-4">
                  <div className="bg-[#0A192F] text-white rounded-2xl p-5 shadow-md">
                    <div className="flex items-center gap-2 text-blue-400 text-xs font-bold uppercase tracking-wider mb-1">
                      <Sparkles className="w-4 h-4" />
                      Gemini AI Financial Analyst
                    </div>
                    <h2 className="text-lg font-bold">Grounded Executive Q&A</h2>
                    <p className="text-xs text-slate-300 mt-1.5 leading-relaxed">
                      Every response is strictly grounded in your currently filtered dataset ({filteredData.length.toLocaleString()} rows) and explicitly separates <strong>Verified Dataset Metrics</strong> from <strong>AI Interpretations</strong>.
                    </p>
                  </div>

                  <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm space-y-2.5">
                    <div className="text-xs font-bold uppercase tracking-wider text-slate-500 px-1">
                      Core MBA Diagnostic Prompts
                    </div>
                    {[
                      "Why is the company's profitability decreasing?",
                      "Which expense category is increasing?",
                      "What are the major financial risks?",
                      "How is the company's liquidity position?",
                      "What actions can improve profitability?"
                    ].map((prompt, idx) => (
                      <button
                        key={idx}
                        disabled={aiLoading}
                        onClick={() => askGeminiAnalyst(prompt)}
                        className="w-full text-left p-3 rounded-xl border border-slate-200 hover:border-blue-500 hover:bg-blue-50/50 text-xs font-semibold text-[#0A192F] transition flex items-center justify-between gap-2 disabled:opacity-50"
                      >
                        <span>{prompt}</span>
                        <ArrowUpRight className="w-4 h-4 text-blue-600 shrink-0" />
                      </button>
                    ))}
                  </div>
                </div>

                {/* Right Column: Conversational Analyst Workspace */}
                <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 shadow-sm flex flex-col h-[620px]">
                  <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50/70 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Bot className="w-5 h-5 text-blue-600" />
                      <span className="text-sm font-bold text-[#0A192F]">Financial Intelligence Workspace</span>
                    </div>
                    <span className="text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                      Live Context: {fmtCurrency(financials.totalRevenue, financials.unit)} Rev
                    </span>
                  </div>

                  {/* Messages Feed */}
                  <div className="flex-1 overflow-y-auto p-5 space-y-4">
                    {aiMessages.length === 0 ? (
                      <div className="h-full flex flex-col items-center justify-center text-center max-w-md mx-auto text-slate-500">
                        <Bot className="w-12 h-12 text-blue-600/80 mb-3" />
                        <h3 className="text-sm font-bold text-[#0A192F]">Ask a Financial Question About Your Dataset</h3>
                        <p className="text-xs mt-1">
                          Select any of the 5 diagnostic prompts on the left or type your own question below (e.g., comparing 5G vs 4G margins or circle-level churn).
                        </p>
                      </div>
                    ) : (
                      aiMessages.map((m, idx) => (
                        <div key={idx} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                          <div className={`max-w-[88%] rounded-2xl px-4 py-3 text-xs leading-relaxed ${
                            m.role === 'user'
                              ? 'bg-[#0A192F] text-white font-medium'
                              : 'bg-slate-50 border border-slate-200 text-slate-800'
                          }`}>
                            {m.role === 'assistant' && (
                              <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-blue-700 mb-2 pb-1.5 border-b border-slate-200">
                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                                Grounded in Verified Dataset Metrics + Gemini Interpretation
                              </div>
                            )}
                            <div className="whitespace-pre-wrap">{m.text}</div>
                          </div>
                        </div>
                      ))
                    )}
                    {aiLoading && (
                      <div className="flex items-center gap-2 text-xs text-blue-700 font-semibold animate-pulse">
                        <RefreshCw className="w-4 h-4 animate-spin" />
                        Analyzing verified dataset metrics with Gemini AI...
                      </div>
                    )}
                  </div>

                  {/* Input Form */}
                  <form
                    onSubmit={(e) => { e.preventDefault(); askGeminiAnalyst(); }}
                    className="p-3.5 border-t border-slate-200 bg-slate-50 flex items-center gap-2"
                  >
                    <input
                      type="text"
                      value={aiInput}
                      onChange={e => setAiInput(e.target.value)}
                      placeholder="Ask about profitability drivers, cost inflation, circle performance, or liquidity..."
                      className="flex-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs focus:border-blue-600 focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={aiLoading || !aiInput.trim()}
                      className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-bold transition shadow-sm"
                    >
                      Analyze
                    </button>
                  </form>
                </div>
              </div>
            )}

            {/* ==============================================================
                MODULE 6: FINANCIAL FORECASTING (OLS + SEASONAL)
               ============================================================== */}
            {activeTab === 'forecast' && financials && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-xl font-bold text-[#0A192F]">Module 6: Statistical Financial Forecasting (Next 3 Periods)</h2>
                  <p className="text-sm text-slate-600">
                    Projects Revenue and Operating Expenses 3 periods forward using Ordinary Least Squares (OLS) linear trend adjusted for quarterly seasonality.
                  </p>
                </div>

                {!forecastData ? (
                  <div className="bg-white p-6 rounded-2xl border border-amber-200 text-xs text-amber-900">
                    At least 2 chronological periods are required to compute statistical trend projections. Broaden your Fiscal Year/Quarter filter to enable forecasting.
                  </div>
                ) : (
                  <>
                    {/* Documented Methodology & Model Fit Cards */}
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                      <div className="bg-[#0A192F] text-white p-5 rounded-2xl shadow-sm">
                        <div className="text-[11px] font-bold uppercase tracking-wider text-blue-400">Documented Statistical Method</div>
                        <h3 className="text-base font-bold mt-1">OLS Trend + Seasonal Index</h3>
                        <p className="text-xs text-slate-300 mt-2 font-mono bg-[#0F2342] p-2.5 rounded-lg border border-slate-800">
                          Ŷ_t = (a + b·t) × S_q ± 1.96·SE
                        </p>
                        <p className="text-[11px] text-slate-400 mt-2">
                          Combines least-squares slope (b) across {financials.periodSeries.length} actual periods with quarter-of-year seasonal multipliers (S_q) and 95% prediction intervals.
                        </p>
                      </div>

                      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
                        <div className="text-xs font-bold uppercase text-slate-500">Revenue Trend Parameters</div>
                        <div className="text-xl font-extrabold text-[#0A192F] mt-1">
                          Slope: {forecastData.revForecast.slope >= 0 ? '+' : ''}{fmtNumber(forecastData.revForecast.slope)} {financials.unit}/period
                        </div>
                        <div className="mt-3 space-y-1 text-xs text-slate-600">
                          <div>Intercept (a): <strong>{fmtNumber(forecastData.revForecast.intercept)} {financials.unit}</strong></div>
                          <div>Goodness of Fit (R²): <strong className="text-emerald-700">{(forecastData.revForecast.rSquared * 100).toFixed(2)}%</strong></div>
                          <div>Residual Std. Error: <strong>±{fmtNumber(forecastData.revForecast.stdError)} {financials.unit}</strong></div>
                        </div>
                      </div>

                      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
                        <div className="text-xs font-bold uppercase text-slate-500">OpEx Trend Parameters</div>
                        <div className="text-xl font-extrabold text-[#0A192F] mt-1">
                          Slope: {forecastData.opexForecast.slope >= 0 ? '+' : ''}{fmtNumber(forecastData.opexForecast.slope)} {financials.unit}/period
                        </div>
                        <div className="mt-3 space-y-1 text-xs text-slate-600">
                          <div>Intercept (a): <strong>{fmtNumber(forecastData.opexForecast.intercept)} {financials.unit}</strong></div>
                          <div>Goodness of Fit (R²): <strong className="text-blue-700">{(forecastData.opexForecast.rSquared * 100).toFixed(2)}%</strong></div>
                          <div>Residual Std. Error: <strong>±{fmtNumber(forecastData.opexForecast.stdError)} {financials.unit}</strong></div>
                        </div>
                      </div>
                    </div>

                    {/* Actual vs Predicted Chart */}
                    <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                        <div>
                          <h3 className="text-sm font-bold text-[#0A192F]">Actual Historical vs. Forecasted Revenue & OpEx ({financials.unit})</h3>
                          <p className="text-xs text-slate-500">Solid lines denote verified historical data; dashed lines denote statistical out-of-sample projections</p>
                        </div>
                        <div className="flex items-center gap-3 text-xs">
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
                          <LineChart data={forecastData.combinedChart} margin={{ top: 10, right: 20, left: 0, bottom: 5 }}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                            <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#475569' }} />
                            <YAxis tick={{ fontSize: 11, fill: '#475569' }} />
                            <Tooltip contentStyle={{ borderRadius: '10px', borderColor: '#CBD5E1', fontSize: '12px' }} />
                            <Legend wrapperStyle={{ fontSize: '12px' }} />
                            <Line type="monotone" dataKey="actualRevenue" name={`Actual Revenue (${financials.unit})`} stroke="#0A192F" strokeWidth={3} dot={{ r: 3 }} connectNulls={false} />
                            <Line type="monotone" dataKey="predictedRevenue" name={`Forecasted Revenue (${financials.unit})`} stroke="#D97706" strokeWidth={3} strokeDasharray="6 4" dot={{ r: 4 }} />
                            <Line type="monotone" dataKey="actualOpex" name={`Actual OpEx (${financials.unit})`} stroke="#2563EB" strokeWidth={2.5} dot={{ r: 3 }} connectNulls={false} />
                            <Line type="monotone" dataKey="predictedOpex" name={`Forecasted OpEx (${financials.unit})`} stroke="#10B981" strokeWidth={2.5} strokeDasharray="6 4" dot={{ r: 4 }} />
                          </LineChart>
                        </ResponsiveContainer>
                      </div>
                    </div>

                    {/* Forecast Schedule Table */}
                    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                      <div className="px-5 py-4 border-b border-slate-200 bg-amber-50/60 flex items-center justify-between">
                        <h3 className="text-sm font-bold text-[#0A192F]">3-Period Out-of-Sample Forecast Schedule (Clearly Separated from Actuals)</h3>
                        <span className="text-xs font-semibold text-amber-800">95% Prediction Confidence Bounds</span>
                      </div>
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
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
                              <tr key={row.period} className="hover:bg-amber-50/30">
                                <td className="px-4 py-2.5 font-bold text-amber-800">{row.period} (Projected)</td>
                                <td className="px-4 py-2.5 text-right font-bold text-[#0A192F]">{fmtNumber(row.predictedRev)}</td>
                                <td className="px-4 py-2.5 text-right text-slate-500">{fmtNumber(row.lower95)}</td>
                                <td className="px-4 py-2.5 text-right text-slate-500">{fmtNumber(row.upper95)}</td>
                                <td className="px-4 py-2.5 text-right font-semibold text-blue-700">{fmtNumber(row.predictedOpex)}</td>
                                <td className="px-4 py-2.5 text-right font-bold text-emerald-700">{fmtNumber(row.projectedOperatingProfit)}</td>
                                <td className="px-4 py-2.5 text-right font-semibold">{row.projectedMarginPct.toFixed(2)}%</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </>
                )}
              </div>
            )}

            {/* ==============================================================
                MODULE 7: EXECUTIVE REPORT GENERATION & EXPORT (PDF / EXCEL)
               ============================================================== */}
            {activeTab === 'report' && financials && executiveInsights && (
              <div className="space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h2 className="text-xl font-bold text-[#0A192F]">Module 7: Executive Management Report & Export</h2>
                    <p className="text-sm text-slate-600">
                      Boardroom-ready financial summary, evidence-backed observations, risk watch-outs, and strategic action items.
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <button
                      onClick={handleExportExcel}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm transition"
                    >
                      <FileSpreadsheet className="w-4 h-4" />
                      Download Excel (.XLSX)
                    </button>
                    <button
                      onClick={handleExportPDF}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0A192F] hover:bg-blue-950 text-white text-xs font-bold shadow-sm transition"
                    >
                      <Download className="w-4 h-4" />
                      Download PDF Report
                    </button>
                  </div>
                </div>

                {/* Printable / Boardroom Report Card */}
                <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                  {/* Report Masthead */}
                  <div className="bg-[#0A192F] text-white p-6">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <div className="text-xs font-bold uppercase tracking-wider text-blue-400">Executive Financial & Operating Review</div>
                        <h3 className="text-xl font-bold mt-1">{datasetName}</h3>
                      </div>
                      <div className="text-right text-xs text-slate-300">
                        <div>Records Analyzed: <strong className="text-white">{filteredData.length.toLocaleString()}</strong></div>
                        <div>Fiscal Scope: <strong className="text-white">{filters.fiscalYear === 'ALL' ? filterOptions.fiscalYears.join(', ') : filters.fiscalYear}</strong></div>
                      </div>
                    </div>
                  </div>

                  <div className="p-6 space-y-6">
                    {/* Executive Performance Narrative */}
                    <div className="bg-slate-50 rounded-xl p-4 border border-slate-200">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-[#0A192F] mb-2">1. Financial Performance Summary</h4>
                      <p className="text-xs text-slate-700 leading-relaxed">
                        Across the selected filter scope ({filteredData.length.toLocaleString()} records), cumulative Revenue reached{' '}
                        <strong>{fmtCurrency(financials.totalRevenue, financials.unit)}</strong>, generating Gross Profit of{' '}
                        <strong>{fmtCurrency(financials.grossProfit, financials.unit)}</strong> ({fmtNumber(financials.grossMarginPct, 2)}% Gross Margin) and Operating Profit / EBITDA of{' '}
                        <strong>{fmtCurrency(financials.operatingProfit, financials.unit)}</strong> ({fmtNumber(financials.weightedOperatingMarginPct, 2)}% Weighted Margin).
                        Total Operating Expenses stood at <strong>{fmtCurrency(financials.totalOpex, financials.unit)}</strong>, while bottom-line Net Profit totaled{' '}
                        <strong>{fmtCurrency(financials.effectiveNetProfit, financials.unit)}</strong> ({fmtNumber(financials.netProfitMarginPct, 2)}% Net Margin).
                      </p>
                    </div>

                    {/* 3 Positive Observations & 3 Risks Grid */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                      <div className="space-y-3">
                        <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-700 flex items-center gap-1.5">
                          <CheckCircle2 className="w-4 h-4" />
                          2. Three Strongest Positive Observations
                        </h4>
                        {executiveInsights.positives.map((item, idx) => (
                          <div key={idx} className="p-4 rounded-xl bg-emerald-50/50 border border-emerald-200/80">
                            <div className="text-xs font-bold text-[#0A192F]">{idx + 1}. {item.title}</div>
                            <div className="text-xs font-semibold text-emerald-700 mt-0.5">{item.metric}</div>
                            <p className="text-xs text-slate-600 mt-1">{item.detail}</p>
                          </div>
                        ))}
                      </div>

                      <div className="space-y-3">
                        <h4 className="text-xs font-bold uppercase tracking-wider text-amber-700 flex items-center gap-1.5">
                          <AlertTriangle className="w-4 h-4" />
                          3. Three Key Financial Risks & Watch-Outs
                        </h4>
                        {executiveInsights.risks.map((item, idx) => (
                          <div key={idx} className="p-4 rounded-xl bg-amber-50/50 border border-amber-200/80">
                            <div className="text-xs font-bold text-[#0A192F]">{idx + 1}. {item.title}</div>
                            <div className="text-xs font-semibold text-amber-800 mt-0.5">{item.metric}</div>
                            <p className="text-xs text-slate-600 mt-1">{item.detail}</p>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* 3 Management Recommendations */}
                    <div>
                      <h4 className="text-xs font-bold uppercase tracking-wider text-blue-700 mb-3">
                        4. Actionable Management Recommendations (Linked to Measured Drivers)
                      </h4>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        {executiveInsights.recommendations.map((rec, idx) => (
                          <div key={idx} className="p-4 rounded-xl bg-blue-50/40 border border-blue-200">
                            <div className="text-xs font-bold text-[#0A192F]">Action {idx + 1}: {rec.action}</div>
                            <p className="text-xs text-slate-600 mt-1.5">{rec.rationale}</p>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Educational & Data Scope Disclaimer */}
                    <div className="text-[11px] text-slate-500 border-t border-slate-200 pt-3 flex items-start gap-2">
                      <Info className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                      <span>
                        <strong>Methodological & Case-Study Note:</strong> All figures above are computed strictly from the active uploaded dataset without synthetic fabrication. Where FY27 H1 is included, note that it represents a 6-month half-year reporting period and should not be compared unadjusted against 12-month full fiscal years.
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}

// ============================================================================
// REUSABLE KPI CARD COMPONENT
// ============================================================================
function KpiCard({ title, value, sub, trend, accent = 'navy' }) {
  const accentBar = {
    navy: 'bg-[#0A192F]',
    blue: 'bg-blue-600',
    emerald: 'bg-emerald-600',
    amber: 'bg-amber-500',
    slate: 'bg-slate-600'
  }[accent] || 'bg-[#0A192F]';

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm relative overflow-hidden flex flex-col justify-between">
      <div className={`h-1 w-full absolute top-0 left-0 ${accentBar}`} />
      <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mt-1">{title}</div>
      <div className="text-xl sm:text-2xl font-extrabold text-[#0A192F] my-1.5 tracking-tight">{value}</div>
      <div className="flex items-center gap-1 text-xs text-slate-600">
        {trend === 'up' && <ArrowUpRight className="w-3.5 h-3.5 text-emerald-600 shrink-0" />}
        {trend === 'down' && <ArrowDownRight className="w-3.5 h-3.5 text-red-600 shrink-0" />}
        <span className="truncate">{sub}</span>
      </div>
    </div>
  );
}