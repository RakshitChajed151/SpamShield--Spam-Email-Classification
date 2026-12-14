import { Download, AlertTriangle, Loader2 } from 'lucide-react';

export default function DatasetMissingBanner({ onDownload, downloading, error }) {
  return (
    <div className="card-surface p-5 border-amber-200 bg-amber-50/70">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="p-2 rounded-lg bg-amber-100 text-amber-700 shrink-0">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              UCI SMS Spam Collection Dataset Not Loaded
            </h3>
            <p className="text-xs text-slate-600 mt-1 max-w-2xl">
              No dataset file was found at <code className="px-1 py-0.5 bg-white rounded border border-amber-200">backend/data/SMSSpamCollection</code>.
              Click the button to download it directly from the UCI Machine Learning Repository, or place the file manually.
            </p>
            {error && <p className="text-xs text-red-600 mt-1.5 font-medium">{error}</p>}
          </div>
        </div>
        <button
          onClick={onDownload}
          disabled={downloading}
          className="btn-primary shrink-0"
        >
          {downloading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Downloading...
            </>
          ) : (
            <>
              <Download className="w-4 h-4" />
              Download UCI Dataset
            </>
          )}
        </button>
      </div>
    </div>
  );
}
