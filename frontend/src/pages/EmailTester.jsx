import { useRef, useState } from 'react';
import {
  Mail,
  ShieldAlert,
  CheckCircle2,
  Send,
  Loader2,
  Upload,
  Sparkles,
  AlertCircle,
  AlertTriangle,
  Info,
  Cpu,
} from 'lucide-react';
import { api } from '../api/client';

const EMAIL_EXAMPLES = [
  {
    label: 'Bank Phishing Alert (Spam)',
    sender: 'security-alert@verify-bank-login.com',
    subject: 'URGENT: Your account has been suspended — Verify immediately',
    body: 'Dear Customer, we detected unauthorized login attempts. Click http://verify-secure-account.com/login to confirm your password and claim your protection bonus within 24 hours or your account will be permanently locked.',
  },
  {
    label: 'Prize / Promo Offer (Spam)',
    sender: 'rewards@mega-prize-center.net',
    subject: 'CONGRATULATIONS! You won a £1,000 Cash Prize!',
    body: 'You have been selected as this week’s lucky winner! Reply NOW or call 09061701461 to claim your FREE cash reward and gift voucher. Limited time offer!',
  },
  {
    label: 'Project Meeting Invite (Ham)',
    sender: 'ananya.sharma@university.edu',
    subject: 'Machine Learning Presentation — Slide Review Tomorrow',
    body: 'Hi team, I uploaded the updated confusion matrix charts to our shared folder. Can we meet at 3:30 PM tomorrow in Room 204 to rehearse the demo?',
  },
];

function parseEmlContent(rawText) {
  const normalized = rawText.replace(/\r\n/g, '\n');
  const splitIdx = normalized.indexOf('\n\n');
  const headerBlock = splitIdx !== -1 ? normalized.slice(0, splitIdx) : '';
  const bodyBlock = splitIdx !== -1 ? normalized.slice(splitIdx + 2) : normalized;

  const subjectMatch = headerBlock.match(/^Subject:\s*(.+)$/im);
  const fromMatch = headerBlock.match(/^From:\s*(.+)$/im);

  let sender = '';
  if (fromMatch) {
    const emailMatch = fromMatch[1].match(/<([^>]+)>/);
    sender = emailMatch ? emailMatch[1].trim() : fromMatch[1].trim();
  }

  return {
    subject: subjectMatch ? subjectMatch[1].trim() : '',
    sender,
    body: bodyBlock.trim(),
  };
}

export default function EmailTester({ modelsStatus, onRefreshStatus, onNavigate }) {
  const trainedModels = (modelsStatus?.models || []).filter((m) => m.status === 'trained');
  const [subject, setSubject] = useState('');
  const [sender, setSender] = useState('');
  const [body, setBody] = useState('');
  const [selectedModel, setSelectedModel] = useState(
    trainedModels[0]?.model_key || 'logistic_regression'
  );
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const fileInputRef = useRef(null);

  const effectiveModel =
    trainedModels.find((m) => m.model_key === selectedModel)?.model_key ||
    trainedModels[0]?.model_key ||
    '';

  function handleUploadEml(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const content = String(ev.target?.result || '');
      const parsed = parseEmlContent(content);
      setSubject(parsed.subject);
      setSender(parsed.sender);
      setBody(parsed.body);
      setResult(null);
      setError('');
    };
    reader.readAsText(file);
    e.target.value = '';
  }

  async function handleTestEmail(e) {
    e.preventDefault();
    if (!body.trim()) return;
    setLoading(true);
    setError('');
    setResult(null);
    try {
      const res = await api.predictEmail({
        subject,
        sender,
        body,
        modelKey: effectiveModel,
      });
      setResult(res);
      await onRefreshStatus();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Email Spam Tester</h2>
          <p className="text-sm text-slate-500">
            Test any email (Subject, Sender &amp; Body, or upload a .eml file) with multi-model consensus and phishing signal checks
          </p>
        </div>

        <div>
          <input
            ref={fileInputRef}
            type="file"
            accept=".eml,.txt"
            onChange={handleUploadEml}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="btn-secondary"
          >
            <Upload className="w-4 h-4" />
            Upload .eml / .txt
          </button>
        </div>
      </div>

      {trainedModels.length === 0 ? (
        <div className="card-surface p-8 text-center space-y-4">
          <Cpu className="w-10 h-10 text-slate-300 mx-auto" />
          <div>
            <h3 className="text-base font-semibold text-slate-900">No Trained Models Available</h3>
            <p className="text-xs text-slate-500 mt-1">
              Train at least one classifier before testing emails.
            </p>
          </div>
          <button onClick={() => onNavigate('training')} className="btn-primary">
            Go to Model Training
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          {/* Email Form */}
          <div className="lg:col-span-3 space-y-5">
            <form onSubmit={handleTestEmail} className="card-surface p-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                  Primary Classifier
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {trainedModels.map((m) => (
                    <button
                      type="button"
                      key={m.model_key}
                      onClick={() => setSelectedModel(m.model_key)}
                      className={`p-3 rounded-lg border text-left transition-all ${
                        effectiveModel === m.model_key
                          ? 'border-teal-500 bg-teal-50/70 ring-2 ring-teal-500/20'
                          : 'border-slate-200 bg-white hover:bg-slate-50'
                      }`}
                    >
                      <span className="text-xs font-semibold text-slate-900 block truncate">
                        {m.model_name}
                      </span>
                      {m.metrics && (
                        <span className="text-[11px] text-slate-500 mt-0.5 block">
                          F1: {(m.metrics.f1_score * 100).toFixed(1)}%
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                    From (Optional)
                  </label>
                  <input
                    type="text"
                    value={sender}
                    onChange={(e) => setSender(e.target.value)}
                    placeholder="sender@example.com"
                    className="w-full px-3 py-2 text-sm bg-slate-50/60 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                    Subject
                  </label>
                  <input
                    type="text"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="Email subject line..."
                    className="w-full px-3 py-2 text-sm bg-slate-50/60 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                  Email Body
                </label>
                <textarea
                  rows={6}
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  placeholder="Paste the email content you want to test..."
                  className="w-full p-3.5 text-sm bg-slate-50/60 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500 resize-y"
                />
                <div className="flex items-center justify-between mt-1.5 text-xs text-slate-400">
                  <span>{body.length} characters</span>
                  {(subject || sender || body) && (
                    <button
                      type="button"
                      onClick={() => {
                        setSubject('');
                        setSender('');
                        setBody('');
                        setResult(null);
                        setError('');
                      }}
                      className="text-slate-500 hover:text-slate-800"
                    >
                      Clear Email
                    </button>
                  )}
                </div>
              </div>

              {error && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={loading || !body.trim() || !effectiveModel}
                className="btn-primary w-full py-2.5"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Scanning Email...
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    Test Email for Spam
                  </>
                )}
              </button>
            </form>

            {/* Email Examples */}
            <div className="card-surface p-5">
              <div className="flex items-center gap-2 mb-3">
                <Sparkles className="w-4 h-4 text-teal-600" />
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-600">
                  Sample Emails for Testing
                </h3>
              </div>
              <div className="grid grid-cols-1 gap-2.5">
                {EMAIL_EXAMPLES.map((ex, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      setSender(ex.sender);
                      setSubject(ex.subject);
                      setBody(ex.body);
                      setResult(null);
                      setError('');
                    }}
                    className="p-3 rounded-lg border border-slate-200 bg-slate-50/60 hover:bg-slate-100 text-left transition-colors"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-900">{ex.label}</span>
                      <span className="text-[11px] text-slate-400 font-mono truncate">{ex.sender}</span>
                    </div>
                    <span className="text-xs text-slate-700 font-medium block mt-1 truncate">
                      {ex.subject}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Result Panel */}
          <div className="lg:col-span-2">
            {result ? (
              <div
                className={`card-surface p-5 border-2 space-y-4 ${
                  result.prediction === 'SPAM'
                    ? 'border-red-300 bg-red-50/40'
                    : 'border-emerald-300 bg-emerald-50/40'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Email Verdict
                  </span>
                  <span className="text-xs text-slate-500">{result.model_name}</span>
                </div>

                <div className="flex items-center gap-3">
                  <div
                    className={`p-3 rounded-xl ${
                      result.prediction === 'SPAM'
                        ? 'bg-red-100 text-red-600'
                        : 'bg-emerald-100 text-emerald-600'
                    }`}
                  >
                    {result.prediction === 'SPAM' ? (
                      <ShieldAlert className="w-7 h-7" />
                    ) : (
                      <CheckCircle2 className="w-7 h-7" />
                    )}
                  </div>
                  <div>
                    <span
                      className={`text-2xl font-bold tracking-tight ${
                        result.prediction === 'SPAM' ? 'text-red-700' : 'text-emerald-700'
                      }`}
                    >
                      {result.prediction}
                    </span>
                    {result.probability_supported && result.confidence !== null && (
                      <p className="text-xs text-slate-600 mt-0.5">
                        Confidence: <strong>{(result.confidence * 100).toFixed(2)}%</strong>
                      </p>
                    )}
                  </div>
                </div>

                {/* Probability Bars */}
                {result.probability_supported &&
                  result.spam_probability !== null &&
                  result.ham_probability !== null && (
                    <div className="space-y-2.5 bg-white p-3.5 rounded-lg border border-slate-200/80">
                      <div>
                        <div className="flex justify-between text-xs mb-1">
                          <span className="font-medium text-red-700">Spam Probability</span>
                          <span className="tabular-nums font-semibold">
                            {(result.spam_probability * 100).toFixed(2)}%
                          </span>
                        </div>
                        <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-red-500 rounded-full"
                            style={{ width: `${result.spam_probability * 100}%` }}
                          />
                        </div>
                      </div>
                      <div>
                        <div className="flex justify-between text-xs mb-1">
                          <span className="font-medium text-emerald-700">Ham Probability</span>
                          <span className="tabular-nums font-semibold">
                            {(result.ham_probability * 100).toFixed(2)}%
                          </span>
                        </div>
                        <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-emerald-500 rounded-full"
                            style={{ width: `${result.ham_probability * 100}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  )}

                {/* Multi-Model Consensus */}
                {result.model_consensus && result.model_consensus.length > 0 && (
                  <div className="p-3.5 rounded-lg bg-white border border-slate-200/80">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 block mb-2">
                      Multi-Model Consensus
                    </span>
                    <div className="space-y-1.5">
                      {result.model_consensus.map((mc) => (
                        <div
                          key={mc.model_key}
                          className="flex items-center justify-between text-xs py-1 border-b last:border-b-0 border-slate-100"
                        >
                          <span className="text-slate-700 font-medium">{mc.model_name}</span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                              mc.prediction === 'SPAM'
                                ? 'bg-red-50 text-red-700'
                                : 'bg-emerald-50 text-emerald-700'
                            }`}
                          >
                            {mc.prediction}
                            {mc.confidence !== null ? ` · ${(mc.confidence * 100).toFixed(0)}%` : ''}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Email Risk Signals */}
                {result.email_signals && result.email_signals.length > 0 && (
                  <div className="p-3.5 rounded-lg bg-white border border-slate-200/80">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 block mb-2">
                      Email Risk Signals
                    </span>
                    <div className="space-y-1.5">
                      {result.email_signals.map((sig, i) => (
                        <div key={i} className="flex items-start gap-2 text-xs">
                          {sig.severity === 'warning' ? (
                            <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                          ) : sig.severity === 'ok' ? (
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                          ) : (
                            <Info className="w-3.5 h-3.5 text-blue-600 shrink-0 mt-0.5" />
                          )}
                          <span className="text-slate-700">{sig.label}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Influential Terms */}
                {result.influential_terms && result.influential_terms.length > 0 && (
                  <div className="p-3.5 rounded-lg bg-white border border-slate-200/80">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 block mb-2">
                      Influential Terms
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {result.influential_terms.map((t, idx) => (
                        <span
                          key={idx}
                          className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium border ${
                            t.direction === 'spam'
                              ? 'bg-red-50 text-red-700 border-red-200'
                              : 'bg-teal-50 text-teal-700 border-teal-200'
                          }`}
                        >
                          <span>{t.term}</span>
                          <span className="text-[10px] opacity-75">
                            ({t.score > 0 ? '+' : ''}
                            {t.score.toFixed(2)})
                          </span>
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="card-surface p-8 text-center h-full flex flex-col items-center justify-center text-slate-400">
                <Mail className="w-10 h-10 text-slate-300 mb-3" />
                <p className="text-sm font-medium text-slate-600">Ready to Scan Your Email</p>
                <p className="text-xs mt-1 max-w-xs">
                  Paste an email, upload a <code className="px-1 bg-slate-100 rounded">.eml</code> file, or pick a sample email to check multi-model consensus and phishing signals.
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
