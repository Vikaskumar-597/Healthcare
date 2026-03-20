import { useState } from 'react'
import { submitTriage } from '../api/triage'
import { useToast } from '../context/ToastContext'
import ProgressBar from '../components/ProgressBar'
import { URGENCY_CLASS } from '../utils/constants'
import './TriageForm.css'

// Symptoms grouped by category with severity weights
const SYMPTOM_CATEGORIES = [
  {
    label: '🚨 Critical',
    color: '#ef4444',
    symptoms: ['chest_pain', 'unconscious', 'stroke', 'heart_attack', 'bleeding_heavy', 'vomiting_blood'],
  },
  {
    label: '⚠️ Serious',
    color: '#f59e0b',
    symptoms: ['shortness_of_breath', 'severe_pain', 'head_injury', 'burn_severe', 'allergic_reaction'],
  },
  {
    label: '🟡 Moderate',
    color: '#3b82f6',
    symptoms: ['fever_high', 'fracture', 'abdominal_pain'],
  },
  {
    label: '✅ Mild',
    color: '#10b981',
    symptoms: ['mild_fever', 'cough', 'cold', 'headache', 'rash', 'minor_cut'],
  },
]

const SYMPTOM_WEIGHTS = {
  chest_pain: 40, unconscious: 50, stroke: 50, heart_attack: 50,
  bleeding_heavy: 45, vomiting_blood: 45, shortness_of_breath: 35,
  severe_pain: 30, head_injury: 35, burn_severe: 35, allergic_reaction: 30,
  fever_high: 25, fracture: 25, abdominal_pain: 20,
  mild_fever: 10, cough: 8, cold: 5, headache: 10, rash: 5, minor_cut: 5,
}

const getUrgencyFromScore = (score) => {
  if (score >= 75) return 'CRITICAL'
  if (score >= 40) return 'HIGH'
  if (score >= 20) return 'MEDIUM'
  return 'LOW'
}

const URGENCY_CONFIG = {
  CRITICAL: { color: '#7c3aed', bg: 'rgba(124,58,237,0.12)', border: 'rgba(124,58,237,0.4)', msg: '🟣 Immediate life support required!' },
  HIGH:     { color: '#ef4444', bg: 'rgba(239,68,68,0.12)',  border: 'rgba(239,68,68,0.4)',  msg: '🚨 Seek emergency care immediately!' },
  MEDIUM:   { color: '#f59e0b', bg: 'rgba(245,158,11,0.12)', border: 'rgba(245,158,11,0.4)', msg: '⚠️ Visit a clinic or doctor soon.' },
  LOW:      { color: '#10b981', bg: 'rgba(16,185,129,0.12)', border: 'rgba(16,185,129,0.4)', msg: '✅ Home care may be sufficient.' },
}

export default function TriageForm() {
  const toast = useToast()
  const [form, setForm] = useState({ patient_name: '', patient_age: '', patient_gender: '', contact_number: '', symptoms: [], notes: '' })
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [step, setStep] = useState(1) // 1=patient info, 2=symptoms, 3=notes

  const toggleSymptom = (s) =>
    setForm(p => ({ ...p, symptoms: p.symptoms.includes(s) ? p.symptoms.filter(x => x !== s) : [...p.symptoms, s] }))

  const handleChange = (e) => setForm(p => ({ ...p, [e.target.name]: e.target.value }))

  // Live score preview
  const liveScore = Math.min(100, form.symptoms.reduce((s, sym) => s + (SYMPTOM_WEIGHTS[sym] || 15), 0))
  const liveUrgency = getUrgencyFromScore(liveScore)
  const urgencyCfg = URGENCY_CONFIG[liveUrgency]

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.patient_name.trim()) { setError('Patient name is required'); return }
    if (!form.patient_age || form.patient_age < 0 || form.patient_age > 150) { setError('Valid age required'); return }
    if (form.symptoms.length === 0) { setError('Select at least one symptom'); return }
    setError(''); setResult(null); setLoading(true)
    try {
      const data = await submitTriage(form.symptoms, form.notes, form.patient_name, parseInt(form.patient_age), form.patient_gender, form.contact_number)
      setResult(data)
      toast.success('Triage assessment completed!')
      setForm({ patient_name: '', patient_age: '', patient_gender: '', contact_number: '', symptoms: [], notes: '' })
      setStep(1)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch (err) {
      const msg = err.response?.data?.detail || err.message || 'Submission failed'
      setError(msg); toast.error(msg)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="triage-page">

      {/* ── Page Header ── */}
      <div className="triage-header">
        <div>
          <h1>🩺 Smart Triage Assessment</h1>
          <p>AI-powered urgency scoring based on symptoms</p>
        </div>
        {form.symptoms.length > 0 && (
          <div className="live-score-badge" style={{ '--uc': urgencyCfg.color, '--ub': urgencyCfg.bg, '--ubr': urgencyCfg.border }}>
            <span className="lsb-label">Live Score</span>
            <span className="lsb-score">{liveScore}</span>
            <span className={`badge ${URGENCY_CLASS[liveUrgency]}`}>{liveUrgency}</span>
          </div>
        )}
      </div>

      {/* ── Result Card ── */}
      {result && (
        <div className="result-card" style={{ '--rc': URGENCY_CONFIG[result.urgency]?.color, '--rb': URGENCY_CONFIG[result.urgency]?.bg, '--rbr': URGENCY_CONFIG[result.urgency]?.border }}>
          <div className="rc-top">
            <div className="rc-title">
              <span className="rc-check">📋</span>
              <h2>Assessment Complete</h2>
            </div>
            <button className="rc-close" onClick={() => setResult(null)}>✕</button>
          </div>

          <div className="rc-patient">
            <span className="rc-avatar">{result.patient_name?.[0]?.toUpperCase() || '?'}</span>
            <div>
              <strong>{result.patient_name}</strong>
              <span>{result.patient_age}y {result.patient_gender && `· ${result.patient_gender}`}</span>
            </div>
          </div>

          <div className="rc-scores">
            <div className="rc-score-item">
              <span className="rc-score-label">Urgency</span>
              <span className={`badge ${URGENCY_CLASS[result.urgency]}`}>{result.urgency}</span>
            </div>
            <div className="rc-score-item">
              <span className="rc-score-label">Priority Score</span>
              <span className="rc-score-num">{result.score}<small>/100</small></span>
            </div>
          </div>

          <ProgressBar
            value={result.score}
            variant={result.urgency === 'CRITICAL' || result.urgency === 'HIGH' ? 'danger' : result.urgency === 'MEDIUM' ? 'warning' : 'success'}
            showLabel
          />

          <div className="rc-message" style={{ borderColor: URGENCY_CONFIG[result.urgency]?.color }}>
            {URGENCY_CONFIG[result.urgency]?.msg}
          </div>

          <div className="rc-details">
            {result.suggested_department && (
              <div className="rc-detail-item">
                <span className="rc-detail-icon">🏥</span>
                <div><strong>Department</strong><p>{result.suggested_department}</p></div>
              </div>
            )}
            {result.clinical_terminology && (
              <div className="rc-detail-item">
                <span className="rc-detail-icon">🔬</span>
                <div><strong>Clinical Terms</strong><p>{result.clinical_terminology}</p></div>
              </div>
            )}
            {result.ai_summary && (
              <div className="rc-detail-item">
                <span className="rc-detail-icon">🤖</span>
                <div><strong>AI Summary</strong><p>{result.ai_summary}</p></div>
              </div>
            )}
          </div>

          <p className="rc-time">Submitted: {new Date(result.created_at).toLocaleString()}</p>
        </div>
      )}

      {/* ── Step Indicator ── */}
      <div className="step-indicator">
        {['Patient Info', 'Symptoms', 'Notes & Submit'].map((label, i) => (
          <div key={i} className={`step-item ${step === i + 1 ? 'active' : step > i + 1 ? 'done' : ''}`} onClick={() => setStep(i + 1)}>
            <div className="step-circle">{step > i + 1 ? '✓' : i + 1}</div>
            <span className="step-label">{label}</span>
            {i < 2 && <div className="step-line" />}
          </div>
        ))}
      </div>

      {/* ── Form ── */}
      <form onSubmit={handleSubmit} className="triage-form">
        {error && <div className="triage-error">{error}</div>}

        {/* Step 1 – Patient Info */}
        {step === 1 && (
          <div className="triage-step">
            <div className="ts-header">
              <h3>👤 Patient Information</h3>
              <p>Enter the patient's basic details</p>
            </div>
            <div className="form-grid-2">
              <div className="form-field">
                <label>Full Name *</label>
                <input type="text" name="patient_name" value={form.patient_name} onChange={handleChange} placeholder="e.g. John Doe" required />
              </div>
              <div className="form-field">
                <label>Age *</label>
                <input type="number" name="patient_age" value={form.patient_age} onChange={handleChange} min="0" max="150" placeholder="e.g. 45" required />
              </div>
              <div className="form-field">
                <label>Gender</label>
                <select name="patient_gender" value={form.patient_gender} onChange={handleChange}>
                  <option value="">Select gender</option>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <div className="form-field">
                <label>Contact Number</label>
                <input type="tel" name="contact_number" value={form.contact_number} onChange={handleChange} placeholder="+91 98765 43210" />
              </div>
            </div>
            <button type="button" className="btn-next-step" onClick={() => { if (!form.patient_name || !form.patient_age) { setError('Name and age are required'); return } setError(''); setStep(2) }}>
              Next: Select Symptoms →
            </button>
          </div>
        )}

        {/* Step 2 – Symptoms */}
        {step === 2 && (
          <div className="triage-step">
            <div className="ts-header">
              <h3>🩺 Symptoms <span className="symptom-count">{form.symptoms.length} selected</span></h3>
              <p>Select all symptoms the patient is experiencing</p>
            </div>

            {SYMPTOM_CATEGORIES.map(cat => (
              <div key={cat.label} className="symptom-category">
                <div className="sc-label" style={{ '--cc': cat.color }}>{cat.label}</div>
                <div className="symptom-grid">
                  {cat.symptoms.map(s => {
                    const checked = form.symptoms.includes(s)
                    return (
                      <button
                        key={s}
                        type="button"
                        className={`symptom-chip ${checked ? 'checked' : ''}`}
                        onClick={() => toggleSymptom(s)}
                        style={checked ? { '--sc': cat.color } : {}}
                      >
                        {checked ? '✓ ' : ''}{s.replace(/_/g, ' ')}
                      </button>
                    )
                  })}
                </div>
              </div>
            ))}

            {/* Live Preview */}
            {form.symptoms.length > 0 && (
              <div className="live-preview" style={{ '--lc': urgencyCfg.color, '--lb': urgencyCfg.bg, '--lbr': urgencyCfg.border }}>
                <div className="lp-row">
                  <span>Live Urgency Estimate</span>
                  <span className={`badge ${URGENCY_CLASS[liveUrgency]}`}>{liveUrgency}</span>
                </div>
                <ProgressBar value={liveScore} variant={liveUrgency === 'CRITICAL' || liveUrgency === 'HIGH' ? 'danger' : liveUrgency === 'MEDIUM' ? 'warning' : 'success'} showLabel />
                <p className="lp-msg">{urgencyCfg.msg}</p>
              </div>
            )}

            <div className="step-nav">
              <button type="button" className="btn-prev-step" onClick={() => setStep(1)}>← Back</button>
              <button type="button" className="btn-next-step" onClick={() => { if (form.symptoms.length === 0) { setError('Select at least one symptom'); return } setError(''); setStep(3) }}>
                Next: Notes & Submit →
              </button>
            </div>
          </div>
        )}

        {/* Step 3 – Notes & Submit */}
        {step === 3 && (
          <div className="triage-step">
            <div className="ts-header">
              <h3>📝 Additional Notes</h3>
              <p>Any extra information about the patient's condition</p>
            </div>

            <div className="form-field">
              <label>Notes (optional)</label>
              <textarea
                name="notes"
                value={form.notes}
                onChange={handleChange}
                rows={4}
                placeholder="Describe symptom duration, severity, medical history, allergies, or any other relevant information..."
              />
            </div>

            {/* Summary */}
            <div className="submit-summary">
              <h4>📋 Submission Summary</h4>
              <div className="ss-row"><span>Patient</span><strong>{form.patient_name}, {form.patient_age}y {form.patient_gender && `(${form.patient_gender})`}</strong></div>
              <div className="ss-row"><span>Symptoms</span><strong>{form.symptoms.length} selected</strong></div>
              <div className="ss-row"><span>Estimated Urgency</span><span className={`badge ${URGENCY_CLASS[liveUrgency]}`}>{liveUrgency}</span></div>
              <div className="ss-row"><span>Estimated Score</span><strong>{liveScore}/100</strong></div>
            </div>

            <div className="step-nav">
              <button type="button" className="btn-prev-step" onClick={() => setStep(2)}>← Back</button>
              <button type="submit" className="btn-submit-triage" disabled={loading}>
                {loading ? '⏳ Analyzing…' : '🔍 Analyze & Submit Triage'}
              </button>
            </div>
          </div>
        )}
      </form>
    </div>
  )
}
