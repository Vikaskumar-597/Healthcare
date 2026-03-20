import { useState, useEffect, useRef } from 'react'
import { getReports, getReportFileUrl, uploadReport } from '../api/records'
import { useToast } from '../context/ToastContext'
import './ReportsViewer.css'

export default function ReportsViewer() {
  const toast = useToast()
  const fileRef = useRef(null)
  const [reports, setReports] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [form, setForm] = useState({ title: '', notes: '', file: null })
  const [dragOver, setDragOver] = useState(false)

  const load = () =>
    getReports()
      .then((d) => setReports(Array.isArray(d) ? d : d.results || []))
      .catch((e) => setError(e.message || 'Failed to load'))
      .finally(() => setLoading(false))

  useEffect(() => { load() }, [])

  const handleFile = (file) => {
    if (file) setForm((f) => ({ ...f, file }))
  }

  const handleDrop = (e) => {
    e.preventDefault()
    setDragOver(false)
    handleFile(e.dataTransfer.files[0])
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.title.trim()) { toast.error('Title is required'); return }
    setSubmitting(true)
    try {
      const fd = new FormData()
      fd.append('title', form.title)
      fd.append('notes', form.notes)
      if (form.file) fd.append('file', form.file)
      await uploadReport(fd)
      toast.success('Report submitted successfully')
      setForm({ title: '', notes: '', file: null })
      setShowForm(false)
      load()
    } catch (e) {
      toast.error(e.response?.data?.detail || 'Upload failed')
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) return <div className="page-loading"><div className="spinner" /> Loading reports…</div>
  if (error) return <div className="page-error">⚠️ {error}</div>

  return (
    <div className="reports-viewer">
      {/* Header */}
      <div className="reports-header">
        <div>
          <h1>📁 Medical Reports</h1>
          <p>Your uploaded reports and medical history</p>
        </div>
        <button className="btn-upload-toggle" onClick={() => setShowForm((v) => !v)}>
          {showForm ? '✕ Cancel' : '+ Submit Report'}
        </button>
      </div>

      {/* Upload Form */}
      {showForm && (
        <div className="upload-form-card">
          <h2>📤 Submit New Report</h2>
          <form onSubmit={handleSubmit} className="upload-form">
            <div className="upload-field">
              <label>Report Title *</label>
              <input
                type="text"
                placeholder="e.g. Blood Test Results - June 2025"
                value={form.title}
                onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                required
              />
            </div>
            <div className="upload-field">
              <label>Notes</label>
              <textarea
                placeholder="Any additional notes about this report..."
                value={form.notes}
                onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
                rows={3}
              />
            </div>
            <div
              className={`drop-zone ${dragOver ? 'drag-over' : ''} ${form.file ? 'has-file' : ''}`}
              onDragOver={(e) => { e.preventDefault(); setDragOver(true) }}
              onDragLeave={() => setDragOver(false)}
              onDrop={handleDrop}
              onClick={() => fileRef.current?.click()}
            >
              <input
                ref={fileRef}
                type="file"
                accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
                style={{ display: 'none' }}
                onChange={(e) => handleFile(e.target.files[0])}
              />
              {form.file ? (
                <>
                  <span className="drop-icon">✅</span>
                  <span className="drop-filename">{form.file.name}</span>
                  <span className="drop-hint">Click to change file</span>
                </>
              ) : (
                <>
                  <span className="drop-icon">📎</span>
                  <span className="drop-text">Drag & drop or click to attach file</span>
                  <span className="drop-hint">PDF, JPG, PNG, DOC supported</span>
                </>
              )}
            </div>
            <button type="submit" className="btn-submit-report" disabled={submitting}>
              {submitting ? '⏳ Submitting…' : '✅ Submit Report'}
            </button>
          </form>
        </div>
      )}

      {/* Reports List */}
      <ul className="reports-list">
        {reports.length === 0 ? (
          <div className="no-reports">
            <span className="no-reports-icon">📄</span>
            <p>No reports found.</p>
            <p>Click <strong>"+ Submit Report"</strong> to upload your first medical report.</p>
          </div>
        ) : (
          reports.map((r) => (
            <li key={r.id} className="report-item">
              <div className="report-item-left">
                <div className="report-file-icon">📄</div>
                <div className="report-item-info">
                  <strong>{r.title}</strong>
                  {r.notes && <p className="small">{r.notes}</p>}
                  <span className="date">📅 {new Date(r.created_at).toLocaleDateString()}</span>
                </div>
              </div>
              {r.file && (
                <a href={getReportFileUrl(r.file)} target="_blank" rel="noopener noreferrer" className="btn-download">
                  ⬇️ Open File
                </a>
              )}
            </li>
          ))
        )}
      </ul>
    </div>
  )
}
