import { useState, useEffect } from 'react'
import { getPriorityQueue } from '../api/triage'
import { URGENCY_CLASS } from '../utils/constants'
import './PriorityQueue.css'

const URGENCY_ICON = { CRITICAL: '🟣', HIGH: '🔴', MEDIUM: '🟡', LOW: '🟢' }
const URGENCY_ORDER = { CRITICAL: 0, HIGH: 1, MEDIUM: 2, LOW: 3 }

export default function PriorityQueue() {
  const [queue, setQueue] = useState([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [autoRefresh, setAutoRefresh] = useState(true)
  const [lastUpdated, setLastUpdated] = useState(null)

  const loadQueue = async () => {
    try {
      const data = await getPriorityQueue()
      setQueue(data.queue || [])
      setTotal(data.total || 0)
      setLastUpdated(new Date())
      setError('')
    } catch (e) {
      setError(e.message || 'Failed to load queue')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadQueue()
    if (autoRefresh) {
      const interval = setInterval(loadQueue, 15000)
      return () => clearInterval(interval)
    }
  }, [autoRefresh])

  const criticalCount = queue.filter((p) => p.urgency === 'CRITICAL').length
  const highCount = queue.filter((p) => p.urgency === 'HIGH').length
  const mediumCount = queue.filter((p) => p.urgency === 'MEDIUM').length
  const lowCount = queue.filter((p) => p.urgency === 'LOW').length

  if (loading) return <div className="page-loading"><div className="spinner" /> Loading priority queue...</div>

  return (
    <div className="priority-queue-page">
      {/* Header */}
      <div className="pq-header">
        <div>
          <h1>⚡ Priority Queue</h1>
          <p className="pq-subtitle">Patients ranked by severity score (highest priority first)</p>
        </div>
        <div className="pq-controls">
          <label className="auto-refresh-toggle">
            <input type="checkbox" checked={autoRefresh} onChange={(e) => setAutoRefresh(e.target.checked)} />
            <span>Auto-refresh (15s)</span>
          </label>
          <button className="btn-refresh-queue" onClick={loadQueue}>🔄 Refresh</button>
        </div>
      </div>

      {/* Stats */}
      <div className="pq-stats">
        <div className="pq-stat critical">
          <span className="pq-stat-icon">🟣</span>
          <span className="pq-stat-value">{criticalCount}</span>
          <span className="pq-stat-label">Critical</span>
        </div>
        <div className="pq-stat high">
          <span className="pq-stat-icon">🔴</span>
          <span className="pq-stat-value">{highCount}</span>
          <span className="pq-stat-label">High</span>
        </div>
        <div className="pq-stat medium">
          <span className="pq-stat-icon">🟡</span>
          <span className="pq-stat-value">{mediumCount}</span>
          <span className="pq-stat-label">Medium</span>
        </div>
        <div className="pq-stat low">
          <span className="pq-stat-icon">🟢</span>
          <span className="pq-stat-value">{lowCount}</span>
          <span className="pq-stat-label">Low</span>
        </div>
        <div className="pq-stat total">
          <span className="pq-stat-icon">👥</span>
          <span className="pq-stat-value">{total}</span>
          <span className="pq-stat-label">Total Waiting</span>
        </div>
      </div>

      {lastUpdated && (
        <p className="pq-updated">Last updated: {lastUpdated.toLocaleTimeString()}</p>
      )}

      {error && <div className="pq-error">⚠️ {error}</div>}

      {/* Queue Table */}
      {queue.length === 0 ? (
        <div className="pq-empty">
          <div className="pq-empty-icon">✅</div>
          <h3>Queue is Empty</h3>
          <p>No patients currently waiting. All patients have been attended to.</p>
        </div>
      ) : (
        <div className="pq-table-wrapper">
          <table className="pq-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Patient</th>
                <th>Age / Gender</th>
                <th>Urgency</th>
                <th>Score</th>
                <th>Department</th>
                <th>Symptoms</th>
                <th>Wait Time</th>
              </tr>
            </thead>
            <tbody>
              {queue.map((patient, idx) => {
                const waitMins = Math.floor((Date.now() - new Date(patient.created_at)) / 60000)
                const isUrgent = patient.urgency === 'CRITICAL' || patient.urgency === 'HIGH'
                return (
                  <tr key={patient.id} className={`pq-row ${patient.urgency?.toLowerCase()} ${isUrgent ? 'urgent-row' : ''}`}>
                    <td>
                      <div className="queue-position">
                        <span className="position-number">{patient.queue_position}</span>
                        {patient.queue_position === 1 && <span className="next-badge">NEXT</span>}
                      </div>
                    </td>
                    <td>
                      <div className="patient-cell">
                        <strong>{patient.patient_name}</strong>
                      </div>
                    </td>
                    <td className="age-cell">
                      {patient.patient_age}y {patient.patient_gender && `· ${patient.patient_gender}`}
                    </td>
                    <td>
                      <span className={`badge ${URGENCY_CLASS[patient.urgency] || ''}`}>
                        {URGENCY_ICON[patient.urgency]} {patient.urgency}
                      </span>
                    </td>
                    <td>
                      <div className="score-cell">
                        <span className="score-num">{patient.score}</span>
                        <div className="score-mini-bar">
                          <div
                            className="score-mini-fill"
                            style={{ width: `${patient.score}%` }}
                          />
                        </div>
                      </div>
                    </td>
                    <td className="dept-cell">{patient.suggested_department || '—'}</td>
                    <td className="symptoms-cell">
                      {Array.isArray(patient.symptoms)
                        ? patient.symptoms.slice(0, 2).map((s) => (
                            <span key={s} className="symptom-tag">{s.replace(/_/g, ' ')}</span>
                          ))
                        : '—'}
                      {Array.isArray(patient.symptoms) && patient.symptoms.length > 2 && (
                        <span className="symptom-more">+{patient.symptoms.length - 2}</span>
                      )}
                    </td>
                    <td className={`wait-cell ${waitMins > 30 ? 'long-wait' : ''}`}>
                      {waitMins < 1 ? 'Just now' : `${waitMins}m`}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
