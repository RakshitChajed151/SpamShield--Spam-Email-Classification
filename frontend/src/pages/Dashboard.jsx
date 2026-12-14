import { useEffect, useState } from 'react';
import {
  MessageSquare,
  ShieldAlert,
  CheckCircle2,
  Award,
  Activity,
  Cpu,
  Clock,
  ArrowUpRight,
} from 'lucide-react';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Legend,
} from 'recharts';
import { api } from '../api/client';
import DatasetMissingBanner from '../components/DatasetMissingBanner';

const DIST_COLORS = ['#10B981', '#F43F5E'];

export default function Dashboard({
  datasetSummary,
  modelsStatus,
  onDownloadDataset,
  downloadingDataset,
  downloadError,
  onNavigate,
}) {
  const [wordFreq, setWordFreq] = useState(null);
  const [comparison, setComparison] = useState(null);
  const [loadingExtras, setLoadingExtras] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoadingExtras(true);
      try {
        const [compRes, wfRes] = await Promise.all([
          api.getModelsComparison().catch(() => null),
          datasetSummary?.available ? api.getWordFrequency(10).catch(() => null) : Promise.resolve(null),
        ]);
        if (!active) return;
        setComparison(compRes);
        setWordFreq(wfRes);
      } finally {
        if (active) setLoadingExtras(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [datasetSummary?.available, modelsStatus?.trained_count]);

  const available = Boolean(datasetSummary?.available);
  const bestModel = comparison?.best_model || modelsStatus?.best_model;
  const trainedModels = comparison?.models || [];
  const recentActivity = modelsStatus?.recent_activity || [];

  const donutData = available
    ? [
        { name: 'Ham', value: datasetSummary.ham_count, pct: datasetSummary.ham_percentage },
        { name: 'Spam', value: datasetSummary.spam_count, pct: datasetSummary.spam_percentage },
      ]
    : [];

  const countBarData = available
    ? [
        { category: 'Ham Messages', count: datasetSummary.ham_count },
        { category: 'Spam Messages', count: datasetSummary.spam_count },
      ]
    : [];

  const perfChartData = trainedModels.map((m) => ({
    name: m.model_name.replace(' (SVM)', '').replace('Multinomial ', ''),
    Accuracy: Number((m.accuracy * 100).toFixed(2)),
    Precision: Number((m.precision * 100).toFixed(2)),
    Recall: Number((m.recall * 100).toFixed(2)),
    'F1-Score': Number((m.f1_score * 100).toFixed(2)),
  }));

  const spamWordsData = (wordFreq?.spam_words || []).slice(0, 10);

  const overallStatus = modelsStatus?.overall_status || 'Not Trained';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
            Spam Classification Dashboard
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Machine Learning Analytics &amp; Model Performance Monitoring
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div
            className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold border ${
              overallStatus === 'Trained'
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                : overallStatus === 'Training'
                ? 'bg-blue-50 text-blue-700 border-blue-200'
                : 'bg-slate-100 text-slate-600 border-slate-200'
            }`}
          >
            <span
              className={`w-2 h-2 rounded-full ${
                overallStatus === 'Trained'
                  ? 'bg-emerald-500'
                  : overallStatus === 'Training'
                  ? 'bg-blue-500 animate-pulse'
                  : 'bg-slate-400'
              }`}
            />
            Model Status: {overallStatus}
          </div>

          <button onClick={() => onNavigate('detector')} className="btn-primary">
            Test Spam Detector
            <ArrowUpRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {!available && (
        <DatasetMissingBanner
          onDownload={onDownloadDataset}
          downloading={downloadingDataset}
          error={downloadError}
        />
      )}

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="card-surface p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-slate-500">
              Total Messages
            </span>
            <div className="p-2 rounded-lg bg-slate-100 text-slate-700">
              <MessageSquare className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-bold text-slate-900 mt-3 tabular-nums">
            {available ? datasetSummary.total_records.toLocaleString() : '—'}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            {available
              ? `${datasetSummary.unique_records.toLocaleString()} unique after deduplication`
              : 'Dataset not loaded'}
          </p>
        </div>

        <div className="card-surface p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-slate-500">
              Spam Messages
            </span>
            <div className="p-2 rounded-lg bg-red-50 text-red-600">
              <ShieldAlert className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-bold text-slate-900 mt-3 tabular-nums">
            {available ? datasetSummary.spam_count.toLocaleString() : '—'}
          </p>
          <div className="flex items-center gap-2 mt-1">
            <span className="inline-block w-2 h-2 rounded-full bg-red-500" />
            <p className="text-xs text-slate-500">
              {available ? `${datasetSummary.spam_percentage}% of dataset` : 'Awaiting dataset'}
            </p>
          </div>
        </div>

        <div className="card-surface p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-slate-500">
              Ham Messages
            </span>
            <div className="p-2 rounded-lg bg-teal-50 text-teal-600">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-bold text-slate-900 mt-3 tabular-nums">
            {available ? datasetSummary.ham_count.toLocaleString() : '—'}
          </p>
          <div className="flex items-center gap-2 mt-1">
            <span className="inline-block w-2 h-2 rounded-full bg-teal-500" />
            <p className="text-xs text-slate-500">
              {available ? `${datasetSummary.ham_percentage}% of dataset` : 'Awaiting dataset'}
            </p>
          </div>
        </div>

        <div className="card-surface p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-slate-500">
              Best Model Accuracy
            </span>
            <div className="p-2 rounded-lg bg-blue-50 text-blue-600">
              <Award className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-bold text-slate-900 mt-3 tabular-nums">
            {bestModel ? `${(bestModel.accuracy * 100).toFixed(2)}%` : '—'}
          </p>
          <p className="text-xs text-slate-500 mt-1 truncate">
            {bestModel
              ? `${bestModel.model_name} (F1: ${(bestModel.f1_score * 100).toFixed(1)}%)`
              : 'Train models to evaluate'}
          </p>
        </div>
      </div>

      {/* Row 1 Charts: Donut & Count Bar */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* A. Spam vs Ham Distribution */}
        <div className="card-surface p-5">
          <div className="mb-4">
            <h3 className="text-sm font-semibold text-slate-900">Spam vs Ham Distribution</h3>
            <p className="text-xs text-slate-500">Class balance percentage across loaded records</p>
          </div>
          {available ? (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={donutData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={90}
                    paddingAngle={3}
                  >
                    {donutData.map((_, idx) => (
                      <Cell key={idx} fill={DIST_COLORS[idx % DIST_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value, name, props) => [
                      `${value.toLocaleString()} (${props.payload.pct}%)`,
                      name,
                    ]}
                  />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-64 flex items-center justify-center text-xs text-slate-400">
              Load dataset to view class distribution
            </div>
          )}
        </div>

        {/* B. Message Distribution */}
        <div className="card-surface p-5">
          <div className="mb-4">
            <h3 className="text-sm font-semibold text-slate-900">Message Distribution</h3>
            <p className="text-xs text-slate-500">Absolute volume comparison between Ham and Spam</p>
          </div>
          {available ? (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={countBarData} margin={{ top: 10, right: 20, left: 0, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis dataKey="category" tick={{ fontSize: 12, fill: '#475569' }} />
                  <YAxis tick={{ fontSize: 12, fill: '#475569' }} />
                  <Tooltip />
                  <Bar dataKey="count" radius={[6, 6, 0, 0]} barSize={56}>
                    {countBarData.map((_, idx) => (
                      <Cell key={idx} fill={DIST_COLORS[idx % DIST_COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-64 flex items-center justify-center text-xs text-slate-400">
              Load dataset to view message counts
            </div>
          )}
        </div>
      </div>

      {/* Row 2 Charts: Model Performance & Most Common Spam Words */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* C. Model Performance */}
        <div className="card-surface p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Model Performance</h3>
              <p className="text-xs text-slate-500">
                Accuracy, Precision, Recall &amp; F1-score (%) on held-out test split
              </p>
            </div>
            {trainedModels.length === 0 && (
              <button onClick={() => onNavigate('training')} className="btn-secondary text-xs py-1.5 px-3">
                <Cpu className="w-3.5 h-3.5" />
                Train Models
              </button>
            )}
          </div>
          {perfChartData.length > 0 ? (
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={perfChartData} margin={{ top: 10, right: 16, left: -10, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#475569' }} />
                  <YAxis domain={[70, 100]} tick={{ fontSize: 12, fill: '#475569' }} />
                  <Tooltip formatter={(val) => `${val}%`} />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Bar dataKey="Accuracy" fill="#4F46E5" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Precision" fill="#2563EB" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Recall" fill="#F59E0B" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="F1-Score" fill="#0EA5E9" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-72 flex flex-col items-center justify-center text-center text-xs text-slate-400">
              <Cpu className="w-8 h-8 mb-2 text-slate-300" />
              <p>No trained models yet. Train classifiers to view benchmark metrics.</p>
            </div>
          )}
        </div>

        {/* D. Most Common Spam Words */}
        <div className="card-surface p-5">
          <div className="mb-4">
            <h3 className="text-sm font-semibold text-slate-900">Most Common Spam Words</h3>
            <p className="text-xs text-slate-500">
              Top recurring non-stopword tokens in spam messages
            </p>
          </div>
          {spamWordsData.length > 0 ? (
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={spamWordsData}
                  layout="vertical"
                  margin={{ top: 5, right: 20, left: 20, bottom: 5 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
                  <XAxis type="number" tick={{ fontSize: 11, fill: '#475569' }} />
                  <YAxis
                    type="category"
                    dataKey="word"
                    width={70}
                    tick={{ fontSize: 12, fill: '#334155' }}
                  />
                  <Tooltip />
                  <Bar dataKey="count" fill="#0D9488" radius={[0, 4, 4, 0]} barSize={16} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-72 flex items-center justify-center text-xs text-slate-400">
              {loadingExtras ? 'Analyzing vocabulary...' : 'Load dataset to view spam word frequencies'}
            </div>
          )}
        </div>
      </div>

      {/* Row 3: Model Leaderboard & Recent Activity */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* E. Model Leaderboard */}
        <div className="card-surface p-5 xl:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Model Leaderboard</h3>
              <p className="text-xs text-slate-500">
                Ranked evaluation metrics on held-out test set
              </p>
            </div>
            <button onClick={() => onNavigate('comparison')} className="text-xs font-medium text-teal-600 hover:text-teal-700">
              Full Comparison →
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <th className="py-2.5 pr-4">Model Name</th>
                  <th className="py-2.5 px-3 text-right">Accuracy</th>
                  <th className="py-2.5 px-3 text-right">Precision</th>
                  <th className="py-2.5 px-3 text-right">Recall</th>
                  <th className="py-2.5 px-3 text-right">F1-Score</th>
                  <th className="py-2.5 pl-3 text-right">Train Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {trainedModels.length > 0 ? (
                  trainedModels.map((m) => {
                    const isBest = bestModel?.model_key === m.model_key;
                    return (
                      <tr key={m.model_key} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3 pr-4 font-medium text-slate-900">
                          <div className="flex items-center gap-2">
                            <span>{m.model_name}</span>
                            {isBest && (
                              <span className="px-2 py-0.5 text-[10px] font-semibold rounded-full bg-teal-50 text-teal-700 border border-teal-200">
                                Best
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-3 px-3 text-right tabular-nums text-slate-700">
                          {(m.accuracy * 100).toFixed(2)}%
                        </td>
                        <td className="py-3 px-3 text-right tabular-nums text-slate-700">
                          {(m.precision * 100).toFixed(2)}%
                        </td>
                        <td className="py-3 px-3 text-right tabular-nums text-slate-700">
                          {(m.recall * 100).toFixed(2)}%
                        </td>
                        <td className="py-3 px-3 text-right tabular-nums font-semibold text-teal-700">
                          {(m.f1_score * 100).toFixed(2)}%
                        </td>
                        <td className="py-3 pl-3 text-right tabular-nums text-slate-500">
                          {m.training_time_sec.toFixed(3)}s
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-xs text-slate-400">
                      No trained models yet. Visit Model Training to run the pipeline.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* F. Recent Activity */}
        <div className="card-surface p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Recent Activity</h3>
              <p className="text-xs text-slate-500">Training runs &amp; predictions</p>
            </div>
            <Activity className="w-4 h-4 text-slate-400" />
          </div>

          {recentActivity.length > 0 ? (
            <div className="space-y-3">
              {recentActivity.slice(0, 6).map((item) => (
                <div
                  key={item.id}
                  className="p-3 rounded-lg bg-slate-50 border border-slate-100 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-slate-800 truncate">{item.title}</span>
                    <span
                      className={`px-1.5 py-0.5 rounded text-[10px] font-medium ${
                        item.status === 'error'
                          ? 'bg-red-100 text-red-700'
                          : item.type === 'training'
                          ? 'bg-blue-100 text-blue-700'
                          : 'bg-teal-100 text-teal-700'
                      }`}
                    >
                      {item.type}
                    </span>
                  </div>
                  <p className="text-slate-500 mt-1 line-clamp-2">{item.detail}</p>
                  <div className="flex items-center gap-1 text-[10px] text-slate-400 mt-1.5">
                    <Clock className="w-3 h-3" />
                    <span>{new Date(item.timestamp).toLocaleString()}</span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="py-10 text-center text-xs text-slate-400">
              No training or prediction events recorded yet.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
