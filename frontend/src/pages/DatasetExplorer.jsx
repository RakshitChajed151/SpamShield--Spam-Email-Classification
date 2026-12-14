import { useEffect, useState } from 'react';
import {
  Search,
  Download,
  ChevronLeft,
  ChevronRight,
  Database,
  Filter,
  Loader2,
  Info,
} from 'lucide-react';
import { api } from '../api/client';
import DatasetMissingBanner from '../components/DatasetMissingBanner';

export default function DatasetExplorer({
  datasetSummary,
  onDownloadDataset,
  downloadingDataset,
  downloadError,
}) {
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [labelFilter, setLabelFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [pageSize] = useState(15);
  const [data, setData] = useState({ items: [], total: 0, page: 1, total_pages: 1 });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    if (!datasetSummary?.available) return;
    let active = true;
    async function fetchMessages() {
      setLoading(true);
      setError('');
      try {
        const res = await api.getDatasetMessages({
          search: debouncedSearch,
          label: labelFilter,
          page,
          pageSize,
        });
        if (active) setData(res);
      } catch (err) {
        if (active) setError(err.message);
      } finally {
        if (active) setLoading(false);
      }
    }
    fetchMessages();
    return () => {
      active = false;
    };
  }, [datasetSummary?.available, debouncedSearch, labelFilter, page, pageSize]);

  const available = Boolean(datasetSummary?.available);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Dataset Explorer</h2>
          <p className="text-sm text-slate-500">
            Browse, search, filter, and export the UCI SMS Spam Collection dataset
          </p>
        </div>

        {available && (
          <a
            href={api.getDatasetExportUrl({ search: debouncedSearch, label: labelFilter })}
            className="btn-secondary"
          >
            <Download className="w-4 h-4" />
            Export Filtered CSV
          </a>
        )}
      </div>

      {!available && (
        <DatasetMissingBanner
          onDownload={onDownloadDataset}
          downloading={downloadingDataset}
          error={downloadError}
        />
      )}

      {/* Dataset Information Section */}
      <div className="card-surface p-5">
        <div className="flex items-center gap-2 mb-3">
          <Info className="w-4 h-4 text-teal-600" />
          <h3 className="text-sm font-semibold text-slate-900">Dataset Information</h3>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
          <div className="p-3 rounded-lg bg-slate-50 border border-slate-100">
            <span className="text-slate-500 block">Dataset Source</span>
            <span className="font-semibold text-slate-900 mt-1 block">
              {datasetSummary?.source || 'UCI SMS Spam Collection v.1'}
            </span>
          </div>
          <div className="p-3 rounded-lg bg-slate-50 border border-slate-100">
            <span className="text-slate-500 block">Total Records</span>
            <span className="font-semibold text-slate-900 mt-1 block tabular-nums">
              {available
                ? `${datasetSummary.total_records.toLocaleString()} raw (${datasetSummary.unique_records.toLocaleString()} unique)`
                : 'Not loaded'}
            </span>
          </div>
          <div className="p-3 rounded-lg bg-slate-50 border border-slate-100">
            <span className="text-slate-500 block">Available Columns</span>
            <span className="font-mono text-slate-800 mt-1 block">
              {(datasetSummary?.columns || ['label', 'message']).join(', ')}
            </span>
          </div>
          <div className="p-3 rounded-lg bg-slate-50 border border-slate-100">
            <span className="text-slate-500 block">Class Distribution</span>
            <span className="font-semibold text-slate-900 mt-1 block">
              {available
                ? `Ham: ${datasetSummary.ham_count.toLocaleString()} (${datasetSummary.ham_percentage}%) · Spam: ${datasetSummary.spam_count.toLocaleString()} (${datasetSummary.spam_percentage}%)`
                : '—'}
            </span>
          </div>
        </div>
      </div>

      {/* Search, Filter & Table */}
      {available && (
        <div className="card-surface overflow-hidden">
          <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between bg-slate-50/50">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search message text..."
                className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500"
              />
            </div>

            <div className="flex items-center gap-2">
              <Filter className="w-4 h-4 text-slate-400" />
              {['all', 'ham', 'spam'].map((opt) => (
                <button
                  key={opt}
                  onClick={() => {
                    setLabelFilter(opt);
                    setPage(1);
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize transition-colors ${
                    labelFilter === opt
                      ? 'bg-navy-900 text-white'
                      : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>

          {error && (
            <div className="p-4 bg-red-50 border-b border-red-200 text-xs text-red-700">
              {error}
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <th className="py-3 px-4 w-16">#</th>
                  <th className="py-3 px-4 w-24">Label</th>
                  <th className="py-3 px-4">Message Text</th>
                  <th className="py-3 px-4 w-28 text-right">Length</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {loading ? (
                  <tr>
                    <td colSpan={4} className="py-12 text-center text-slate-400">
                      <Loader2 className="w-5 h-5 animate-spin inline-block mr-2" />
                      Loading messages...
                    </td>
                  </tr>
                ) : data.items.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-12 text-center text-xs text-slate-400">
                      <Database className="w-6 h-6 mx-auto mb-2 text-slate-300" />
                      No messages match your search or filter.
                    </td>
                  </tr>
                ) : (
                  data.items.map((row) => (
                    <tr key={row.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-4 text-xs text-slate-400 tabular-nums">{row.id}</td>
                      <td className="py-3 px-4">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold uppercase ${
                            row.label === 'spam'
                              ? 'bg-red-50 text-red-700 border border-red-200'
                              : 'bg-teal-50 text-teal-700 border border-teal-200'
                          }`}
                        >
                          {row.label}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-slate-700 leading-relaxed max-w-2xl">
                        {row.message}
                      </td>
                      <td className="py-3 px-4 text-right text-xs text-slate-500 tabular-nums whitespace-nowrap">
                        {row.char_length} chars · {row.word_count} words
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="p-4 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500 bg-slate-50/50">
            <span>
              Showing page <strong className="text-slate-800">{data.page}</strong> of{' '}
              <strong className="text-slate-800">{data.total_pages}</strong> ({data.total.toLocaleString()} matching records)
            </span>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page <= 1 || loading}
                className="btn-secondary py-1.5 px-2.5 text-xs"
              >
                <ChevronLeft className="w-4 h-4" />
                Prev
              </button>
              <button
                onClick={() => setPage((p) => Math.min(data.total_pages, p + 1))}
                disabled={page >= data.total_pages || loading}
                className="btn-secondary py-1.5 px-2.5 text-xs"
              >
                Next
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
