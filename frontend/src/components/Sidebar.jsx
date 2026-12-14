import {
  LayoutDashboard,
  Database,
  BarChart3,
  Cpu,
  GitCompare,
  ShieldAlert,
  FileText,
  Settings,
  ShieldCheck,
  X,
} from 'lucide-react';

export const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'dataset', label: 'Dataset Explorer', icon: Database },
  { id: 'analysis', label: 'Data Analysis', icon: BarChart3 },
  { id: 'training', label: 'Model Training', icon: Cpu },
  { id: 'comparison', label: 'Model Comparison', icon: GitCompare },
  { id: 'detector', label: 'Spam Detector', icon: ShieldAlert },
  { id: 'reports', label: 'Reports', icon: FileText },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export default function Sidebar({ activePage, onNavigate, mobileOpen, onCloseMobile, modelStatus }) {
  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/50 backdrop-blur-sm lg:hidden"
          onClick={onCloseMobile}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 bg-gradient-to-b from-navy-900 via-navy-900 to-navy-800 text-slate-200 flex flex-col border-r border-white/5 transition-transform duration-200 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand Logo */}
        <div className="h-16 px-5 flex items-center justify-between border-b border-slate-800/80">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-teal-400 to-teal-700 shadow-glow flex items-center justify-center">
              <ShieldCheck className="w-5 h-5 text-white" />
            </div>
            <div>
              <span className="text-base font-semibold tracking-tight text-white block leading-none">
                SpamShield
              </span>
              <span className="text-[11px] text-slate-400 font-medium tracking-wide">
                ML Analytics
              </span>
            </div>
          </div>
          <button
            onClick={onCloseMobile}
            className="lg:hidden p-1 rounded-md text-slate-400 hover:text-white hover:bg-slate-800"
            aria-label="Close navigation"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Platform
          </p>
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activePage === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  onNavigate(item.id);
                  onCloseMobile();
                }}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-150 ${
                  isActive
                    ? 'bg-gradient-to-r from-teal-500/25 to-teal-500/5 text-white border border-teal-400/30 shadow-sm'
                    : 'text-slate-400 hover:text-slate-100 hover:bg-navy-800 border border-transparent'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-teal-400' : 'text-slate-400'}`} />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Bottom Status Footer */}
        <div className="p-4 border-t border-slate-800/80 bg-navy-800/50">
          <div className="flex items-center justify-between text-xs mb-1.5">
            <span className="text-slate-400">Pipeline Status</span>
            <span
              className={`inline-flex items-center gap-1.5 font-medium ${
                modelStatus === 'Trained'
                  ? 'text-emerald-400'
                  : modelStatus === 'Training'
                  ? 'text-amber-400'
                  : 'text-slate-400'
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  modelStatus === 'Trained'
                    ? 'bg-emerald-400'
                    : modelStatus === 'Training'
                    ? 'bg-amber-400 animate-pulse'
                    : 'bg-slate-500'
                }`}
              />
              {modelStatus || 'Not Trained'}
            </span>
          </div>
          <p className="text-[11px] text-slate-500">
            UCI SMS Spam Collection · TF-IDF
          </p>
        </div>
      </aside>
    </>
  );
}
