import { Download, Database, Cpu, RefreshCw, Loader2 } from 'lucide-react';

export default function Settings({
  datasetSummary,
  modelsStatus,
  onDownloadDataset,
  downloadingDataset,
  downloadError,
  onRefreshAll,
}) {
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Platform Settings</h2>
          <p className="text-sm text-slate-500">
            Dataset source management, ML pipeline configuration, and artifact status
          </p>
        </div>
        <button onClick={onRefreshAll} className="btn-secondary">
          <RefreshCw className="w-4 h-4" />
          Refresh Status
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Dataset Config */}
        <div className="card-surface p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Database className="w-4 h-4 text-teal-600" />
            <h3 className="text-sm font-semibold text-slate-900">Dataset Configuration</h3>
          </div>
          <div className="space-y-2.5 text-xs">
            <div className="flex justify-between py-2 border-b border-slate-100">
              <span className="text-slate-500">Status</span>
              <span className="font-semibold text-slate-900">
                {datasetSummary?.available ? 'Loaded' : 'Missing'}
              </span>
            </div>
            <div className="flex justify-between py-2 border-b border-slate-100 gap-4">
              <span className="text-slate-500 shrink-0">Local Path</span>
              <span className="font-mono text-slate-700 truncate">
                {datasetSummary?.dataset_path || 'backend/data/SMSSpamCollection'}
              </span>
            </div>
            <div className="flex justify-between py-2 border-b border-slate-100">
              <span className="text-slate-500">Raw Records</span>
              <span className="font-semibold text-slate-900 tabular-nums">
                {datasetSummary?.available ? datasetSummary.total_records.toLocaleString() : '0'}
              </span>
            </div>
          </div>

          {downloadError && <p className="text-xs text-red-600">{downloadError}</p>}

          <button
            onClick={onDownloadDataset}
            disabled={downloadingDataset}
            className="btn-secondary w-full"
          >
            {downloadingDataset ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Downloading UCI Dataset...
              </>
            ) : (
              <>
                <Download className="w-4 h-4" />
                {datasetSummary?.available ? 'Re-download UCI Dataset' : 'Download UCI Dataset'}
              </>
            )}
          </button>
        </div>

        {/* ML Pipeline Config */}
        <div className="card-surface p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Cpu className="w-4 h-4 text-blue-600" />
            <h3 className="text-sm font-semibold text-slate-900">ML Pipeline Defaults</h3>
          </div>
          <div className="space-y-2.5 text-xs">
            <div className="flex justify-between py-2 border-b border-slate-100">
              <span className="text-slate-500">Feature Extractor</span>
              <span className="font-medium text-slate-900">TF-IDF (1–2 ngrams, max 12k)</span>
            </div>
            <div className="flex justify-between py-2 border-b border-slate-100">
              <span className="text-slate-500">Train / Test Split</span>
              <span className="font-medium text-slate-900">80% / 20% Stratified</span>
            </div>
            <div className="flex justify-between py-2 border-b border-slate-100">
              <span className="text-slate-500">Random Seed</span>
              <span className="font-mono text-slate-900">42</span>
            </div>
            <div className="flex justify-between py-2 border-b border-slate-100">
              <span className="text-slate-500">Trained Models</span>
              <span className="font-semibold text-teal-700">
                {modelsStatus?.trained_count || 0} / {modelsStatus?.total_models || 3}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
