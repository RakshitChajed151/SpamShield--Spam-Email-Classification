const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api';

async function request(path, options = {}) {
  const url = `${API_BASE}${path}`;
  const { headers, ...rest } = options;
  const response = await fetch(url, {
    ...rest,
    headers: {
      'Content-Type': 'application/json',
      ...(headers || {}),
    },
  });

  if (!response.ok) {
    let detail = `Request failed (${response.status})`;
    try {
      const errBody = await response.json();
      if (typeof errBody?.detail === 'string') detail = errBody.detail;
      else if (Array.isArray(errBody?.detail)) {
        detail = errBody.detail.map((d) => d.msg).join('; ');
      }
    } catch {
      // ignore parse failure
    }
    throw new Error(detail);
  }

  return response.json();
}

export const api = {
  getHealth: () => request('/health'),

  // Dataset
  getDatasetSummary: () => request('/dataset/summary'),
  downloadDataset: () => request('/dataset/download', { method: 'POST' }),
  getDatasetMessages: ({ search = '', label = 'all', page = 1, pageSize = 20, deduplicate = false } = {}) => {
    const params = new URLSearchParams({
      page: String(page),
      page_size: String(pageSize),
      deduplicate: String(deduplicate),
    });
    if (search) params.set('search', search);
    if (label && label !== 'all') params.set('label', label);
    return request(`/dataset/messages?${params.toString()}`);
  },
  getDatasetExportUrl: ({ search = '', label = 'all' } = {}) => {
    const params = new URLSearchParams();
    if (search) params.set('search', search);
    if (label && label !== 'all') params.set('label', label);
    return `${API_BASE}/dataset/export?${params.toString()}`;
  },

  // Analysis
  getAnalysisOverview: () => request('/analysis/overview'),
  getWordFrequency: (topN = 15) => request(`/analysis/word-frequency?top_n=${topN}`),

  // Models
  getModelsStatus: () => request('/models/status'),
  trainModel: (modelKey) =>
    request('/models/train', {
      method: 'POST',
      body: JSON.stringify({ model_key: modelKey }),
    }),
  trainAllModels: () =>
    request('/models/train-all', {
      method: 'POST',
    }),
  getModelsComparison: () => request('/models/compare'),

  // Prediction
  predictMessage: (message, modelKey) =>
    request('/predict', {
      method: 'POST',
      body: JSON.stringify({ message, model_key: modelKey }),
    }),
  predictEmail: ({ subject, sender, body, modelKey }) =>
    request('/predict/email', {
      method: 'POST',
      body: JSON.stringify({ subject, sender, body, model_key: modelKey }),
    }),

  // Reports
  getReports: () => request('/reports'),
  getReportCsvUrl: () => `${API_BASE}/reports/export/csv`,
  getReportPdfUrl: () => `${API_BASE}/reports/export/pdf`,
};
