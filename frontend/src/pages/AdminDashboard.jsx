import { useState, useEffect } from 'react'
import { getHospitals, getBeds, updateBed } from '../api/hospital'
import { getPriorityQueue } from '../api/triage'
import { getSurgePrediction } from '../api/prediction'
import { useToast } from '../context/ToastContext'
import { URGENCY_CLASS } from '../utils/constants'
import './AdminDashboard.css'

export default function AdminDashboard() {
  const toast = useToast()
  const [hospitals, setHospitals] = useState([])
  const [beds, setBeds] = useState([])
  const [queue, setQueue] = useState([])
  const [surge, setSurge] = useState(null)
  const [loading, setLoading] = useState(true)
  const [editingBed, setEditingBed] = useState(null) // { id, total, occupied }
  const [saving, setSaving] = useState(false)

  const loadAll = async () => {
    try {
      const [h, b, q, s] = await Promise.all([
        getHospitals().catch(() => []),
        getBeds().catch(() => []),
        getPriorityQueue().catch(() => ({ queue: [], total: 0 })),
        getSurgePrediction(1).catch(() => null),
      ])
      setHospitals(Array.isArray(h) ? h : h.results || [])
      setBeds(Array.isArray(b) ? b : b.results || [])
      setQueue(q.queue || [])
      setSurge(s)
    } catch (e) {
      toast.error('Failed to load dashboard data')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { loadAll() }, [])

  const handleEditBed = (bed) => {
    setEditingBed({ id: bed.id, total: bed.total, occupied: bed.occupied })
  }

  const handleSaveBed = async () => {
    if (!editingBed) return
    setSaving(true)
    try {
      await updateBed(editingBed.id, { total: editingBed.total, occupied: editingBed.occupied })
      toast.success('Bed updated successfully')
      setEditingBed(null)
      await loadAll()
    } catch (e) {
      toast.error(e.response?.data?.detail || 'Failed to update bed')
    } finally {
      setSaving(false)
    }
  }

  const totalBeds = beds.reduce((s, b) => s + b.total, 0)
  const totalOccupied = beds.reduce((s, b) => s + b.occupied, 0)
  const totalAvailable = totalBeds - totalOccupied
  const occupancyRate = totalBeds > 0 ? Math.round((totalOccupied / totalBeds) * 100) : 0

  if (loading) return <div className="page-loading"><div className="spinner" /> Loading admin dashboard...</div>

  return (
    <div className="admin-dashboard">
      <div className="admin-header">
        <h1>🏥 Admin Dashboard</h1>
        <button className="btn-refresh-admin" onClick={loadAll}>🔄 Refresh All</button>
      </div>

      {/* Overview Stats */}
      <div className="admin-stats">
        <div className="admin-stat-card">
          <div className="admin-stat-icon">🏥</div>
          <div className="admin-stat-info">
            <span className="admin-stat-value">{hospitals.length}</span>
            <span className="admin-stat-label">Hospitals</span>
          </div>
        </div>
        <div className="admin-stat-card">
          <div className="admin-stat-icon">🛏️</div>
          <div className="admin-stat-info">
            <span className="admin-stat-value">{totalAvailable}</span>
            <span className="admin-stat-label">Available Beds</span>
          </div>
        </div>
        <div className="admin-stat-card occupied">
          <div className="admin-stat-icon">👥</div>
          <div className="admin-stat-info">
            <span className="admin-stat-value">{totalOccupied}</span>
            <span className="admin-stat-label">Occupied Beds</span>
          </div>
        </div>
        <div className={`admin-stat-card ${occupancyRate > 80 ? 'danger' : occupancyRate > 60 ? 'warning' : ''}`}>
          <div className="admin-stat-icon">📊</div>
          <div className="admin-stat-info">
            <span className="admin-stat-value">{occupancyRate}%</span>
            <span className="admin-stat-label">Occupancy Rate</span>
          </div>
        </div>
        <div className="admin-stat-card queue-stat">
          <div className="admin-stat-icon">⚡</div>
          <div className="admin-stat-info">
            <span className="admin-stat-value">{queue.length}</span>
            <span className="admin-stat-label">Patients Waiting</span>
          </div>
        </div>
        {surge && (
          <div className="admin-stat-card surge-stat">
            <div className="admin-stat-icon">📈</div>
            <div className="admin-stat-info">
              <span className="admin-stat-value">{surge.surge_prediction_percentage > 0 ? '+' : ''}{surge.surge_prediction_percentage}%</span>
              <span className="admin-stat-label">Surge (24h)</span>
            </div>
          </div>
        )}
      </div>

      {/* Bed Management */}
      <section className="admin-section">
        <h2>🛏️ Bed Resource Management</h2>
        <div className="bed-management-grid">
          {hospitals.map((hospital) => (
            <div key={hospital.id} className="hospital-mgmt-card">
              <div className="hospital-mgmt-header">
                <h3>{hospital.name}</h3>
                <span className="hospital-mgmt-address">📍 {hospital.address || 'N/A'}</span>
              </div>
              <div className="bed-mgmt-list">
                {beds.filter((b) => b.hospital === hospital.id).map((bed) => {
                  const isEditing = editingBed?.id === bed.id
                  const pct = bed.total > 0 ? Math.round((bed.occupied / bed.total) * 100) : 0
                  const statusClass = pct > 80 ? 'critical' : pct > 50 ? 'warning' : 'ok'
                  return (
                    <div key={bed.id} className={`bed-mgmt-row ${statusClass}`}>
                      <div className="bed-mgmt-info">
                        <span className="bed-mgmt-type">
                          {bed.bed_type === 'ICU' ? '🏥' : bed.bed_type === 'OXYGEN' ? '💨' : '🛏️'} {bed.bed_type}
                        </span>
                        {!isEditing ? (
                          <div className="bed-mgmt-stats">
                            <span className="bed-avail">{bed.total - bed.occupied} available</span>
                            <span className="bed-sep">/</span>
                            <span className="bed-total">{bed.total} total</span>
                            <div className="bed-pct-bar">
                              <div className="bed-pct-fill" style={{ width: `${pct}%` }} />
                            </div>
                            <span className="bed-pct-text">{pct}% occupied</span>
                          </div>
                        ) : (
                          <div className="bed-edit-fields">
                            <label>
                              Total
                              <input
                                type="number"
                                min="0"
                                value={editingBed.total}
                                onChange={(e) => setEditingBed((p) => ({ ...p, total: Number(e.target.value) }))}
                              />
                            </label>
                            <label>
                              Occupied
                              <input
                                type="number"
                                min="0"
                                max={editingBed.total}
                                value={editingBed.occupied}
                                onChange={(e) => setEditingBed((p) => ({ ...p, occupied: Number(e.target.value) }))}
                              />
                            </label>
                          </div>
                        )}
                      </div>
                      <div className="bed-mgmt-actions">
                        {!isEditing ? (
                          <button className="btn-edit-bed" onClick={() => handleEditBed(bed)}>✏️ Edit</button>
                        ) : (
                          <>
                            <button className="btn-save-bed" onClick={handleSaveBed} disabled={saving}>
                              {saving ? '...' : '✅ Save'}
                            </button>
                            <button className="btn-cancel-edit" onClick={() => setEditingBed(null)}>✕</button>
                          </>
                        )}
                      </div>
                    </div>
                  )
                })}
                {beds.filter((b) => b.hospital === hospital.id).length === 0 && (
                  <p className="no-beds-msg">No bed data for this hospital</p>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Priority Queue Preview */}
      <section className="admin-section">
        <h2>⚡ Live Priority Queue ({queue.length} waiting)</h2>
        {queue.length === 0 ? (
          <div className="admin-empty">✅ No patients currently waiting</div>
        ) : (
          <div className="admin-queue-list">
            {queue.slice(0, 10).map((p) => (
              <div key={p.id} className={`admin-queue-item ${p.urgency?.toLowerCase()}`}>
                <span className="aq-position">#{p.queue_position}</span>
                <span className="aq-name">{p.patient_name}</span>
                <span className="aq-age">{p.patient_age}y</span>
                <span className={`badge ${URGENCY_CLASS[p.urgency] || ''}`}>{p.urgency}</span>
                <span className="aq-score">{p.score}/100</span>
                <span className="aq-dept">{p.suggested_department || '—'}</span>
              </div>
            ))}
            {queue.length > 10 && (
              <p className="admin-queue-more">+{queue.length - 10} more patients in queue</p>
            )}
          </div>
        )}
      </section>
    </div>
  )
}
