import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  FileSpreadsheet,
  Search
} from 'lucide-react';
import { DataRow, DatasetAudit } from '../types/analytics';

interface ModuleUploadProps {
  audit: DatasetAudit;
  filteredData: DataRow[];
  uploadError: string;
  onFileUpload: (file: File) => void;
  tableSearch: string;
  onTableSearchChange: (val: string) => void;
  tablePage: number;
  onTablePageChange: (page: number) => void;
}

export const ModuleUpload: React.FC<ModuleUploadProps> = ({
  audit,
  filteredData,
  uploadError,
  onFileUpload,
  tableSearch,
  onTableSearchChange,
  tablePage,
  onTablePageChange
}) => {
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const rowsPerPage = 15;

  const searchedRows = useMemo(() => {
    if (!tableSearch.trim()) return filteredData;
    const q = tableSearch.toLowerCase();
    return filteredData.filter(row =>
      Object.values(row).some(v => String(v ?? '').toLowerCase().includes(q))
    );
  }, [filteredData, tableSearch]);

  const totalPages = Math.max(1, Math.ceil(searchedRows.length / rowsPerPage));
  const currentTableSlice = useMemo(() => {
    const start = (tablePage - 1) * rowsPerPage;
    return searchedRows.slice(start, start + rowsPerPage);
  }, [searchedRows, tablePage]);

  const totalMissing = useMemo(
    () => audit.columns.reduce((acc, c) => acc + c.missing, 0),
    [audit.columns]
  );
  const columnsWithNulls = useMemo(
    () => audit.columns.filter(c => c.missing > 0).length,
    [audit.columns]
  );

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-[#0A192F]">
          Module 1: Dataset Upload &amp; Data Quality Audit
        </h2>
        <p className="text-sm text-slate-600 mt-1">
          Upload CSV or Excel (.xlsx / .xls) financial datasets. Supports Reliance Jio telecom schema and standard Corporate P&amp;L / Balance Sheet statements.
        </p>
      </div>

      <div
        role="button"
        tabIndex={0}
        onKeyDown={e => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            fileInputRef.current?.click();
          }
        }}
        onDragOver={e => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={e => {
          e.preventDefault();
          setIsDragging(false);
          if (e.dataTransfer.files?.[0]) onFileUpload(e.dataTransfer.files[0]);
        }}
        onClick={() => fileInputRef.current?.click()}
        className={`cursor-pointer rounded-xl border-2 border-dashed p-8 text-center transition-colors focus-visible:outline-2 focus-visible:outline-blue-600 ${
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
          onChange={e => {
            if (e.target.files?.[0]) {
              onFileUpload(e.target.files[0]);
              e.target.value = '';
            }
          }}
        />
        <div className="w-12 h-12 rounded-xl bg-[#0A192F] text-white flex items-center justify-center mx-auto mb-3">
          <FileSpreadsheet className="w-6 h-6" />
        </div>
        <div className="text-base font-bold text-[#0A192F]">
          Click to upload or drag &amp; drop your financial file here
        </div>
        <p className="text-xs text-slate-500 mt-1">
          Accepted formats: <span className="font-semibold text-slate-700">.CSV, .XLSX, .XLS</span> (e.g., Reliance_Jio_Corrected_Data_FY24_FY27.csv)
        </p>
        {uploadError && (
          <div className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-red-50 border border-red-200 text-xs font-semibold text-red-700">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{uploadError}</span>
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200">
          <div className="text-xs font-semibold text-slate-500">Total Records</div>
          <div className="text-2xl font-bold text-[#0A192F] mt-1 tabular-nums">
            {audit.rowCount.toLocaleString()}
          </div>
          <div className="text-xs text-emerald-700 font-medium mt-1 flex items-center gap-1 tabular-nums">
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" /> {audit.colCount} Columns Detected
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200">
          <div className="text-xs font-semibold text-slate-500">Missing / Null Cells</div>
          <div className="text-2xl font-bold text-[#0A192F] mt-1 tabular-nums">
            {totalMissing.toLocaleString()}
          </div>
          <div className="text-xs text-slate-500 mt-1 tabular-nums">
            {columnsWithNulls} columns with nulls
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200">
          <div className="text-xs font-semibold text-slate-500">Duplicate Row IDs</div>
          <div
            className={`text-2xl font-bold mt-1 tabular-nums ${
              audit.duplicateRowIds > 0 ? 'text-amber-600' : 'text-emerald-700'
            }`}
          >
            {audit.duplicateRowIds}
          </div>
          <div className="text-xs text-slate-500 mt-1">Primary key uniqueness check</div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200">
          <div className="text-xs font-semibold text-slate-500">Zero-Revenue Rows</div>
          <div className="text-2xl font-bold text-[#0A192F] mt-1 tabular-nums">
            {audit.zeroRevenueRows}
          </div>
          <div className="text-xs text-slate-500 mt-1">Division-by-zero protected</div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200">
          <div className="text-xs font-semibold text-slate-500">Date Parse Errors</div>
          <div
            className={`text-2xl font-bold mt-1 tabular-nums ${
              audit.invalidDateRows > 0 ? 'text-red-600' : 'text-emerald-700'
            }`}
          >
            {audit.invalidDateRows}
          </div>
          <div className="text-xs text-slate-500 mt-1">DD-MM-YYYY &amp; ISO verified</div>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 bg-slate-50/70 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-[#0A192F]">
            Schema Type &amp; Column Missing-Value Audit
          </h3>
          <span className="text-xs text-slate-500">
            Auto-detected schema: <strong className="text-slate-700">{audit.schemaType === 'telecom' ? 'Telecom' : 'Corporate P&L / BS'}</strong>
          </span>
        </div>
        <div className="overflow-x-auto max-h-64">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#0A192F] text-white sticky top-0">
              <tr>
                <th className="px-4 py-2.5 font-semibold">Column Name</th>
                <th className="px-4 py-2.5 font-semibold">Inferred Data Type</th>
                <th className="px-4 py-2.5 font-semibold text-right">Missing Values</th>
                <th className="px-4 py-2.5 font-semibold text-right">Completeness</th>
                <th className="px-4 py-2.5 font-semibold">Sample Value</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {audit.columns.map(col => {
                const completeness =
                  audit.rowCount > 0 ? ((audit.rowCount - col.missing) / audit.rowCount) * 100 : 100;
                return (
                  <tr key={col.name} className="hover:bg-slate-50 h-9">
                    <td className="px-4 py-2 font-mono font-semibold text-[#0A192F]">{col.name}</td>
                    <td className="px-4 py-2 text-slate-700 capitalize">{col.inferredType}</td>
                    <td className="px-4 py-2 text-right font-mono tabular-nums">{col.missing}</td>
                    <td className="px-4 py-2 text-right font-mono tabular-nums">
                      <span
                        className={
                          completeness === 100 ? 'text-emerald-700 font-semibold' : 'text-amber-600 font-semibold'
                        }
                      >
                        {completeness.toFixed(1)}%
                      </span>
                    </td>
                    <td className="px-4 py-2 text-slate-600 truncate max-w-xs">
                      {String(col.sampleValue ?? '')}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-[#0A192F]">Dataset Preview Table (Filtered View)</h3>
            <p className="text-xs text-slate-500 tabular-nums">
              Showing {searchedRows.length === 0 ? 0 : (tablePage - 1) * rowsPerPage + 1}–
              {Math.min(tablePage * rowsPerPage, searchedRows.length)} of {searchedRows.length.toLocaleString()} records
            </p>
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={tableSearch}
              onChange={e => {
                onTableSearchChange(e.target.value);
                onTablePageChange(1);
              }}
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
                  <th key={c.name} className="px-3.5 py-2.5 font-bold">
                    {c.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {currentTableSlice.map((row, rIdx) => (
                <tr key={String(row.Row_ID ?? rIdx)} className="hover:bg-blue-50/40 h-9">
                  {audit.columns.map(c => (
                    <td key={c.name} className="px-3.5 py-2 text-slate-700 tabular-nums">
                      {typeof row[c.name] === 'number'
                        ? (row[c.name] as number).toLocaleString('en-IN')
                        : String(row[c.name] ?? '')}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="px-5 py-3 border-t border-slate-200 bg-slate-50 flex items-center justify-between text-xs">
          <span className="text-slate-600 tabular-nums">
            Page {tablePage} of {totalPages}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={tablePage <= 1}
              onClick={() => onTablePageChange(Math.max(1, tablePage - 1))}
              className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white disabled:opacity-40 hover:bg-slate-100 flex items-center gap-1 font-medium whitespace-nowrap shrink-0"
            >
              <ChevronLeft className="w-3.5 h-3.5" /> Prev
            </button>
            <button
              type="button"
              disabled={tablePage >= totalPages}
              onClick={() => onTablePageChange(Math.min(totalPages, tablePage + 1))}
              className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white disabled:opacity-40 hover:bg-slate-100 flex items-center gap-1 font-medium whitespace-nowrap shrink-0"
            >
              Next <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
