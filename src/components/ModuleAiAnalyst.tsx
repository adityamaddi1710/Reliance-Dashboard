import React from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Bot,
  CheckCircle2,
  RefreshCw,
  Sparkles
} from 'lucide-react';
import { AiChatMessage, ComputedFinancials } from '../types/analytics';
import { fmtCurrency } from '../utils/analyticsEngine';

interface ModuleAiAnalystProps {
  financials: ComputedFinancials;
  recordCount: number;
  aiMessages: AiChatMessage[];
  aiInput: string;
  onAiInputChange: (val: string) => void;
  aiLoading: boolean;
  onAskQuestion: (questionText?: string) => void;
}

const PRESET_PROMPTS = [
  "Why is the company's profitability decreasing?",
  'Which expense category is increasing?',
  'What are the major financial risks?',
  "How is the company's liquidity position?",
  'What actions can improve profitability?'
];

export const ModuleAiAnalyst: React.FC<ModuleAiAnalystProps> = ({
  financials,
  recordCount,
  aiMessages,
  aiInput,
  onAiInputChange,
  aiLoading,
  onAskQuestion
}) => {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <div className="space-y-4">
        <div className="bg-[#0A192F] text-white rounded-xl p-5 border border-slate-800">
          <div className="flex items-center gap-2 text-blue-300 text-xs font-semibold mb-1">
            <Sparkles className="w-4 h-4 shrink-0" />
            <span>AI Financial Analyst</span>
          </div>
          <h2 className="text-lg font-bold">Grounded Executive Q&amp;A</h2>
          <p className="text-xs text-slate-300 mt-1.5 leading-relaxed">
            Every response is grounded in your currently filtered dataset (
            <span className="tabular-nums font-medium">{recordCount.toLocaleString()}</span> rows) and explicitly separates{' '}
            <strong>Verified Dataset Metrics</strong> from <strong>AI Interpretations</strong>.
          </p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-2.5">
          <div className="text-xs font-bold text-slate-500 px-1">
            Core MBA Diagnostic Prompts
          </div>
          {PRESET_PROMPTS.map(prompt => (
            <button
              key={prompt}
              type="button"
              disabled={aiLoading}
              onClick={() => onAskQuestion(prompt)}
              className="w-full text-left p-3 rounded-lg border border-slate-200 hover:border-blue-500 hover:bg-blue-50/50 text-xs font-semibold text-[#0A192F] transition-colors flex items-center justify-between gap-2 disabled:opacity-50"
            >
              <span>{prompt}</span>
              <ArrowUpRight className="w-4 h-4 text-blue-600 shrink-0" />
            </button>
          ))}
        </div>
      </div>

      <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 flex flex-col h-[620px]">
        <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50/70 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Bot className="w-5 h-5 text-blue-600 shrink-0" />
            <span className="text-sm font-bold text-[#0A192F]">
              Financial Intelligence Workspace
            </span>
          </div>
          <span className="text-xs text-slate-600 tabular-nums">
            Filtered Scope: <strong className="text-slate-900">{fmtCurrency(financials.totalRevenue, financials.unit)}</strong> Rev
          </span>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {aiMessages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center max-w-md mx-auto text-slate-500">
              <Bot className="w-12 h-12 text-blue-600/80 mb-3" />
              <h3 className="text-sm font-bold text-[#0A192F]">
                Ask a Financial Question About Your Dataset
              </h3>
              <p className="text-xs mt-1 leading-relaxed">
                Select any of the 5 diagnostic prompts on the left or type your own question below (e.g., comparing 5G vs 4G margins or circle-level churn).
              </p>
            </div>
          ) : (
            aiMessages.map((m, idx) => (
              <div key={idx} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`max-w-[88%] rounded-xl px-4 py-3 text-xs leading-relaxed ${
                    m.role === 'user'
                      ? 'bg-[#0A192F] text-white font-medium'
                      : m.isError
                      ? 'bg-red-50 border border-red-200 text-red-800'
                      : 'bg-slate-50 border border-slate-200 text-slate-800'
                  }`}
                >
                  {m.role === 'assistant' && !m.isError && (
                    <div className="flex items-center gap-1.5 text-[11px] font-bold text-blue-700 mb-2 pb-1.5 border-b border-slate-200">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <span>Grounded in Verified Dataset Metrics + AI Interpretation</span>
                    </div>
                  )}
                  {m.role === 'assistant' && m.isError && (
                    <div className="flex items-center gap-1.5 text-[11px] font-bold text-red-700 mb-1.5">
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                      <span>Analysis Request Error</span>
                    </div>
                  )}
                  <div className="whitespace-pre-wrap">{m.text}</div>
                </div>
              </div>
            ))
          )}
          {aiLoading && (
            <div className="flex items-center gap-2 text-xs text-blue-700 font-semibold">
              <RefreshCw className="w-4 h-4 animate-spin shrink-0" />
              <span>Analyzing verified dataset metrics...</span>
            </div>
          )}
        </div>

        <form
          onSubmit={e => {
            e.preventDefault();
            onAskQuestion();
          }}
          className="p-3.5 border-t border-slate-200 bg-slate-50 flex items-center gap-2"
        >
          <input
            type="text"
            value={aiInput}
            onChange={e => onAiInputChange(e.target.value)}
            placeholder="Ask about profitability drivers, cost inflation, circle performance, or liquidity..."
            className="flex-1 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs focus:border-blue-600 focus:outline-none"
          />
          <button
            type="submit"
            disabled={aiLoading || !aiInput.trim()}
            className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-bold transition-colors whitespace-nowrap shrink-0"
          >
            Analyze
          </button>
        </form>
      </div>
    </div>
  );
};
