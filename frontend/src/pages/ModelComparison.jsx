import { useEffect, useState } from 'react';
import { Award, Info, Cpu, Loader2, ShieldAlert } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { api } from '../api/client';

export default function ModelComparison({ modelsStatus, onNavigate }) {
  const [comparison, setComparison] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError('');
      try {
        const res = await api.getModelsComparison();
        if (active) setComparison(res);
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
  }, [modelsStatus?.trained_count]);

  if (loading) {
    return (
      <div className="card-surface p-12 text-center text-sm text-slate-500">
        <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2 text-teal-600" />
        Loading model evaluation results...
      </div>
    );
  }

  if (error) {
    return (
      <div className="card-surface p-5 border-red-200 bg-red-50 text-xs text-red-700">
        {error}
      </div>
    );
  }

  const models = comparison?.models || [];
  const best = comparison?.best_model;

  if (!comparison?.available || models.length === 0) {
    return (
      <div className="card-surface p-10 text-center space-y-4">
        <Cpu className="w-10 h-10 text-slate-300 mx-auto" />
        <div>
          <h3 className="text-base font-semibold text-slate-900">No Trained Models to Compare</h3>
          <p className="text-xs text-slate-500 mt-1">
            Train the three classifiers first to generate confusion matrices, classification reports, and benchmark comparisons.
          </p>
        </div>
        <button onClick={() => onNavigate('training')} className="btn-primary">
          Go to Model Training
        </button>
      </div>
    );
  }

  const chartData = models.map((m) => ({
    name: m.model_name.replace(' (SVM)', '').replace('Multinomial ', ''),
    Accuracy: Number((m.accuracy * 100).toFixed(2)),
    Precision: Number((m.precision * 100).toFixed(2)),
    Recall: Number((m.recall * 100).toFixed(2)),
    'F1-Score': Number((m.f1_score * 100).toFixed(2)),
  }));

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-900">Model Comparison &amp; Evaluation</h2>
        <p className="text-sm text-slate-500">
          Side-by-side benchmark of Multinomial Naive Bayes, Logistic Regression, and SVM on{' '}
          {comparison.split_config?.test_samples?.toLocaleString()} held-out test messages
        </p>
      </div>

      {/* Best Model Banner */}
      {best && (
        <div className="card-surface p-5 border-teal-200 bg-teal-50/60">
          <div className="flex items-start gap-3">
            <div className="p-2.5 rounded-lg bg-teal-600 text-white shrink-0">
              <Award className="w-5 h-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-sm font-bold text-slate-900">
                  Recommended Model: {best.model_name}
                </h3>
                <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-teal-100 text-teal-800">
                  Composite Score: {(best.composite_score * 100).toFixed(2)}%
                </span>
              </div>
              <p className="text-xs text-slate-700 mt-1.5 leading-relaxed">
                {best.selection_rationale}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* 1. Performance Comparison Table */}
      <div className="card-surface p-5">
        <h3 className="text-sm font-semibold text-slate-900 mb-4">
          1. Performance Comparison Table
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <th className="py-2.5 pr-4">Model</th>
                <th className="py-2.5 px-3 text-right">Accuracy</th>
                <th className="py-2.5 px-3 text-right">Precision (Spam)</th>
                <th className="py-2.5 px-3 text-right">Recall (Spam)</th>
                <th className="py-2.5 px-3 text-right">F1-Score (Spam)</th>
                <th className="py-2.5 px-3 text-right">FP / FN</th>
                <th className="py-2.5 pl-3 text-right">Train Time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {models.map((m) => {
                const isBest = best?.model_key === m.model_key;
                return (
                  <tr key={m.model_key} className={isBest ? 'bg-teal-50/40' : 'hover:bg-slate-50'}>
                    <td className="py-3 pr-4 font-medium text-slate-900">
                      <div className="flex items-center gap-2">
                        <span>{m.model_name}</span>
                        {isBest && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-teal-100 text-teal-800">
                            Best
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-3 text-right tabular-nums">{(m.accuracy * 100).toFixed(2)}%</td>
                    <td className="py-3 px-3 text-right tabular-nums">{(m.precision * 100).toFixed(2)}%</td>
                    <td className="py-3 px-3 text-right tabular-nums font-medium text-amber-700">
                      {(m.recall * 100).toFixed(2)}%
                    </td>
                    <td className="py-3 px-3 text-right tabular-nums font-semibold text-teal-700">
                      {(m.f1_score * 100).toFixed(2)}%
                    </td>
                    <td className="py-3 px-3 text-right tabular-nums text-xs text-slate-600">
                      {m.confusion_matrix.fp} FP / {m.confusion_matrix.fn} FN
                    </td>
                    <td className="py-3 pl-3 text-right tabular-nums text-slate-500">
                      {m.training_time_sec.toFixed(3)}s
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* 2. Grouped Bar Chart */}
      <div className="card-surface p-5">
        <h3 className="text-sm font-semibold text-slate-900 mb-4">
          2. Classifier Metrics Comparison (%)
        </h3>
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 10, right: 20, left: 0, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
              <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#475569' }} />
              <YAxis domain={[70, 100]} tick={{ fontSize: 12, fill: '#475569' }} />
              <Tooltip formatter={(val) => `${val}%`} />
              <Legend />
              <Bar dataKey="Accuracy" fill="#4F46E5" radius={[4, 4, 0, 0]} />
              <Bar dataKey="Precision" fill="#2563EB" radius={[4, 4, 0, 0]} />
              <Bar dataKey="Recall" fill="#F59E0B" radius={[4, 4, 0, 0]} />
              <Bar dataKey="F1-Score" fill="#0EA5E9" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* 3. Individual Confusion Matrices */}
      <div>
        <h3 className="text-sm font-semibold text-slate-900 mb-3">
          3. Individual Confusion Matrices
        </h3>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {models.map((m) => {
            const cm = m.confusion_matrix;
            return (
              <div key={m.model_key} className="card-surface p-5">
                <h4 className="text-sm font-semibold text-slate-900">{m.model_name}</h4>
                <p className="text-xs text-slate-500 mb-4">Test samples: {m.test_samples}</p>

                <div className="grid grid-cols-2 gap-2 text-center text-xs">
                  <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200">
                    <span className="text-[10px] uppercase font-semibold text-emerald-700 block">
                      True Negative (Ham→Ham)
                    </span>
                    <span className="text-xl font-bold text-emerald-900 tabular-nums mt-1 block">
                      {cm.tn}
                    </span>
                  </div>
                  <div className="p-3 rounded-lg bg-amber-50 border border-amber-200">
                    <span className="text-[10px] uppercase font-semibold text-amber-700 block">
                      False Positive (Ham→Spam)
                    </span>
                    <span className="text-xl font-bold text-amber-900 tabular-nums mt-1 block">
                      {cm.fp}
                    </span>
                  </div>
                  <div className="p-3 rounded-lg bg-red-50 border border-red-200">
                    <span className="text-[10px] uppercase font-semibold text-red-700 block">
                      False Negative (Spam→Ham)
                    </span>
                    <span className="text-xl font-bold text-red-900 tabular-nums mt-1 block">
                      {cm.fn}
                    </span>
                  </div>
                  <div className="p-3 rounded-lg bg-teal-50 border border-teal-200">
                    <span className="text-[10px] uppercase font-semibold text-teal-700 block">
                      True Positive (Spam→Spam)
                    </span>
                    <span className="text-xl font-bold text-teal-900 tabular-nums mt-1 block">
                      {cm.tp}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 4. Classification Reports */}
      <div className="card-surface p-5">
        <h3 className="text-sm font-semibold text-slate-900 mb-4">
          4. Detailed Per-Class Classification Reports
        </h3>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {models.map((m) => {
            const cr = m.classification_report;
            return (
              <div key={m.model_key} className="p-4 rounded-lg bg-slate-50 border border-slate-200/80">
                <h4 className="text-xs font-bold text-slate-900 mb-3">{m.model_name}</h4>
                <table className="w-full text-xs">
                  <thead>
                    <tr className="text-slate-500 border-b border-slate-200">
                      <th className="py-1.5 text-left">Class</th>
                      <th className="py-1.5 text-right">Prec</th>
                      <th className="py-1.5 text-right">Rec</th>
                      <th className="py-1.5 text-right">F1</th>
                      <th className="py-1.5 text-right">Supp</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200/60 tabular-nums">
                    {['ham', 'spam', 'macro_avg', 'weighted_avg'].map((rowKey) => {
                      const row = cr[rowKey];
                      return (
                        <tr key={rowKey}>
                          <td className="py-1.5 font-medium text-slate-700 capitalize">
                            {rowKey.replace('_', ' ')}
                          </td>
                          <td className="py-1.5 text-right">{(row.precision * 100).toFixed(1)}%</td>
                          <td className="py-1.5 text-right">{(row.recall * 100).toFixed(1)}%</td>
                          <td className="py-1.5 text-right font-semibold">{(row.f1_score * 100).toFixed(1)}%</td>
                          <td className="py-1.5 text-right text-slate-500">{row.support}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            );
          })}
        </div>
      </div>

      {/* 5. Metric Definitions & False Positive vs False Negative Trade-off */}
      <div className="card-surface p-5">
        <div className="flex items-center gap-2 mb-3">
          <Info className="w-4 h-4 text-teal-600" />
          <h3 className="text-sm font-semibold text-slate-900">
            5. Understanding Metrics &amp; Spam Recall Trade-offs
          </h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs text-slate-600 leading-relaxed">
          <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-100 space-y-1.5">
            <p>
              <strong className="text-slate-900">Accuracy:</strong> Overall proportion of correctly classified messages. Because ~87% of SMS messages are Ham, high accuracy alone can hide poor spam detection.
            </p>
            <p>
              <strong className="text-slate-900">Precision (Spam):</strong> Out of all messages flagged as Spam, how many were truly Spam. High precision minimizes <em>False Positives</em> (blocking legitimate messages).
            </p>
            <p>
              <strong className="text-slate-900">Recall (Spam):</strong> Out of all actual Spam messages, how many were caught. High recall minimizes <em>False Negatives</em> (letting phishing/fraud reach the inbox).
            </p>
            <p>
              <strong className="text-slate-900">F1-Score:</strong> Harmonic mean of Precision and Recall, ideal for imbalanced spam classification.
            </p>
          </div>
          <div className="p-3.5 rounded-lg bg-amber-50/60 border border-amber-200/70 space-y-2">
            <div className="flex items-center gap-1.5 font-semibold text-amber-900">
              <ShieldAlert className="w-4 h-4 text-amber-600" />
              False Positives vs. False Negatives in Spam Detection
            </div>
            <p className="text-amber-950/80">
              A <strong>False Negative (FN)</strong> means a malicious or promotional spam SMS slips past the filter into a user&apos;s inbox. A <strong>False Positive (FP)</strong> means an important legitimate SMS (e.g., an OTP or appointment reminder) is wrongly quarantined.
            </p>
            <p className="text-amber-950/80">
              SpamShield ranks models using a composite of <strong>Spam F1-Score (45%)</strong>, <strong>Spam Recall (35%)</strong>, and <strong>Accuracy (20%)</strong> so we never blindly pick a high-accuracy model that misses spam.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
