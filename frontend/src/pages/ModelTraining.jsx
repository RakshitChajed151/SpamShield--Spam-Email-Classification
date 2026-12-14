import { useState } from 'react';
import {
  Cpu,
  Play,
  CheckCircle2,
  Loader2,
  AlertCircle,
  Layers,
  Clock,
} from 'lucide-react';
import { api } from '../api/client';
import DatasetMissingBanner from '../components/DatasetMissingBanner';

const PIPELINE_STEPS = [
  'Load UCI SMS Spam Collection',
  'Normalize text, URLs, numbers & currency',
  'Remove duplicate records & encode labels',
  'Stratified 80/20 train/test split (seed=42)',
  'Fit TF-IDF Vectorizer on training split only',
  'Train classifier & evaluate on held-out test set',
  'Persist .joblib pipeline & evaluation JSON',
];

export default function ModelTraining({
  datasetSummary,
  modelsStatus,
  onRefreshStatus,
  onDownloadDataset,
  downloadingDataset,
  downloadError,
  onNavigate,
}) {
  const [trainingKey, setTrainingKey] = useState(null); // 'all' or model_key
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const available = Boolean(datasetSummary?.available);
  const models = modelsStatus?.models || [];

  async function handleTrainOne(modelKey) {
    setTrainingKey(modelKey);
    setError('');
    setSuccessMsg('');
    try {
      const res = await api.trainModel(modelKey);
      const trained = res.trained_models?.[0];
      setSuccessMsg(
        `Trained ${trained.model_name} — Accuracy: ${(trained.accuracy * 100).toFixed(2)}%, F1: ${(
          trained.f1_score * 100
        ).toFixed(2)}% (${trained.training_time_sec.toFixed(3)}s)`
      );
      await onRefreshStatus();
    } catch (err) {
      setError(err.message);
    } finally {
      setTrainingKey(null);
    }
  }

  async function handleTrainAll() {
    setTrainingKey('all');
    setError('');
    setSuccessMsg('');
    try {
      const res = await api.trainAllModels();
      const best = res.best_model;
      setSuccessMsg(
        `Successfully trained all 3 classifiers on ${res.split_config.train_samples} training samples. ` +
          (best ? `Recommended model: ${best.model_name} (F1 ${(best.f1_score * 100).toFixed(2)}%).` : '')
      );
      await onRefreshStatus();
    } catch (err) {
      setError(err.message);
    } finally {
      setTrainingKey(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Model Training Pipeline</h2>
          <p className="text-sm text-slate-500">
            Train and persist TF-IDF + Scikit-learn classifiers with zero data leakage
          </p>
        </div>

        <button
          onClick={handleTrainAll}
          disabled={!available || trainingKey !== null}
          className="btn-primary"
        >
          {trainingKey === 'all' ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Training All Models...
            </>
          ) : (
            <>
              <Play className="w-4 h-4" />
              Train All Models
            </>
          )}
        </button>
      </div>

      {!available && (
        <DatasetMissingBanner
          onDownload={onDownloadDataset}
          downloading={downloadingDataset}
          error={downloadError}
        />
      )}

      {error && (
        <div className="card-surface p-4 border-red-200 bg-red-50 flex items-start gap-2.5 text-xs text-red-700">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {successMsg && (
        <div className="card-surface p-4 border-emerald-200 bg-emerald-50 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-emerald-800">
          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />
            <span>{successMsg}</span>
          </div>
          <button
            onClick={() => onNavigate('comparison')}
            className="text-xs font-semibold text-teal-700 hover:text-teal-800 underline shrink-0"
          >
            View Comparison →
          </button>
        </div>
      )}

      {/* Three Classifier Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {models.map((m) => {
          const isBusy = trainingKey === m.model_key || trainingKey === 'all';
          const isTrained = m.status === 'trained';

          return (
            <div key={m.model_key} className="card-surface p-5 flex flex-col justify-between">
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="p-2.5 rounded-lg bg-navy-900 text-teal-300">
                    <Cpu className="w-5 h-5" />
                  </div>
                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${
                      isBusy
                        ? 'bg-blue-50 text-blue-700 border-blue-200'
                        : isTrained
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : 'bg-slate-100 text-slate-600 border-slate-200'
                    }`}
                  >
                    {isBusy ? (
                      <>
                        <Loader2 className="w-3 h-3 animate-spin" />
                        Training
                      </>
                    ) : isTrained ? (
                      <>
                        <CheckCircle2 className="w-3 h-3" />
                        Trained
                      </>
                    ) : (
                      'Not Trained'
                    )}
                  </span>
                </div>

                <h3 className="text-base font-semibold text-slate-900 mt-4">{m.model_name}</h3>
                <p className="text-xs font-medium text-teal-700 mt-0.5">{m.algorithm_type}</p>
                <p className="text-xs text-slate-600 mt-2.5 leading-relaxed">{m.description}</p>

                {m.metrics && (
                  <div className="mt-4 pt-4 border-t border-slate-100 grid grid-cols-2 gap-2 text-xs">
                    <div className="p-2 rounded bg-slate-50">
                      <span className="text-slate-500 block">Accuracy</span>
                      <span className="font-semibold text-slate-900 tabular-nums">
                        {(m.metrics.accuracy * 100).toFixed(2)}%
                      </span>
                    </div>
                    <div className="p-2 rounded bg-slate-50">
                      <span className="text-slate-500 block">Spam F1</span>
                      <span className="font-semibold text-teal-700 tabular-nums">
                        {(m.metrics.f1_score * 100).toFixed(2)}%
                      </span>
                    </div>
                    <div className="p-2 rounded bg-slate-50">
                      <span className="text-slate-500 block">Spam Recall</span>
                      <span className="font-semibold text-slate-900 tabular-nums">
                        {(m.metrics.recall * 100).toFixed(2)}%
                      </span>
                    </div>
                    <div className="p-2 rounded bg-slate-50">
                      <span className="text-slate-500 block">Train Time</span>
                      <span className="font-semibold text-slate-900 tabular-nums flex items-center gap-1">
                        <Clock className="w-3 h-3 text-slate-400" />
                        {m.metrics.training_time_sec.toFixed(3)}s
                      </span>
                    </div>
                  </div>
                )}
              </div>

              <button
                onClick={() => handleTrainOne(m.model_key)}
                disabled={!available || trainingKey !== null}
                className="btn-secondary w-full mt-5"
              >
                {isBusy ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Training...
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4" />
                    {isTrained ? 'Retrain Model' : 'Train Model'}
                  </>
                )}
              </button>
            </div>
          );
        })}
      </div>

      {/* Pipeline Architecture Card */}
      <div className="card-surface p-5">
        <div className="flex items-center gap-2 mb-4">
          <Layers className="w-4 h-4 text-teal-600" />
          <h3 className="text-sm font-semibold text-slate-900">
            Reproducible Scikit-learn Pipeline (Data-Leakage Free)
          </h3>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {PIPELINE_STEPS.map((step, idx) => (
            <div
              key={idx}
              className="p-3 rounded-lg bg-slate-50 border border-slate-100 flex items-start gap-2.5 text-xs"
            >
              <span className="w-5 h-5 rounded-full bg-navy-900 text-white font-semibold flex items-center justify-center shrink-0 text-[11px]">
                {idx + 1}
              </span>
              <span className="text-slate-700 leading-snug">{step}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
