import { Outlet, Link, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useTheme } from '../context/ThemeContext'
import './Layout.css'

export default function Layout() {
  const { user, logout } = useAuth()
  const { theme, toggleTheme } = useTheme()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  return (
    <div className="layout">
      <header className="layout-header">
        <Link to="/" className="brand">CareHub</Link>
        <nav className="nav">
          {user?.role === 'ADMIN' && (
            <NavLink to="/admin" className={({ isActive }) => isActive ? 'nav-active' : ''}>⚙️ Admin</NavLink>
          )}
          <NavLink to="/" end className={({ isActive }) => isActive ? 'nav-active' : ''}>🏠 Home</NavLink>
          <NavLink to="/dashboard" className={({ isActive }) => isActive ? 'nav-active' : ''}>📊 Dashboard</NavLink>
          <NavLink to="/triage" className={({ isActive }) => isActive ? 'nav-active' : ''}>🩺 Triage</NavLink>
          <NavLink to="/queue" className={({ isActive }) => isActive ? 'nav-active' : ''}>⚡ Queue</NavLink>
          <NavLink to="/beds" className={({ isActive }) => isActive ? 'nav-active' : ''}>🛏️ Beds</NavLink>
          <NavLink to="/hospitals" className={({ isActive }) => isActive ? 'nav-active' : ''}>🏥 Hospitals</NavLink>
          <NavLink to="/appointments" className={({ isActive }) => isActive ? 'nav-active' : ''}>📅 Appointments</NavLink>
          <NavLink to="/reports" className={({ isActive }) => isActive ? 'nav-active' : ''}>📁 Reports</NavLink>
          <NavLink to="/sos" className="nav-sos">🚨 SOS</NavLink>
          <button
            type="button"
            className="btn-theme"
            onClick={toggleTheme}
            title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            aria-label={`Current: ${theme}. Switch theme`}
          >
            {theme === 'dark' ? '☀️' : '🌙'}
          </button>
          <span className="user-role">{user?.role}</span>
          <button type="button" className="btn-logout" onClick={handleLogout}>Logout</button>
        </nav>
      </header>
      <main className="layout-main">
        <Outlet />
      </main>
    </div>
  )
}
