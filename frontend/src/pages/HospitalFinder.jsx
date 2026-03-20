import { useState, useEffect, useCallback } from 'react'
import { getHospitals, createHospital } from '../api/hospital'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import './HospitalFinder.css'

const BED_ICONS  = { ICU: '🏥', OXYGEN: '💨', GENERAL: '🛏️' }
const EMPTY_FORM = { name: '', address: '', phone: '', icu_total: '', oxygen_total: '', general_total: '' }

export default function HospitalFinder() {
  const { user }  = useAuth()
  const toast     = useToast()
  const isAdmin   = user?.role === 'ADMIN'

  const [hospitals, setHospitals] = useState([])
  const [loading, setLoading]     = useState(true)
  const [error, setError]         = useState('')
  const [showModal, setShowModal] = useState(false)
  const [form, setForm]           = useState(EMPTY_FORM)
  const [saving, setSaving]       = useState(false)
  const [formError, setFormError] = useState('')

  const loadHospitals = useCallback(async () => {
    try {
      const data = await getHospitals()
      setHospitals(Array.isArray(data) ? data : data.results || [])
      setError('')
    } catch (e) {
      setError(e.message || 'Failed to load hospitals')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { loadHospitals() }, [loadHospitals])

  const handleChange = (e) => setForm(p => ({ ...p, [e.target.name]: e.target.value }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.name.trim()) { setFormError('Hospital name is required'); return }
    setFormError('')
    setSaving(true)
    try {
      await createHospital({
        name:         form.name.trim(),
        address:      form.address.trim(),
        phone:        form.phone.trim(),
        icu_total:    parseInt(form.icu_total)     || 0,
        oxygen_total: parseInt(form.oxygen_total)  || 0,
        general_total:parseInt(form.general_total) || 0,
      })
      toast.success(`${form.name} registered successfully!`)
      setForm(EMPTY_FORM)
      setShowModal(false)
      setLoading(true)
      await loadHospitals()
    } catch (e) {
      const msg = e.response?.data?.detail || e.response?.data?.name?.[0] || e.message || 'Failed to add hospital'
      setFormError(msg)
    } finally {
      setSaving(false)
    }
  }

  const closeModal = () => { setShowModal(false); setForm(EMPTY_FORM); setFormError('') }

  if (loading) return <div className="page-loading"><div className="spinner" /> Loading hospitals…</div>
  if (error)   return <div className="page-error">⚠️ {error}</div>

  const available = hospitals.filter(h =>
    !h.bed_summary || Object.values(h.bed_summary).some(b => b.available > 0)
  )

  return (
    <div className="hospital-finder">

      {/* ── Header ── */}
      <div className="hf-header">
        <div className="hf-header-text">
          <h1>🏥 Hospital Finder</h1>
          <p>Real-time bed availability across all registered hospitals</p>
        </div>
        <div className="hf-header-right">
          <span className="hf-count-badge">🟢 {available.length} / {hospitals.length} Available</span>
          {isAdmin && (
            <button className="btn-add-hospital" onClick={() => setShowModal(true)}>
              + Add Hospital
            </button>
          )}
        </div>
      </div>

      {/* ── Hospital Cards ── */}
      {hospitals.length === 0 ? (
        <div className="no-hospitals-msg">
          <p>No hospitals registered yet.</p>
          {isAdmin
            ? <button className="btn-add-hospital-empty" onClick={() => setShowModal(true)}>+ Register First Hospital</button>
            : <code>python manage.py seed_hospitals</code>
          }
        </div>
      ) : (
        <div className="hospital-cards">
          {hospitals.map(h => {
            const summary     = h.bed_summary || {}
            const totalAvail  = Object.values(summary).reduce((s, b) => s + b.available, 0)
            const isFull      = Object.keys(summary).length > 0 && totalAvail === 0

            return (
              <div key={h.id} className={`bed-card ${isFull ? 'full' : ''}`}>
                <div className="bed-card-header">
                  <h3>{h.name}</h3>
                  {isFull
                    ? <span className="hospital-full-badge">🔴 Full</span>
                    : <span className="hospital-open-badge">🟢 Open</span>
                  }
                </div>

                <p className="address">📍 {h.address || 'Address not available'}</p>
                {h.phone && <p className="address">📞 {h.phone}</p>}

                <div className="bed-status">
                  {Object.keys(summary).length > 0
                    ? Object.entries(summary).map(([type, info]) => {
                        const pct = info.total > 0 ? info.available / info.total : 0
                        const cls = pct === 0 ? 'none' : pct < 0.3 ? 'low' : ''
                        return (
                          <div key={type} className="bed-row">
                            <span className="bed-type">{BED_ICONS[type] || '🛏️'} {type}</span>
                            <div className="bed-row-right">
                              <span className={`bed-available ${cls}`}>{info.available} / {info.total}</span>
                              <div className="bed-mini-bar">
                                <div
                                  className="bed-mini-fill"
                                  style={{ width: `${info.total > 0 ? (info.available / info.total) * 100 : 0}%` }}
                                />
                              </div>
                            </div>
                          </div>
                        )
                      })
                    : <p className="no-bed-data">No bed data available</p>
                  }
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* ── Add Hospital Modal (Admin only) ── */}
      {showModal && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal-card" onClick={e => e.stopPropagation()}>

            <div className="modal-header">
              <div>
                <h2>🏥 Register New Hospital</h2>
                <p>Fill in the hospital details and initial bed counts</p>
              </div>
              <button className="modal-close" onClick={closeModal}>✕</button>
            </div>

            {formError && <div className="modal-error">⚠️ {formError}</div>}

            <form onSubmit={handleSubmit} className="modal-form">

              <div className="modal-section-title">Hospital Details</div>

              <div className="modal-field">
                <label>Hospital Name *</label>
                <input
                  name="name" value={form.name} onChange={handleChange}
                  placeholder="e.g. City General Hospital" required
                />
              </div>

              <div className="modal-grid-2">
                <div className="modal-field">
                  <label>Address</label>
                  <input
                    name="address" value={form.address} onChange={handleChange}
                    placeholder="e.g. 123 Main Street"
                  />
                </div>
                <div className="modal-field">
                  <label>Phone Number</label>
                  <input
                    name="phone" value={form.phone} onChange={handleChange}
                    placeholder="e.g. 555-0100"
                  />
                </div>
              </div>

              <div className="modal-section-title">Initial Bed Counts</div>
              <p className="modal-section-sub">Set the total number of beds for each type (can be updated later)</p>

              <div className="modal-grid-3">
                <div className="modal-field bed-field icu">
                  <label>🏥 ICU Beds</label>
                  <input
                    type="number" name="icu_total" value={form.icu_total}
                    onChange={handleChange} min="0" placeholder="0"
                  />
                </div>
                <div className="modal-field bed-field oxygen">
                  <label>💨 Oxygen Beds</label>
                  <input
                    type="number" name="oxygen_total" value={form.oxygen_total}
                    onChange={handleChange} min="0" placeholder="0"
                  />
                </div>
                <div className="modal-field bed-field general">
                  <label>🛏️ General Beds</label>
                  <input
                    type="number" name="general_total" value={form.general_total}
                    onChange={handleChange} min="0" placeholder="0"
                  />
                </div>
              </div>

              <div className="modal-actions">
                <button type="button" className="btn-modal-cancel" onClick={closeModal}>Cancel</button>
                <button type="submit" className="btn-modal-submit" disabled={saving}>
                  {saving ? '⏳ Registering…' : '✅ Register Hospital'}
                </button>
              </div>

            </form>
          </div>
        </div>
      )}
    </div>
  )
}
