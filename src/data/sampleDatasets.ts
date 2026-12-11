import { DataRow } from '../types/analytics';

export const generateJioSampleDataset = (): DataRow[] => {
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

  const rows: DataRow[] = [];
  let rowId = 1;
  const subTracker: Record<string, number> = {};

  periods.forEach((p, pIdx) => {
    circles.forEach((c, cIdx) => {
      plans.forEach((pl, plIdx) => {
        const key = `${c.name}_${pl.plan}`;
        const wave = Math.sin(pIdx * 0.7 + cIdx * 1.1 + plIdx * 0.5);
        const opening =
          subTracker[key] ||
          Math.round(pl.baseSubs * c.weight * (pl.network === '5G' || pl.network === 'FWA 5G' ? 0.65 : 1.0));

        const growthBoost =
          pl.network === '5G' || pl.network === 'FWA 5G'
            ? 1 + pIdx * 0.045
            : pl.plan === 'Mobile 4G Entry'
            ? 0.85
            : 1.0;
        const grossAdds = Math.round(opening * (0.052 + 0.008 * wave) * growthBoost);
        const churnRate = (pl.plan === 'Mobile 4G Entry' ? 0.036 : 0.021) * c.churnAdj * (1 + 0.05 * wave);
        const churned = Math.round(opening * churnRate);
        const migrationNet =
          pl.plan === 'Mobile 4G Entry'
            ? -Math.round(opening * 0.014)
            : pl.plan === 'Mobile 5G'
            ? Math.round(opening * 0.018)
            : Math.round(opening * 0.002);

        const netAdds = grossAdds - churned + migrationNet;
        const closing = Math.max(50000, opening + netAdds);
        subTracker[key] = closing;
        const avgSubs = Math.round((opening + closing) / 2);

        const tariffChangePct = pIdx === 5 ? 12.5 : pIdx === 10 ? 4.2 : Number((0.4 * wave).toFixed(2));
        const arpu = Number((pl.baseArpu * c.arpuAdj * p.mult * (1 + 0.02 * wave)).toFixed(2));
        const subMonths = Number(((avgSubs * (p.days / 30.4167)) / 10000000).toFixed(4));
        const arpuXSubMonths = Number((arpu * subMonths).toFixed(2));
        const revenueCr = arpuXSubMonths;

        const festiveBoost = p.fq === 'Q3' ? 1.18 : 1.0;
        const varCostCr = Number((revenueCr * pl.varRatio * (1 + 0.04 * wave)).toFixed(2));
        const mktSpendCr = Number(
          (revenueCr * pl.mktRatio * festiveBoost * (c.churnAdj > 1.1 ? 1.25 : 1.0)).toFixed(2)
        );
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

export const generateCorporateSampleDataset = (): DataRow[] => {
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
