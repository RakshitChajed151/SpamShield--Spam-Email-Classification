import { useRef, useState } from 'react';
import {
  ShieldAlert,
  CheckCircle2,
  Send,
  Loader2,
  Sparkles,
  AlertCircle,
  AlertTriangle,
  Info,
  Cpu,
  Mail,
  MessageSquare,
  Upload,
} from 'lucide-react';
import { api } from '../api/client';

const SMS_EXAMPLES = [
  {
    label: 'Prize Scam (Spam)',
    text: 'CONGRATULATIONS! You have been selected to win a £1000 cash prize or a brand new iPhone. Call 09061701461 NOW to claim! Valid 24hrs only.',
  },
  {
    label: 'Urgent Account Phish (Spam)',
    text: 'URGENT: Your bank account has been suspended due to unusual activity. Verify your PIN immediately at http://verify-secure-login.com',
  },
  {
    label: 'Casual Reply (Ham)',
    text: 'Hey, are we still meeting at the library at 4pm to review the machine learning slides?',
  },
  {
    label: 'Delivery Update (Ham)',
    text: 'Hi mom, just landed safely in Bangalore. Will call you once I reach the hotel.',
  },
];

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

export default function SpamDetector({ modelsStatus, onRefreshStatus, onNavigate }) {
  const trainedModels = (modelsStatus?.models || []).filter((m) => m.status === 'trained');
  const [mode, setMode] = useState('sms'); // 'sms' | 'email'
  const [message, setMessage] = useState('');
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

  function switchMode(nextMode) {
    setMode(nextMode);
    setResult(null);
    setError('');
  }

  function handleUploadEml(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const parsed = parseEmlContent(String(ev.target?.result || ''));
      setSubject(parsed.subject);
      setSender(parsed.sender);
      setBody(parsed.body);
      setResult(null);
      setError('');
    };
    reader.readAsText(file);
    e.target.value = '';
  }

  async function handleAnalyze(e) {
    e.preventDefault();
    if (mode === 'sms' && !message.trim()) return;
    if (mode === 'email' && !body.trim()) return;

    setLoading(true);
    setError('');
    setResult(null);
    try {
      const res =
        mode === 'sms'
          ? await api.predictMessage(message, effectiveModel)
          : await api.predictEmail({ subject, sender, body, modelKey: effectiveModel });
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
          <h2 className="text-xl font-bold text-slate-900">Real-Time Spam Detector</h2>
          <p className="text-sm text-slate-500">
            Classify SMS messages or test full emails using your trained TF-IDF machine learning models
          </p>
        </div>

        {/* Mode Switcher */}
        <div className="inline-flex p-1 rounded-lg bg-slate-200/70 border border-slate-200 self-start">
          <button
            type="button"
            onClick={() => switchMode('sms')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-all ${
              mode === 'sms'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5" />
            SMS / Text
          </button>
          <button
            type="button"
            onClick={() => switchMode('email')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-all ${
              mode === 'email'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Mail className="w-3.5 h-3.5" />
            Email / .eml
          </button>
        </div>
      </div>

      {trainedModels.length === 0 ? (
        <div className="card-surface p-8 text-center space-y-4">
          <Cpu className="w-10 h-10 text-slate-300 mx-auto" />
          <div>
            <h3 className="text-base font-semibold text-slate-900">No Trained Models Available</h3>
            <p className="text-xs text-slate-500 mt-1">
              Train at least one classifier before running real-time spam predictions.
            </p>
          </div>
          <button onClick={() => onNavigate('training')} className="btn-primary">
            Go to Model Training
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          {/* Input Panel */}
          <div className="lg:col-span-3 space-y-5">
            <form onSubmit={handleAnalyze} className="card-surface p-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                  Select Trained Classifier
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

              {mode === 'sms' ? (
                <div>
                  <label
                    htmlFor="sms-input"
                    className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2"
                  >
                    Message Text
                  </label>
                  <textarea
                    id="sms-input"
                    rows={5}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Enter or paste an SMS message to classify..."
                    className="w-full p-3.5 text-sm bg-slate-50/60 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500 resize-y"
                  />
                  <div className="flex items-center justify-between mt-2 text-xs text-slate-400">
                    <span>{message.length} characters</span>
                    {message && (
                      <button
                        type="button"
                        onClick={() => {
                          setMessage('');
                          setResult(null);
                          setError('');
                        }}
                        className="text-slate-500 hover:text-slate-800"
                      >
                        Clear
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                <>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Email Details
                    </span>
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
                        className="text-xs font-medium text-teal-700 hover:text-teal-800 inline-flex items-center gap-1"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        Load .eml / .txt
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-medium text-slate-500 mb-1">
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
                      <label className="block text-[11px] font-medium text-slate-500 mb-1">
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
                    <label className="block text-[11px] font-medium text-slate-500 mb-1">
                      Email Body
                    </label>
                    <textarea
                      rows={5}
                      value={body}
                      onChange={(e) => setBody(e.target.value)}
                      placeholder="Paste the email content to scan..."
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
                </>
              )}

              {error && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={
                  loading ||
                  !effectiveModel ||
                  (mode === 'sms' ? !message.trim() : !body.trim())
                }
                className="btn-primary w-full py-2.5"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    {mode === 'sms' ? 'Analyzing Message...' : 'Scanning Email...'}
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    {mode === 'sms' ? 'Analyze Message' : 'Analyze Email'}
                  </>
                )}
              </button>
            </form>

            {/* Quick Examples */}
            <div className="card-surface p-5">
              <div className="flex items-center gap-2 mb-3">
                <Sparkles className="w-4 h-4 text-teal-600" />
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-600">
                  {mode === 'sms' ? 'Quick Test Examples' : 'Sample Emails for Testing'}
                </h3>
              </div>

              {mode === 'sms' ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {SMS_EXAMPLES.map((ex, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => {
                        setMessage(ex.text);
                        setResult(null);
                        setError('');
                      }}
                      className="p-3 rounded-lg border border-slate-200 bg-slate-50/60 hover:bg-slate-100 text-left transition-colors"
                    >
                      <span className="text-xs font-semibold text-slate-800 block">
                        {ex.label}
                      </span>
                      <span className="text-[11px] text-slate-500 line-clamp-2 mt-1 block">
                        {ex.text}
                      </span>
                    </button>
                  ))}
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-2.5">
                  {EMAIL_EXAMPLES.map((ex, i) => (
                    <button
                      key={i}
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
                        <span className="text-[11px] text-slate-400 font-mono truncate">
                          {ex.sender}
                        </span>
                      </div>
                      <span className="text-xs text-slate-700 font-medium block mt-1 truncate">
                        {ex.subject}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Prediction Result Panel */}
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
                    Classification Result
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
                            className="h-full bg-red-500 rounded-full transition-all"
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
                            className="h-full bg-emerald-500 rounded-full transition-all"
                            style={{ width: `${result.ham_probability * 100}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  )}

                {/* Multi-Model Consensus (shown in Email mode) */}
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

                {/* Email Risk Signals (shown in Email mode) */}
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

                {/* Explanation */}
                <div className="p-3.5 rounded-lg bg-white border border-slate-200/80">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 block mb-1">
                    Explanation
                  </span>
                  <p className="text-xs text-slate-700 leading-relaxed">{result.explanation}</p>
                </div>

                {/* Influential Words */}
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
                <ShieldAlert className="w-10 h-10 text-slate-300 mb-3" />
                <p className="text-sm font-medium text-slate-600">Ready to Analyze</p>
                <p className="text-xs mt-1 max-w-xs">
                  {mode === 'sms'
                    ? 'Enter a message on the left or pick an example to see live classification, probabilities, and influential terms.'
                    : 'Paste an email, load a .eml file, or pick a sample email to check multi-model consensus and phishing signals.'}
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
