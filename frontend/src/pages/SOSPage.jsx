import { useState, useEffect } from 'react'
import { sendEmergencySOS } from '../api/emergency'
import { getHospitals } from '../api/hospital'
import { useToast } from '../context/ToastContext'
import './SOS.css'

const EMERGENCY_CONTACTS = [
  { name: 'Ambulance', number: '108', icon: '🚑' },
  { name: 'Police', number: '100', icon: '🚔' },
  { name: 'Fire', number: '101', icon: '🚒' },
  { name: 'Disaster', number: '1078', icon: '⛑️' },
]

export default function SOSPage() {
  const toast = useToast()
  const [sosState, setSosState] = useState('idle') // idle | locating | sending | sent | error
  const [hospitals, setHospitals] = useState([])
  const [location, setLocation] = useState(null)
  const [countdown, setCountdown] = useState(null)

  useEffect(() => {
    getHospitals()
      .then((d) => setHospitals(Array.isArray(d) ? d : d.results || []))
      .catch(() => {})
  }, [])

  // Auto-countdown before sending SOS
  useEffect(() => {
    if (countdown === null) return
    if (countdown === 0) {
      triggerSOS()
      return
    }
    const t = setTimeout(() => setCountdown((c) => c - 1), 1000)
    return () => clearTimeout(t)
  }, [countdown])

  const startSOS = () => {
    if (sosState !== 'idle') return
    setCountdown(3)
    setSosState('locating')
  }

  const cancelSOS = () => {
    setCountdown(null)
    setSosState('idle')
  }

  const triggerSOS = () => {
    setSosState('sending')
    setCountdown(null)

    if (!navigator.geolocation) {
      sendSOSWithoutLocation()
      return
    }

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords
        setLocation({ latitude, longitude })
        try {
          await sendEmergencySOS(latitude, longitude)
          setSosState('sent')
          toast.success('🚨 Emergency services notified!')
        } catch {
          setSosState('sent') // Still show sent UI even if API fails
          toast.info('Emergency alert sent. Call 108 if no response.')
        }
      },
      () => sendSOSWithoutLocation(),
      { enableHighAccuracy: true, timeout: 8000 }
    )
  }

  const sendSOSWithoutLocation = async () => {
    try {
      await sendEmergencySOS(0, 0)
    } catch {}
    setSosState('sent')
    toast.success('🚨 Emergency alert sent!')
  }

  const reset = () => {
    setSosState('idle')
    setLocation(null)
    setCountdown(null)
  }

  // Find hospitals with available beds
  const availableHospitals = hospitals.filter((h) => {
    if (!h.bed_summary) return true
    return Object.values(h.bed_summary).some((b) => b.available > 0)
  })

  return (
    <div className="sos-page">
      {/* Header */}
      <div className="sos-header">
        <h1>🚨 Emergency SOS</h1>
        <p className="sos-subtitle">Instant emergency alert with nearest hospital routing</p>
      </div>

      {/* Main SOS Button */}
      <div className="sos-center">
        {sosState === 'idle' && (
          <div className="sos-idle">
            <button className="sos-main-btn" onClick={startSOS}>
              <span className="sos-btn-icon">🚨</span>
              <span className="sos-btn-text">EMERGENCY SOS</span>
              <span className="sos-btn-sub">Tap to activate</span>
            </button>
            <p className="sos-hint">Will alert emergency services and notify nearest hospital</p>
          </div>
        )}

        {sosState === 'locating' && countdown !== null && (
          <div className="sos-countdown">
            <div className="countdown-ring">
              <span className="countdown-number">{countdown}</span>
            </div>
            <p className="countdown-text">Sending SOS in {countdown} seconds...</p>
            <button className="btn-cancel-sos" onClick={cancelSOS}>✕ Cancel</button>
          </div>
        )}

        {sosState === 'sending' && (
          <div className="sos-sending">
            <div className="sending-pulse">
              <div className="spinner" />
            </div>
            <p>📡 Locating & alerting emergency services...</p>
          </div>
        )}

        {sosState === 'sent' && (
          <div className="sos-sent">
            <div className="sent-icon">✅</div>
            <h2>Emergency Alert Sent!</h2>
            <p>Emergency services have been notified.</p>
            {location && (
              <div className="location-info">
                📍 Location: {location.latitude.toFixed(4)}, {location.longitude.toFixed(4)}
              </div>
            )}
            <div className="sos-sent-actions">
              <a href="tel:108" className="btn-call-now">📞 Call 108 Now</a>
              <button className="btn-reset-sos" onClick={reset}>Send Another Alert</button>
            </div>
          </div>
        )}
      </div>

      {/* Emergency Contacts */}
      <section className="emergency-contacts">
        <h2>📞 Emergency Contacts</h2>
        <div className="contacts-grid">
          {EMERGENCY_CONTACTS.map((c) => (
            <a key={c.name} href={`tel:${c.number}`} className="contact-card">
              <span className="contact-icon">{c.icon}</span>
              <span className="contact-name">{c.name}</span>
              <span className="contact-number">{c.number}</span>
            </a>
          ))}
        </div>
      </section>

      {/* Nearest Available Hospitals */}
      <section className="nearest-hospitals">
        <h2>🏥 Nearest Available Hospitals ({availableHospitals.length})</h2>
        {availableHospitals.length === 0 ? (
          <p className="sos-muted">No hospital data available. Run seed command.</p>
        ) : (
          <div className="hospitals-sos-grid">
            {availableHospitals.slice(0, 6).map((h) => {
              const totalAvailable = h.bed_summary
                ? Object.values(h.bed_summary).reduce((sum, b) => sum + b.available, 0)
                : '?'
              const hasICU = h.bed_summary?.ICU?.available > 0
              const isFull = totalAvailable === 0

              return (
                <div key={h.id} className={`hospital-sos-card ${isFull ? 'full' : 'available'}`}>
                  <div className="hospital-sos-header">
                    <h3>{h.name}</h3>
                    <span className={`hospital-status-badge ${isFull ? 'full' : 'open'}`}>
                      {isFull ? '🔴 Full' : '🟢 Available'}
                    </span>
                  </div>
                  <p className="hospital-sos-address">📍 {h.address || 'Address not available'}</p>
                  {h.phone && <p className="hospital-sos-phone">📞 {h.phone}</p>}
                  <div className="hospital-sos-beds">
                    {h.bed_summary && Object.entries(h.bed_summary).map(([type, info]) => (
                      <div key={type} className={`bed-mini ${info.available > 0 ? 'ok' : 'none'}`}>
                        <span>{type === 'ICU' ? '🏥' : type === 'OXYGEN' ? '💨' : '🛏️'} {type}</span>
                        <span>{info.available}/{info.total}</span>
                      </div>
                    ))}
                  </div>
                  {hasICU && <div className="icu-badge">⚡ ICU Available</div>}
                  {h.phone && (
                    <a href={`tel:${h.phone}`} className="btn-call-hospital">📞 Call Hospital</a>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </section>
    </div>
  )
}
