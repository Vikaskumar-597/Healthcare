import { useState, useEffect } from 'react'
import { getAppointments, createAppointment, cancelAppointment } from '../api/appointments'
import { getHospitals, getDoctors } from '../api/hospital'
import './AppointmentBooking.css'

export default function AppointmentBooking() {
  const [appointments, setAppointments] = useState([])
  const [hospitals, setHospitals] = useState([])
  const [doctors, setDoctors] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [form, setForm] = useState({ hospital: '', doctor: '', scheduled_at: '', notes: '' })
  const [submitting, setSubmitting] = useState(false)

  const load = () => {
    Promise.all([getAppointments(), getHospitals(), getDoctors()])
      .then(([a, h, d]) => {
        setAppointments(Array.isArray(a) ? a : (a?.results) || [])
        setHospitals(Array.isArray(h) ? h : (h?.results) || [])
        setDoctors(Array.isArray(d) ? d : (d?.results) || [])
      })
      .catch((e) => setError(e.message || 'Failed to load'))
      .finally(() => setLoading(false))
  }

  useEffect(() => load(), [])

  const handleChange = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }))

  const handleBook = async (e) => {
    e.preventDefault()
    if (!form.hospital || !form.scheduled_at) { setError('Select hospital and date/time'); return }
    setSubmitting(true); setError('')
    try {
      await createAppointment({
        hospital: Number(form.hospital),
        doctor: form.doctor ? Number(form.doctor) : null,
        scheduled_at: new Date(form.scheduled_at).toISOString(),
        notes: form.notes,
      })
      setForm({ hospital: '', doctor: '', scheduled_at: '', notes: '' })
      load()
    } catch (err) {
      setError(err.response?.data?.detail || err.message || 'Booking failed')
    } finally {
      setSubmitting(false)
    }
  }

  const handleCancel = async (id) => {
    if (!window.confirm('Cancel this appointment?')) return
    try { await cancelAppointment(id); load() }
    catch (e) { setError(e.message || 'Cancel failed') }
  }

  if (loading) return <div className="page-loading"><div className="spinner" /> Loading…</div>

  const scheduled = appointments.filter((x) => x.status === 'SCHEDULED')

  return (
    <div className="appointment-booking">
      <div className="appt-page-header">
        <h1>📅 Doctor Appointments</h1>
        <p>Book a slot with your preferred doctor at any hospital</p>
      </div>

      <div className="appt-layout">
        {/* Booking Form */}
        <section className="book-form">
          <h2>📋 Book Appointment</h2>
          {error && <div className="auth-error">{error}</div>}
          <form onSubmit={handleBook}>
            <div className="form-group">
              <label>Hospital *</label>
              <select name="hospital" value={form.hospital} onChange={handleChange} required>
                <option value="">Select a hospital</option>
                {hospitals.map((h) => <option key={h.id} value={h.id}>{h.name}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label>Doctor (optional)</label>
              <select name="doctor" value={form.doctor} onChange={handleChange}>
                <option value="">Any available doctor</option>
                {doctors.map((d) => (
                  <option key={d.id} value={d.id}>{d.name} — {d.specialization || 'General'}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label>Date & Time *</label>
              <input
                type="datetime-local"
                name="scheduled_at"
                value={form.scheduled_at}
                onChange={handleChange}
                required
                min={new Date().toISOString().slice(0, 16)}
              />
            </div>
            <div className="form-group">
              <label>Notes</label>
              <input type="text" name="notes" value={form.notes} onChange={handleChange} placeholder="Reason for visit (optional)" />
            </div>
            <button type="submit" className="btn-book" disabled={submitting}>
              {submitting ? '⏳ Booking…' : '✅ Confirm Booking'}
            </button>
          </form>
        </section>

        {/* Appointments List */}
        <section className="appointments-section">
          <h2>📌 Your Appointments ({scheduled.length})</h2>
          <ul className="appointment-list">
            {scheduled.length === 0 ? (
              <div className="no-appt">
                <p>📅 No scheduled appointments yet.</p>
                <p>Use the form to book your first appointment.</p>
              </div>
            ) : (
              scheduled.map((a) => (
                <li key={a.id} className="appointment-item">
                  <div className="appt-item-icon">🏥</div>
                  <div className="appt-item-info">
                    <strong>{a.hospital_detail?.name || 'Hospital'}</strong>
                    <span className="appt-time">🕐 {new Date(a.scheduled_at).toLocaleString()}</span>
                    {a.notes && <span className="appt-time">📝 {a.notes}</span>}
                  </div>
                  {a.queue_position != null && (
                    <span className="appt-item-badge">Queue #{a.queue_position}</span>
                  )}
                  <button type="button" className="btn-cancel" onClick={() => handleCancel(a.id)}>Cancel</button>
                </li>
              ))
            )}
          </ul>
        </section>
      </div>
    </div>
  )
}
