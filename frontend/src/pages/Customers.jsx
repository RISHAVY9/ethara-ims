import { useState, useEffect, useCallback } from 'react'
import {
  Plus, Search, Trash2, Users, X,
  AlertTriangle, CheckCircle, Mail, Phone, Calendar,
} from 'lucide-react'
import { customersApi } from '../services/api'
import { useToast } from '../components/Toast'

/* ─── Helpers ────────────────────────────────────────────────── */
function fmtDate(d) {
  if (!d) return '—'
  return new Date(d).toLocaleDateString('en-US', {
    year: 'numeric', month: 'short', day: 'numeric',
  })
}

/* ─── Initial Form ───────────────────────────────────────────── */
const EMPTY_FORM = { full_name: '', email: '', phone: '' }

function validate(form) {
  const errs = {}
  if (!form.full_name.trim()) errs.full_name = 'Full name is required'
  if (!form.email.trim())     errs.email     = 'Email address is required'
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) errs.email = 'Enter a valid email address'
  return errs
}

/* ─── Add Customer Modal ─────────────────────────────────────── */
function AddCustomerModal({ onClose, onSaved }) {
  const { showSuccess, showError } = useToast()
  const [form,   setForm]   = useState({ ...EMPTY_FORM })
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)

  function handleChange(e) {
    const { name, value } = e.target
    setForm(f => ({ ...f, [name]: value }))
    if (errors[name]) setErrors(e => ({ ...e, [name]: '' }))
  }

  async function handleSubmit(e) {
    e.preventDefault()
    const errs = validate(form)
    if (Object.keys(errs).length) { setErrors(errs); return }

    setSaving(true)
    try {
      await customersApi.create({
        full_name: form.full_name.trim(),
        email:     form.email.trim().toLowerCase(),
        phone:     form.phone.trim() || null,
      })
      showSuccess(`Customer "${form.full_name.trim()}" added successfully`)
      onSaved()
      onClose()
    } catch (err) {
      showError(err.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal" role="dialog" aria-modal="true">
        <div className="modal-header">
          <h2>Add New Customer</h2>
          <button className="modal-close" onClick={onClose} aria-label="Close"><X size={16} /></button>
        </div>

        <form onSubmit={handleSubmit} noValidate>
          <div className="form-group">
            <label htmlFor="full_name">Full Name *</label>
            <input
              id="full_name" name="full_name" type="text"
              placeholder="e.g. Jane Smith"
              value={form.full_name} onChange={handleChange}
              autoFocus
            />
            {errors.full_name && (
              <div className="form-error"><AlertTriangle size={12} />{errors.full_name}</div>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="email">Email Address *</label>
            <input
              id="email" name="email" type="email"
              placeholder="jane@example.com"
              value={form.email} onChange={handleChange}
            />
            {errors.email && (
              <div className="form-error"><AlertTriangle size={12} />{errors.email}</div>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="phone">Phone Number</label>
            <input
              id="phone" name="phone" type="tel"
              placeholder="+1 (555) 000-0000"
              value={form.phone} onChange={handleChange}
            />
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose} disabled={saving}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? <span className="loading-spinner sm" /> : <CheckCircle size={15} />}
              {saving ? 'Adding…' : 'Add Customer'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

/* ─── Delete Confirm Modal ───────────────────────────────────── */
function DeleteModal({ customer, onClose, onDeleted }) {
  const { showSuccess, showError } = useToast()
  const [deleting, setDeleting] = useState(false)

  async function handleDelete() {
    setDeleting(true)
    try {
      await customersApi.delete(customer.id)
      showSuccess(`Customer "${customer.full_name || customer.name}" removed`)
      onDeleted()
      onClose()
    } catch (err) {
      showError(err.message)
    } finally {
      setDeleting(false)
    }
  }

  const displayName = customer.full_name || customer.name || `Customer #${customer.id}`

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal confirm-modal" role="dialog" aria-modal="true">
        <div className="modal-header">
          <h2>Remove Customer</h2>
          <button className="modal-close" onClick={onClose} aria-label="Close"><X size={16} /></button>
        </div>
        <p className="confirm-message">
          Are you sure you want to remove{' '}
          <span className="confirm-name">"{displayName}"</span>{' '}
          from the system? All associated data may be affected.
        </p>
        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={onClose} disabled={deleting}>Cancel</button>
          <button className="btn btn-danger" onClick={handleDelete} disabled={deleting}>
            {deleting ? <span className="loading-spinner sm" /> : <Trash2 size={15} />}
            {deleting ? 'Removing…' : 'Remove Customer'}
          </button>
        </div>
      </div>
    </div>
  )
}

/* ─── Avatar ─────────────────────────────────────────────────── */
function Avatar({ name }) {
  const initials = (name || '?')
    .split(' ')
    .filter(Boolean)
    .map(w => w[0].toUpperCase())
    .slice(0, 2)
    .join('')

  const colors = [
    '#6c63ff', '#3b82f6', '#22c55e', '#f59e0b',
    '#ef4444', '#a78bfa', '#34d399', '#fb923c',
  ]
  const color = colors[(name || '').charCodeAt(0) % colors.length]

  return (
    <div
      style={{
        width: 34,
        height: 34,
        borderRadius: '50%',
        background: `${color}22`,
        border: `1px solid ${color}44`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontSize: '0.75rem',
        fontWeight: 700,
        color,
        flexShrink: 0,
      }}
    >
      {initials}
    </div>
  )
}

/* ─── Customers Page ─────────────────────────────────────────── */
export default function Customers() {
  const [customers, setCustomers] = useState([])
  const [loading,   setLoading]   = useState(true)
  const [search,    setSearch]    = useState('')
  const [showAdd,   setShowAdd]   = useState(false)
  const [delTarget, setDelTarget] = useState(null)

  const { showError } = useToast()

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const data = await customersApi.getAll()
      setCustomers(Array.isArray(data) ? data : [])
    } catch (err) {
      showError(err.message)
    } finally {
      setLoading(false)
    }
  }, []) // eslint-disable-line

  useEffect(() => { load() }, [load])

  const filtered = customers.filter(c => {
    const q = search.toLowerCase()
    return (
      (c.full_name || c.name || '').toLowerCase().includes(q) ||
      (c.email || '').toLowerCase().includes(q)
    )
  })

  return (
    <div>
      <div className="page-header">
        <h1>Customers</h1>
        <p>Manage your customer base and contact information</p>
      </div>

      <div className="card">
        <div className="table-header">
          <div className="table-header-left">
            <div className="search-bar">
              <Search size={16} />
              <input
                type="text"
                placeholder="Search by name or email…"
                value={search}
                onChange={e => setSearch(e.target.value)}
                aria-label="Search customers"
              />
            </div>
            {!loading && (
              <span className="text-muted" style={{ fontSize: '0.8rem' }}>
                {filtered.length} of {customers.length} customers
              </span>
            )}
          </div>
          <button className="btn btn-primary" onClick={() => setShowAdd(true)}>
            <Plus size={16} />
            Add Customer
          </button>
        </div>

        {loading ? (
          <div className="page-loading">
            <span className="loading-spinner lg" />
            <span>Loading customers…</span>
          </div>
        ) : filtered.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">
              <Users size={28} />
            </div>
            <h3>{search ? 'No matches found' : 'No customers yet'}</h3>
            <p>
              {search
                ? `No customers match "${search}". Try a different search.`
                : 'Click "Add Customer" to register your first customer.'}
            </p>
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Customer</th>
                  <th>Email</th>
                  <th>Phone</th>
                  <th>Joined</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(c => {
                  const name    = c.full_name || c.name || `Customer #${c.id}`
                  const joined  = c.created_at || c.joined_at || c.date || null
                  return (
                    <tr key={c.id}>
                      <td>
                        <span style={{ fontFamily: 'monospace', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                          #{c.id}
                        </span>
                      </td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem' }}>
                          <Avatar name={name} />
                          <span style={{ fontWeight: 500 }}>{name}</span>
                        </div>
                      </td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.375rem' }}>
                          <Mail size={13} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
                          <a
                            href={`mailto:${c.email}`}
                            style={{ color: 'var(--info)', textDecoration: 'none', fontSize: '0.875rem' }}
                          >
                            {c.email}
                          </a>
                        </div>
                      </td>
                      <td>
                        {c.phone ? (
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.375rem' }}>
                            <Phone size={13} style={{ color: 'var(--text-muted)' }} />
                            <span style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>
                              {c.phone}
                            </span>
                          </div>
                        ) : (
                          <span className="text-muted">—</span>
                        )}
                      </td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.375rem' }}>
                          <Calendar size={13} style={{ color: 'var(--text-muted)' }} />
                          <span style={{ color: 'var(--text-secondary)', fontSize: '0.8rem' }}>
                            {fmtDate(joined)}
                          </span>
                        </div>
                      </td>
                      <td>
                        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                          <button
                            className="btn btn-danger btn-sm btn-icon"
                            onClick={() => setDelTarget(c)}
                            title="Remove customer"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showAdd && (
        <AddCustomerModal onClose={() => setShowAdd(false)} onSaved={load} />
      )}
      {delTarget && (
        <DeleteModal
          customer={delTarget}
          onClose={() => setDelTarget(null)}
          onDeleted={load}
        />
      )}
    </div>
  )
}
