import { useEffect, useState } from 'react';
import { FileDown, FileSpreadsheet, Loader2, CheckCircle2, FileText } from 'lucide-react';
import { api } from '../api/client';

export default function Reports({ modelsStatus }) {
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError('');
      try {
        const res = await api.getReports();
        if (active) setReport(res);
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
        Generating evaluation report...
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

  const ds = report?.dataset_information;
  const evals = report?.evaluation_metrics || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Evaluation Reports</h2>
          <p className="text-sm text-slate-500">
            Comprehensive academic &amp; production summary of dataset, preprocessing, and model evaluation
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <a href={api.getReportCsvUrl()} className="btn-secondary">
            <FileSpreadsheet className="w-4 h-4" />
            Download CSV
          </a>
          <a href={api.getReportPdfUrl()} className="btn-primary">
            <FileDown className="w-4 h-4" />
            Download PDF
          </a>
        </div>
      </div>

      {/* Report Document */}
      <div className="card-surface p-6 space-y-6">
        <div className="border-b border-slate-200 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <FileText className="w-5 h-5 text-teal-600" />
            <h3 className="text-base font-bold text-slate-900">{report.platform}</h3>
          </div>
          <span className="text-xs text-slate-400">
            Generated: {new Date(report.generated_at).toLocaleString()}
          </span>
        </div>

        {/* 1. Dataset Information */}
        <section className="space-y-2">
          <h4 className="text-sm font-semibold text-slate-900">1. Dataset Information</h4>
          {ds?.available ? (
            <p className="text-xs text-slate-600 leading-relaxed">
              Source: <strong>{ds.source}</strong>. Loaded{' '}
              <strong>{ds.total_records.toLocaleString()}</strong> raw SMS records (
              {ds.unique_records.toLocaleString()} unique after removing{' '}
              {ds.duplicate_records.toLocaleString()} duplicates). Class distribution:{' '}
              <strong>{ds.ham_count.toLocaleString()} Ham</strong> ({ds.ham_percentage}%) and{' '}
              <strong>{ds.spam_count.toLocaleString()} Spam</strong> ({ds.spam_percentage}%).
            </p>
          ) : (
            <p className="text-xs text-amber-700">Dataset not currently loaded.</p>
          )}
        </section>

        {/* 2. Preprocessing & Training Config */}
        <section className="space-y-2">
          <h4 className="text-sm font-semibold text-slate-900">
            2. Data Preprocessing &amp; Training Configuration
          </h4>
          <ul className="space-y-1.5 text-xs text-slate-600">
            {report.preprocessing_details.steps.map((step, i) => (
              <li key={i} className="flex items-start gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-teal-600 shrink-0 mt-0.5" />
                <span>{step}</span>
              </li>
            ))}
          </ul>
          <div className="mt-2 p-3 rounded-lg bg-slate-50 border border-slate-100 text-xs text-slate-600 flex flex-wrap gap-4">
            <span>
              Test Split: <strong>{(report.training_configuration.test_size * 100).toFixed(0)}%</strong>
            </span>
            <span>
              Random State: <strong>{report.training_configuration.random_state}</strong>
            </span>
            <span>
              Stratified: <strong>{report.training_configuration.stratified ? 'Yes' : 'No'}</strong>
            </span>
            {report.training_configuration.train_samples && (
              <span>
                Train / Test Samples:{' '}
                <strong>
                  {report.training_configuration.train_samples} /{' '}
                  {report.training_configuration.test_samples}
                </strong>
              </span>
            )}
          </div>
        </section>

        {/* 3. Model Descriptions */}
        <section className="space-y-2">
          <h4 className="text-sm font-semibold text-slate-900">3. Classifier Architectures</h4>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {report.model_descriptions.map((m) => (
              <div key={m.model_key} className="p-3.5 rounded-lg bg-slate-50 border border-slate-100">
                <span className="text-xs font-semibold text-slate-900 block">{m.model_name}</span>
                <span className="text-[11px] text-teal-700 font-medium block mt-0.5">
                  {m.algorithm_type}
                </span>
                <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">{m.description}</p>
              </div>
            ))}
          </div>
        </section>

        {/* 4. Evaluation Metrics & Confusion Matrices */}
        <section className="space-y-3">
          <h4 className="text-sm font-semibold text-slate-900">
            4. Evaluation Metrics &amp; Confusion Matrices
          </h4>
          {evals.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 uppercase">
                    <th className="py-2 pr-3">Model</th>
                    <th className="py-2 px-3 text-right">Accuracy</th>
                    <th className="py-2 px-3 text-right">Precision</th>
                    <th className="py-2 px-3 text-right">Recall</th>
                    <th className="py-2 px-3 text-right">F1-Score</th>
                    <th className="py-2 px-3 text-right">TN / FP / FN / TP</th>
                    <th className="py-2 pl-3 text-right">Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 tabular-nums">
                  {evals.map((m) => (
                    <tr key={m.model_key}>
                      <td className="py-2.5 pr-3 font-medium text-slate-900">{m.model_name}</td>
                      <td className="py-2.5 px-3 text-right">{(m.accuracy * 100).toFixed(2)}%</td>
                      <td className="py-2.5 px-3 text-right">{(m.precision * 100).toFixed(2)}%</td>
                      <td className="py-2.5 px-3 text-right">{(m.recall * 100).toFixed(2)}%</td>
                      <td className="py-2.5 px-3 text-right font-semibold text-teal-700">
                        {(m.f1_score * 100).toFixed(2)}%
                      </td>
                      <td className="py-2.5 px-3 text-right text-slate-600">
                        {m.confusion_matrix.tn} / {m.confusion_matrix.fp} / {m.confusion_matrix.fn} /{' '}
                        {m.confusion_matrix.tp}
                      </td>
                      <td className="py-2.5 pl-3 text-right text-slate-500">
                        {m.training_time_sec.toFixed(3)}s
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-xs text-slate-400">
              No trained models evaluated yet. Train models to populate this table.
            </p>
          )}
        </section>

        {/* 5. Conclusion */}
        <section className="space-y-2 pt-2 border-t border-slate-200">
          <h4 className="text-sm font-semibold text-slate-900">5. Conclusion</h4>
          <p className="text-xs text-slate-700 leading-relaxed bg-teal-50/50 border border-teal-200/70 p-4 rounded-lg">
            {report.conclusion}
          </p>
        </section>
      </div>
    </div>
  );
}
