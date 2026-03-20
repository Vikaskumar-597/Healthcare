import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import './Home.css'

const features = [
  { icon: '🩺', title: 'Smart Triage', desc: 'AI-powered symptom analysis with priority scoring', link: '/triage' },
  { icon: '🏥', title: 'Hospital Finder', desc: 'Locate nearby hospitals with real-time bed availability', link: '/hospitals' },
  { icon: '🛏️', title: 'Bed Management', desc: 'Live ICU, Oxygen & General bed tracking', link: '/beds' },
  { icon: '📅', title: 'Appointments', desc: 'Book doctor slots instantly with queue tracking', link: '/appointments' },
  { icon: '🚨', title: 'Emergency SOS', desc: 'One-tap emergency alert with nearest hospital routing', link: '/sos' },
  { icon: '📊', title: 'Priority Queue', desc: 'Real-time patient queue ranked by severity score', link: '/queue' },
]

const stats = [
  { value: '< 2min', label: 'Avg Triage Time' },
  { value: '99.9%', label: 'System Uptime' },
  { value: '24/7', label: 'Emergency Support' },
  { value: 'AI', label: 'Powered Diagnostics' },
]

export default function Home() {
  const { user } = useAuth()

  return (
    <div className="home">
      {/* Hero */}
      <section className="hero">
        <div className="hero-badge">🏥 Smart Healthcare Ecosystem</div>
        <h1 className="hero-title">
          Intelligent Healthcare<br />
          <span className="hero-gradient">at Your Fingertips</span>
        </h1>
        <p className="hero-subtitle">
          AI-powered triage, real-time bed tracking, emergency SOS, and priority-based patient management — all in one platform.
        </p>
        <div className="hero-actions">
          <Link to="/triage" className="btn-hero-primary">🩺 Start Triage</Link>
          <Link to="/sos" className="btn-hero-sos">🚨 Emergency SOS</Link>
        </div>
      </section>

      {/* Stats */}
      <section className="stats-bar">
        {stats.map((s) => (
          <div key={s.label} className="stat-pill">
            <span className="stat-pill-value">{s.value}</span>
            <span className="stat-pill-label">{s.label}</span>
          </div>
        ))}
      </section>

      {/* Features */}
      <section className="features-section">
        <h2 className="section-title">Everything You Need</h2>
        <p className="section-sub">Comprehensive tools for patients, doctors, and administrators</p>
        <div className="features-grid">
          {features.map((f) => (
            <Link to={f.link} key={f.title} className="feature-card">
              <div className="feature-icon">{f.icon}</div>
              <h3>{f.title}</h3>
              <p>{f.desc}</p>
              <span className="feature-arrow">→</span>
            </Link>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="cta-section">
        <div className="cta-card">
          <h2>Welcome back, {user?.first_name || user?.username} 👋</h2>
          <p>Your health dashboard is ready. Start with a triage assessment or check hospital availability.</p>
          <div className="cta-actions">
            <Link to="/dashboard" className="btn-cta">Go to Dashboard</Link>
            <Link to="/hospitals" className="btn-cta-outline">View Hospitals</Link>
          </div>
        </div>
      </section>
    </div>
  )
}
