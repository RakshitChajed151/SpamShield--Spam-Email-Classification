import { Menu, ChevronRight, Database, CheckCircle2, AlertCircle, User } from 'lucide-react';
import { NAV_ITEMS } from './Sidebar';

export default function TopBar({
  activePage,
  datasetSummary,
  modelsStatus,
  onOpenMobile,
}) {
  const currentItem = NAV_ITEMS.find((i) => i.id === activePage) || NAV_ITEMS[0];
  const datasetAvailable = Boolean(datasetSummary?.available);
  const overallStatus = modelsStatus?.overall_status || 'Not Trained';

  return (
    <header className="h-16 bg-white/75 backdrop-blur-md border-b border-slate-200/70 px-4 sm:px-6 flex items-center justify-between sticky top-0 z-20">
      <div className="flex items-center gap-3 min-w-0">
        <button
          onClick={onOpenMobile}
          className="lg:hidden p-2 -ml-2 rounded-lg text-slate-600 hover:bg-slate-100"
          aria-label="Open navigation"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-xs text-slate-400">
            <span>SpamShield</span>
            <ChevronRight className="w-3.5 h-3.5" />
            <span className="text-slate-600 font-medium truncate">{currentItem.label}</span>
          </div>
          <h1 className="text-base sm:text-lg font-semibold text-slate-900 truncate leading-tight">
            {currentItem.label}
          </h1>
        </div>
      </div>

      <div className="flex items-center gap-3">
        {/* Dataset status badge */}
        <div
          className={`hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${
            datasetAvailable
              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
              : 'bg-amber-50 text-amber-700 border-amber-200'
          }`}
        >
          <Database className="w-3.5 h-3.5" />
          <span>
            {datasetAvailable
              ? `Dataset: ${datasetSummary.total_records?.toLocaleString()} rows`
              : 'Dataset: Missing'}
          </span>
        </div>

        {/* Model status badge */}
        <div
          className={`hidden md:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${
            overallStatus === 'Trained'
              ? 'bg-teal-50 text-teal-700 border-teal-200'
              : overallStatus === 'Training'
              ? 'bg-blue-50 text-blue-700 border-blue-200'
              : 'bg-slate-100 text-slate-600 border-slate-200'
          }`}
        >
          {overallStatus === 'Trained' ? (
            <CheckCircle2 className="w-3.5 h-3.5" />
          ) : (
            <AlertCircle className="w-3.5 h-3.5" />
          )}
          <span>Models: {overallStatus}</span>
        </div>

        {/* Profile / Avatar */}
        <div className="flex items-center gap-2 pl-2 border-l border-slate-200">
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-teal-500 to-teal-800 text-white flex items-center justify-center text-xs font-semibold ring-2 ring-white shadow">
            <User className="w-4 h-4" />
          </div>
          <div className="hidden xl:block text-left">
            <p className="text-xs font-medium text-slate-800 leading-none">ML Engineer</p>
            <p className="text-[11px] text-slate-400 mt-0.5">Academic Workspace</p>
          </div>
        </div>
      </div>
    </header>
  );
}
