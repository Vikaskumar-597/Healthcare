import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { getTriageList } from '../api/triage'
import { getAppointments } from '../api/appointments'
import { getSurgePrediction } from '../api/prediction'
import { useAuth } from '../context/AuthContext'
import { URGENCY_CLASS } from '../utils/constants'
import { DashboardSkeleton } from '../components/Skeleton'
import ProgressBar from '../components/ProgressBar'
import './Dashboard.css'

export default function PatientDashboard() {
  const { user } = useAuth()
  const [triage, setTriage] = useState([])
  const [appointments, setAppointments] = useState([])
  const [surge, setSurge] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const load = async () => {
      try {
        const [t, a, s] = await Promise.all([
          getTriageList().catch(() => []),
          getAppointments().catch(() => []),
          getSurgePrediction(1).catch(() => null),
        ])
        setTriage(Array.isArray(t) ? t : (t?.results) || [])
        setAppointments(Array.isArray(a) ? a : (a?.results) || [])
        setSurge(s)
      } catch (e) {
        setError(e.message || 'Failed to load')
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  if (loading) return <DashboardSkeleton />
  if (error) return <div className="page-error">⚠️ {error}</div>

  const scheduled = appointments.filter((x) => x.status === 'SCHEDULED')
  const latestTriage = triage[0]
  const highPriority = triage.filter((t) => t.urgency === 'HIGH' || t.urgency === 'CRITICAL').length

  return (
    <div className="dashboard">
      {/* Welcome Banner */}
      <div className="dashboard-welcome">
        <div className="welcome-text">
          <h1>Welcome back, {user?.first_name || user?.username} 👋</h1>
          <p>Here's your health overview for today</p>
        </div>
        <Link to="/triage" className="btn-new-triage">+ New Assessment</Link>
      </div>

      {/* Stat Cards */}
      <section className="dashboard-cards">
        <div className="card stat-card">
          <div className="stat-icon-wrap blue">
            <span>🩺</span>
          </div>
          <div className="stat-info">
            <p className="stat-number">{triage.length}</p>
            <h3>Triage Assessments</h3>
            <p className="muted">Total submissions</p>
          </div>
          <Link to="/triage" className="stat-link">New Assessment →</Link>
        </div>

        <div className="card stat-card">
          <div className="stat-icon-wrap green">
            <span>📅</span>
          </div>
          <div className="stat-info">
            <p className="stat-number">{scheduled.length}</p>
            <h3>Appointments</h3>
            <p className="muted">Scheduled visits</p>
          </div>
          <Link to="/appointments" className="stat-link">Manage →</Link>
        </div>

        <div className="card stat-card">
          <div className="stat-icon-wrap red">
            <span>⚠️</span>
          </div>
          <div className="stat-info">
            <p className="stat-number">{highPriority}</p>
            <h3>High Priority</h3>
            <p className="muted">Critical / High cases</p>
          </div>
          <Link to="/queue" className="stat-link">View Queue →</Link>
        </div>

        {surge != null && (
          <div className="card stat-card">
            <div className="stat-icon-wrap purple">
              <span>📈</span>
            </div>
            <div className="stat-info">
              <p className="stat-number">{surge.surge_prediction_percentage > 0 ? '+' : ''}{surge.surge_prediction_percentage}%</p>
              <h3>Hospital Surge</h3>
              <p className="muted">Next 24h prediction</p>
            </div>
            <Link to="/hospitals" className="stat-link">View Hospitals →</Link>
          </div>
        )}
      </section>

      {/* Quick Actions */}
      <section className="quick-actions">
        <h2>⚡ Quick Actions</h2>
        <div className="actions-grid">
          <Link to="/triage" className="action-btn triage-action">
            <span className="action-icon">🩺</span>
            <span>Start Triage</span>
          </Link>
          <Link to="/sos" className="action-btn sos-action">
            <span className="action-icon">🚨</span>
            <span>Emergency SOS</span>
          </Link>
          <Link to="/beds" className="action-btn beds-action">
            <span className="action-icon">🛏️</span>
            <span>Check Beds</span>
          </Link>
          <Link to="/appointments" className="action-btn appt-action">
            <span className="action-icon">📅</span>
            <span>Book Appointment</span>
          </Link>
        </div>
      </section>

      {/* Latest Assessment */}
      {latestTriage && (
        <section className="latest-assessment">
          <h2>📊 Latest Assessment</h2>
          <div className="card assessment-card">
            <div className="assessment-header">
              <div>
                <span className={`badge ${URGENCY_CLASS[latestTriage.urgency]}`}>{latestTriage.urgency}</span>
                <span className="assessment-name">{latestTriage.patient_name}</span>
              </div>
              <span className="assessment-date">{new Date(latestTriage.created_at).toLocaleDateString()}</span>
            </div>
            <div className="assessment-score">
              <div className="score-label">Priority Score</div>
              <div className="score-value">{latestTriage.score}<span>/100</span></div>
            </div>
            <ProgressBar
              value={latestTriage.score}
              variant={latestTriage.urgency === 'CRITICAL' || latestTriage.urgency === 'HIGH' ? 'danger' : latestTriage.urgency === 'MEDIUM' ? 'warning' : 'success'}
              showLabel
            />
            {latestTriage.suggested_department && (
              <div className="assessment-dept">
                🏥 <strong>Department:</strong> {latestTriage.suggested_department}
              </div>
            )}
            <div className="assessment-symptoms">
              <strong>Symptoms:</strong> {latestTriage.symptoms?.join(', ').replace(/_/g, ' ') || 'N/A'}
            </div>
          </div>
        </section>
      )}

      {/* Triage History */}
      <section className="triage-history">
        <div className="section-header">
          <h2>📋 Recent Triage History</h2>
          <Link to="/triage" className="view-all-link">View All →</Link>
        </div>
        {triage.length === 0 ? (
          <div className="empty-state">
            <span className="empty-icon">🩺</span>
            <p>No triage submissions yet.</p>
            <Link to="/triage" className="btn-empty-action">Submit your first assessment</Link>
          </div>
        ) : (
          <div className="triage-cards">
            {triage.slice(0, 5).map((t) => (
              <div key={t.id} className={`triage-history-card ${t.urgency?.toLowerCase()}`}>
                <div className="thc-left">
                  <span className={`badge ${URGENCY_CLASS[t.urgency] || ''}`}>{t.urgency}</span>
                  <span className="thc-name">{t.patient_name}</span>
                </div>
                <div className="thc-right">
                  <span className="triage-score">Score: <strong>{t.score}/100</strong></span>
                  <span className="triage-date">{new Date(t.created_at).toLocaleDateString()}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Upcoming Appointments */}
      {scheduled.length > 0 && (
        <section className="upcoming-appointments">
          <div className="section-header">
            <h2>📅 Upcoming Appointments</h2>
            <Link to="/appointments" className="view-all-link">Manage →</Link>
          </div>
          <div className="appt-cards">
            {scheduled.slice(0, 3).map((a) => (
              <div key={a.id} className="card appt-card">
                <div className="appt-icon">📅</div>
                <div className="appt-info">
                  <strong>{a.hospital_detail?.name || 'Hospital'}</strong>
                  <span className="muted">{new Date(a.scheduled_at).toLocaleString()}</span>
                  {a.queue_position != null && (
                    <span className="queue-badge">Queue #{a.queue_position}</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
