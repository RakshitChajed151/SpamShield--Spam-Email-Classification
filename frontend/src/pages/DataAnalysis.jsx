import { useEffect, useState } from 'react';
import { BarChart3, AlignLeft, Hash, Loader2 } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { api } from '../api/client';
import DatasetMissingBanner from '../components/DatasetMissingBanner';

const CLASS_COLORS = ['#10B981', '#F43F5E'];

export default function DataAnalysis({
  datasetSummary,
  onDownloadDataset,
  downloadingDataset,
  downloadError,
}) {
  const [overview, setOverview] = useState(null);
  const [wordFreq, setWordFreq] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!datasetSummary?.available) return;
    let active = true;
    async function load() {
      setLoading(true);
      setError('');
      try {
        const [ov, wf] = await Promise.all([
          api.getAnalysisOverview(),
          api.getWordFrequency(15),
        ]);
        if (!active) return;
        setOverview(ov);
        setWordFreq(wf);
      } catch (err) {
        if (active) setError(err.message);
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [datasetSummary?.available]);

  const available = Boolean(datasetSummary?.available);

  const lengthCompareData = overview
    ? [
        {
          metric: 'Avg Characters',
          Ham: overview.length_comparison.ham.avg_chars,
          Spam: overview.length_comparison.spam.avg_chars,
        },
        {
          metric: 'Median Characters',
          Ham: overview.length_comparison.ham.median_chars,
          Spam: overview.length_comparison.spam.median_chars,
        },
        {
          metric: '90th Pct Chars',
          Ham: overview.length_comparison.ham.p90_chars,
          Spam: overview.length_comparison.spam.p90_chars,
        },
      ]
    : [];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-900">Exploratory Data Analysis</h2>
        <p className="text-sm text-slate-500">
          Statistical distribution, message length characteristics, and vocabulary frequency analysis
        </p>
      </div>

      {!available && (
        <DatasetMissingBanner
          onDownload={onDownloadDataset}
          downloading={downloadingDataset}
          error={downloadError}
        />
      )}

      {error && (
        <div className="card-surface p-4 border-red-200 bg-red-50 text-xs text-red-700">
          {error}
        </div>
      )}

      {loading && (
        <div className="card-surface p-12 text-center text-sm text-slate-500">
          <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2 text-teal-600" />
          Running Pandas exploratory data analysis...
        </div>
      )}

      {available && overview && !loading && (
        <>
          {/* Summary KPI Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="card-surface p-4">
              <span className="text-xs text-slate-500 font-medium">Avg Spam Length</span>
              <p className="text-2xl font-bold text-red-600 mt-1 tabular-nums">
                {overview.length_comparison.spam.avg_chars} chars
              </p>
              <p className="text-xs text-slate-500 mt-0.5">
                {overview.length_comparison.spam.avg_words} words avg
              </p>
            </div>
            <div className="card-surface p-4">
              <span className="text-xs text-slate-500 font-medium">Avg Ham Length</span>
              <p className="text-2xl font-bold text-teal-600 mt-1 tabular-nums">
                {overview.length_comparison.ham.avg_chars} chars
              </p>
              <p className="text-xs text-slate-500 mt-0.5">
                {overview.length_comparison.ham.avg_words} words avg
              </p>
            </div>
            <div className="card-surface p-4">
              <span className="text-xs text-slate-500 font-medium">Unique Spam Words</span>
              <p className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">
                {wordFreq?.vocabulary_stats?.unique_spam_words?.toLocaleString() || '—'}
              </p>
              <p className="text-xs text-slate-500 mt-0.5">
                {wordFreq?.vocabulary_stats?.total_spam_tokens?.toLocaleString() || 0} total tokens
              </p>
            </div>
            <div className="card-surface p-4">
              <span className="text-xs text-slate-500 font-medium">Unique Ham Words</span>
              <p className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">
                {wordFreq?.vocabulary_stats?.unique_ham_words?.toLocaleString() || '—'}
              </p>
              <p className="text-xs text-slate-500 mt-0.5">
                {wordFreq?.vocabulary_stats?.total_ham_tokens?.toLocaleString() || 0} total tokens
              </p>
            </div>
          </div>

          {/* Class Distribution + Average Length Comparison */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="card-surface p-5">
              <div className="flex items-center gap-2 mb-4">
                <BarChart3 className="w-4 h-4 text-teal-600" />
                <h3 className="text-sm font-semibold text-slate-900">Spam vs Ham Distribution</h3>
              </div>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={overview.class_distribution}
                      dataKey="count"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={55}
                      outerRadius={88}
                      paddingAngle={3}
                    >
                      {overview.class_distribution.map((_, idx) => (
                        <Cell key={idx} fill={CLASS_COLORS[idx % CLASS_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(val, name, props) => [
                        `${val.toLocaleString()} (${props.payload.percentage}%)`,
                        name,
                      ]}
                    />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="card-surface p-5">
              <div className="flex items-center gap-2 mb-4">
                <AlignLeft className="w-4 h-4 text-blue-600" />
                <h3 className="text-sm font-semibold text-slate-900">
                  Message Length Comparison (Ham vs Spam)
                </h3>
              </div>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={lengthCompareData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                    <XAxis dataKey="metric" tick={{ fontSize: 12, fill: '#475569' }} />
                    <YAxis tick={{ fontSize: 12, fill: '#475569' }} />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="Ham" fill="#0D9488" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="Spam" fill="#EF4444" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Message Length Distribution Histogram */}
          <div className="card-surface p-5">
            <div className="mb-4">
              <h3 className="text-sm font-semibold text-slate-900">
                Message Length Distribution (Character Bins)
              </h3>
              <p className="text-xs text-slate-500">
                Spam messages cluster around 120–160 characters (promotional SMS length), while Ham messages skew shorter.
              </p>
            </div>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={overview.length_distribution}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis dataKey="range" tick={{ fontSize: 12, fill: '#475569' }} />
                  <YAxis tick={{ fontSize: 12, fill: '#475569' }} />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="ham" name="Ham" fill="#0D9488" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="spam" name="Spam" fill="#EF4444" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Most Common Spam & Ham Words */}
          {wordFreq && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="card-surface p-5">
                <div className="flex items-center gap-2 mb-4">
                  <Hash className="w-4 h-4 text-red-600" />
                  <h3 className="text-sm font-semibold text-slate-900">Most Common Spam Words</h3>
                </div>
                <div className="h-80">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={wordFreq.spam_words}
                      layout="vertical"
                      margin={{ top: 5, right: 20, left: 20, bottom: 5 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
                      <XAxis type="number" tick={{ fontSize: 11 }} />
                      <YAxis type="category" dataKey="word" width={75} tick={{ fontSize: 12 }} />
                      <Tooltip />
                      <Bar dataKey="count" fill="#EF4444" radius={[0, 4, 4, 0]} barSize={14} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="card-surface p-5">
                <div className="flex items-center gap-2 mb-4">
                  <Hash className="w-4 h-4 text-teal-600" />
                  <h3 className="text-sm font-semibold text-slate-900">Most Common Ham Words</h3>
                </div>
                <div className="h-80">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={wordFreq.ham_words}
                      layout="vertical"
                      margin={{ top: 5, right: 20, left: 20, bottom: 5 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
                      <XAxis type="number" tick={{ fontSize: 11 }} />
                      <YAxis type="category" dataKey="word" width={75} tick={{ fontSize: 12 }} />
                      <Tooltip />
                      <Bar dataKey="count" fill="#0D9488" radius={[0, 4, 4, 0]} barSize={14} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
