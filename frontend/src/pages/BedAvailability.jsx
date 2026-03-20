import { useState, useEffect, useCallback } from 'react'
import { getHospitals, getBeds, getBedBookings, bookBed, cancelBedBooking, updateBed } from '../api/hospital'
import { useToast } from '../context/ToastContext'
import { useAuth } from '../context/AuthContext'
import './BedAvailability.css'

const BED_META = {
  ICU:     { icon: '🏥', label: 'ICU',     color: '#7c3aed', glow: 'rgba(124,58,237,0.25)' },
  OXYGEN:  { icon: '💨', label: 'Oxygen',  color: '#0ea5e9', glow: 'rgba(14,165,233,0.25)' },
  GENERAL: { icon: '🛏️', label: 'General', color: '#10b981', glow: 'rgba(16,185,129,0.25)' },
}

export default function BedAvailability() {
  const { user } = useAuth()
  const toast = useToast()
  const isAdmin = user?.role === 'ADMIN'

  const [hospitals, setHospitals]     = useState([])
  const [allBeds, setAllBeds]         = useState([])
  const [bookings, setBookings]       = useState([])
  const [loading, setLoading]         = useState(true)
  const [error, setError]             = useState(null)
  const [autoRefresh, setAutoRefresh] = useState(true)
  const [bookingKey, setBookingKey]   = useState(null)
  const [editingBed, setEditingBed]   = useState(null)
  const [saving, setSaving]           = useState(false)
  const [lastRefresh, setLastRefresh] = useState(null)

  const loadData = useCallback(async () => {
    try {
      const [hData, bData, bookData] = await Promise.all([
        getHospitals(),
        getBeds().catch(() => []),
        getBedBookings().catch(() => []),
      ])
      setHospitals(Array.isArray(hData) ? hData : hData.results || [])
      setAllBeds(Array.isArray(bData) ? bData : bData.results || [])
      setBookings(Array.isArray(bookData) ? bookData : [])
      setLastRefresh(new Date())
      setError(null)
    } catch (e) {
      setError(e.message || 'Failed to load bed data')
      toast.error(e.message || 'Failed to load')
    } finally {
      setLoading(false)
    }
  }, [])

  // Initial load — always runs on mount/navigation
  useEffect(() => {
    setLoading(true)
    loadData()
  }, [loadData])

  // Auto-refresh interval — separate from initial load
  useEffect(() => {
    if (!autoRefresh) return
    const id = setInterval(loadData, 10000)
    return () => clearInterval(id)
  }, [autoRefresh, loadData])

  const handleBook = async (hospitalId, bedType) => {
    const key = `${hospitalId}-${bedType}`
    setBookingKey(key)
    try {
      await bookBed(hospitalId, bedType)
      toast.success('Bed booked successfully!')
      await loadData()
    } catch (e) {
      toast.error(e.response?.data?.detail || 'Booking failed')
    } finally {
      setBookingKey(null)
    }
  }

  const handleCancel = async (id) => {
    if (!window.confirm('Cancel this bed booking?')) return
    try {
      await cancelBedBooking(id)
      toast.success('Booking cancelled')
      await loadData()
    } catch (e) {
      toast.error(e.message || 'Cancel failed')
    }
  }

  const handleSaveBed = async () => {
    if (!editingBed) return
    setSaving(true)
    try {
      await updateBed(editingBed.id, { total: editingBed.total, occupied: editingBed.occupied })
      toast.success('Bed updated!')
      setEditingBed(null)
      await loadData()
    } catch (e) {
      toast.error(e.response?.data?.detail || 'Update failed')
    } finally {
      setSaving(false)
    }
  }

  const getStatus = (available, total) => {
    if (total === 0) return 'critical'
    const pct = (available / total) * 100
    if (pct > 50) return 'available'
    if (pct > 20) return 'limited'
    return 'critical'
  }

  const totalBeds      = allBeds.reduce((s, b) => s + b.total, 0)
  const totalOccupied  = allBeds.reduce((s, b) => s + b.occupied, 0)
  const totalAvailable = totalBeds - totalOccupied
  const occupancyPct   = totalBeds > 0 ? Math.round((totalOccupied / totalBeds) * 100) : 0

  if (loading) return (
    <div className="page-loading">
      <div className="spinner" /> Loading bed availability…
    </div>
  )

  if (error) return (
    <div className="page-error">
      <span>⚠️ {error}</span>
      <button className="btn-refresh-beds" onClick={() => { setLoading(true); loadData() }}>🔄 Retry</button>
    </div>
  )

  return (
    <div className="bed-availability">

      {/* ── Header ── */}
      <div className="bed-page-header">
        <div className="bed-header-left">
          <h1>🛏️ Real-Time Bed Availability</h1>
          <p>Live tracking across all hospitals{isAdmin && ' · Admin controls enabled'}</p>
        </div>
        <div className="bed-header-right">
          <label className="auto-refresh-label">
            <input type="checkbox" checked={autoRefresh} onChange={e => setAutoRefresh(e.target.checked)} />
            <span>Auto-refresh</span>
          </label>
          <button className="btn-refresh-beds" onClick={loadData}>🔄 Refresh</button>
        </div>
      </div>

      {/* ── Summary Bar ── */}
      <div className="bed-summary-bar">
        <div className="bed-summary-item">
          <span className="bsi-value">{hospitals.length}</span>
          <span className="bsi-label">Hospitals</span>
        </div>
        <div className="bed-summary-item">
          <span className="bsi-value green">{totalAvailable}</span>
          <span className="bsi-label">Available</span>
        </div>
        <div className="bed-summary-item">
          <span className="bsi-value red">{totalOccupied}</span>
          <span className="bsi-label">Occupied</span>
        </div>
        <div className="bed-summary-item">
          <span className="bsi-value blue">{totalBeds}</span>
          <span className="bsi-label">Total Beds</span>
        </div>
        <div className="bed-summary-item occupancy">
          <div className="occ-ring" style={{ '--pct': `${occupancyPct}%` }}>
            <span className="occ-num">{occupancyPct}%</span>
          </div>
          <span className="bsi-label">Occupancy</span>
        </div>
        {lastRefresh && (
          <div className="bed-summary-item">
            <span className="bsi-value time">{lastRefresh.toLocaleTimeString()}</span>
            <span className="bsi-label">Last Updated</span>
          </div>
        )}
      </div>

      {/* ── Hospital Cards ── */}
      {hospitals.length === 0 ? (
        <div className="no-hospitals">
          <p>No hospitals found.</p>
          <code>python manage.py seed_hospitals</code>
        </div>
      ) : (
        <div className="hospitals-grid">
          {hospitals.map(hospital => {
            const hBeds  = allBeds.filter(b => b.hospital === hospital.id)
            const summary = hospital.bed_summary || {}

            return (
              <div key={hospital.id} className="hospital-card">
                <div className="hospital-card-header">
                  <div className="hch-info">
                    <h3>{hospital.name}</h3>
                    <span className="hch-address">📍 {hospital.address || 'N/A'}</span>
                    {hospital.phone && <span className="hch-phone">📞 {hospital.phone}</span>}
                  </div>
                  {isAdmin && <span className="admin-badge">⚙️ Admin</span>}
                </div>

                <div className="bed-types">
                  {Object.entries(summary).map(([type, info]) => {
                    if (!info || typeof info !== 'object') return null
                    const available = info.available ?? 0
                    const occupied  = info.occupied  ?? 0
                    const total     = info.total     ?? 0
                    const meta      = BED_META[type] || BED_META.GENERAL
                    const status    = getStatus(available, total)
                    const pct       = total > 0 ? Math.round((occupied / total) * 100) : 0
                    const bedObj    = hBeds.find(b => b.bed_type === type)
                    const isEditing = editingBed?.id === bedObj?.id

                    return (
                      <div
                        key={type}
                        className={`bed-type-card ${status}`}
                        style={{ '--bed-color': meta.color, '--bed-glow': meta.glow }}
                      >
                        <div className="btc-header">
                          <span className="btc-icon">{meta.icon}</span>
                          <span className="btc-name">{meta.label}</span>
                          <span className={`btc-status-dot ${status}`} title={status} />
                        </div>

                        {!isEditing ? (
                          <>
                            <div className="btc-stats">
                              <div className="btc-stat">
                                <span className="btc-stat-val available">{available}</span>
                                <span className="btc-stat-lbl">Free</span>
                              </div>
                              <div className="btc-stat">
                                <span className="btc-stat-val occupied">{occupied}</span>
                                <span className="btc-stat-lbl">Used</span>
                              </div>
                              <div className="btc-stat">
                                <span className="btc-stat-val total">{total}</span>
                                <span className="btc-stat-lbl">Total</span>
                              </div>
                            </div>

                            <div className="btc-progress-wrap">
                              <div className="btc-progress-track">
                                <div className="btc-progress-fill" style={{ width: `${pct}%` }} />
                              </div>
                              <span className="btc-pct">{pct}%</span>
                            </div>

                            <div className="btc-actions">
                              {isAdmin && bedObj ? (
                                <button
                                  className="btn-admin-edit"
                                  onClick={() => setEditingBed({ id: bedObj.id, total: bedObj.total, occupied: bedObj.occupied })}
                                >
                                  ✏️ Edit
                                </button>
                              ) : (
                                <button
                                  className="btn-book-bed"
                                  disabled={available <= 0 || bookingKey === `${hospital.id}-${type}`}
                                  onClick={() => handleBook(hospital.id, type)}
                                >
                                  {bookingKey === `${hospital.id}-${type}` ? '⏳' : available <= 0 ? '🔴 Full' : '+ Book Bed'}
                                </button>
                              )}
                            </div>
                          </>
                        ) : (
                          <div className="btc-edit-mode">
                            <div className="btc-edit-row">
                              <label>
                                Total
                                <input
                                  type="number" min="0"
                                  value={editingBed.total}
                                  onChange={e => setEditingBed(p => ({ ...p, total: Number(e.target.value) }))}
                                />
                              </label>
                              <label>
                                Occupied
                                <input
                                  type="number" min="0" max={editingBed.total}
                                  value={editingBed.occupied}
                                  onChange={e => setEditingBed(p => ({ ...p, occupied: Number(e.target.value) }))}
                                />
                              </label>
                            </div>
                            <div className="btc-edit-actions">
                              <button className="btn-save-edit" onClick={handleSaveBed} disabled={saving}>
                                {saving ? '⏳' : '✅ Save'}
                              </button>
                              <button className="btn-cancel-edit" onClick={() => setEditingBed(null)}>✕</button>
                            </div>
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* ── My Bookings ── */}
      {bookings.length > 0 && (
        <section className="my-bookings-section">
          <h2>📋 My Active Bookings</h2>
          <div className="my-bookings-list">
            {bookings.map(b => (
              <div key={b.id} className="my-booking-item">
                <div className="mbi-icon">{BED_META[b.bed_type]?.icon || '🛏️'}</div>
                <div className="mbi-info">
                  <strong>{b.hospital_name}</strong>
                  <span>{BED_META[b.bed_type]?.label || b.bed_type} Bed</span>
                </div>
                <span className="mbi-status">Active</span>
                <button className="btn-cancel-booking" onClick={() => handleCancel(b.id)}>Cancel</button>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
