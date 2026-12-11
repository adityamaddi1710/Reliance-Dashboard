import React from 'react';
import { ArrowDownRight, ArrowUpRight } from 'lucide-react';

interface KpiCardProps {
  title: string;
  value: string;
  sub: string;
  trend?: 'up' | 'down' | 'neutral';
  accent?: 'navy' | 'blue' | 'emerald' | 'amber' | 'slate';
}

export const KpiCard: React.FC<KpiCardProps> = ({
  title,
  value,
  sub,
  trend,
  accent = 'navy'
}) => {
  const accentLine: Record<NonNullable<KpiCardProps['accent']>, string> = {
    navy: 'bg-[#0A192F]',
    blue: 'bg-blue-600',
    emerald: 'bg-emerald-600',
    amber: 'bg-amber-500',
    slate: 'bg-slate-500'
  };

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-4 relative overflow-hidden flex flex-col justify-between">
      <div className={`h-0.5 w-full absolute top-0 left-0 ${accentLine[accent]}`} />
      <div className="text-xs font-semibold text-slate-500 mt-0.5">{title}</div>
      <div className="text-xl sm:text-2xl font-bold text-[#0A192F] my-1.5 tracking-tight tabular-nums font-display">
        {value}
      </div>
      <div className="flex items-center gap-1 text-xs text-slate-600 tabular-nums">
        {trend === 'up' && <ArrowUpRight className="w-3.5 h-3.5 text-emerald-600 shrink-0" />}
        {trend === 'down' && <ArrowDownRight className="w-3.5 h-3.5 text-red-600 shrink-0" />}
        <span className="truncate">{sub}</span>
      </div>
    </div>
  );
};
