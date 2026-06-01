import { useState, useEffect, useCallback } from 'react'
import {
  Plus, Search, Edit2, Trash2, Package,
  X, AlertTriangle, CheckCircle, DollarSign,
} from 'lucide-react'
import { productsApi } from '../services/api'
import { useToast } from '../components/Toast'

/* ─── Helpers ────────────────────────────────────────────────── */
function fmt$(n) {
  return Number(n || 0).toLocaleString('en-US', { style: 'currency', currency: 'USD' })
}

/* ─── Initial Form State ─────────────────────────────────────── */
const EMPTY_FORM = { name: '', sku: '', price: '', quantity: '', description: '' }

/* ─── Validate ───────────────────────────────────────────────── */
function validate(form) {
  const errs = {}
  if (!form.name.trim())         errs.name     = 'Product name is required'
  if (!form.sku.trim())          errs.sku      = 'SKU is required'
  if (!form.price)               errs.price    = 'Price is required'
  else if (isNaN(form.price) || Number(form.price) < 0) errs.price = 'Enter a valid price'
  if (!form.quantity)            errs.quantity = 'Quantity is required'
  else if (isNaN(form.quantity) || Number(form.quantity) < 0) errs.quantity = 'Enter a valid quantity'
  return errs
}

/* ─── Product Modal ──────────────────────────────────────────── */
function ProductModal({ mode, product, onClose, onSaved }) {
  const { showSuccess, showError } = useToast()
  const [form, setForm]   = useState(
    mode === 'edit' && product
      ? {
          name:        product.name        || '',
          sku:         product.sku         || '',
          price:       product.price       != null ? String(product.price) : '',
          quantity:    product.quantity    != null ? String(product.quantity) : '',
          description: product.description || '',
        }
      : { ...EMPTY_FORM }
  )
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
    const payload = {
      name:        form.name.trim(),
      sku:         form.sku.trim(),
      price:       Number(form.price),
      quantity:    Number(form.quantity),
      description: form.description.trim(),
    }
    try {
      if (mode === 'edit') {
        await productsApi.update(product.id, payload)
        showSuccess(`"${payload.name}" updated successfully`)
      } else {
        await productsApi.create(payload)
        showSuccess(`"${payload.name}" added to inventory`)
      }
      onSaved()
      onClose()
    } catch (err) {
      showError(err.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" role="dialog" aria-modal="true">
        <div className="modal-header">
          <h2>{mode === 'edit' ? 'Edit Product' : 'Add New Product'}</h2>
          <button className="modal-close" onClick={onClose} aria-label="Close"><X size={16} /></button>
        </div>

        <form onSubmit={handleSubmit} noValidate>
          <div className="form-group">
            <label htmlFor="name">Product Name *</label>
            <input
              id="name" name="name" type="text"
              placeholder="e.g. Wireless Keyboard"
              value={form.name} onChange={handleChange}
              autoFocus
            />
            {errors.name && <div className="form-error"><AlertTriangle size={12} />{errors.name}</div>}
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="sku">SKU *</label>
              <input
                id="sku" name="sku" type="text"
                placeholder="e.g. WK-001"
                value={form.sku} onChange={handleChange}
              />
              {errors.sku && <div className="form-error"><AlertTriangle size={12} />{errors.sku}</div>}
            </div>
            <div className="form-group">
              <label htmlFor="price">Price (USD) *</label>
              <input
                id="price" name="price" type="number"
                placeholder="0.00" min="0" step="0.01"
                value={form.price} onChange={handleChange}
              />
              {errors.price && <div className="form-error"><AlertTriangle size={12} />{errors.price}</div>}
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="quantity">Quantity in Stock *</label>
            <input
              id="quantity" name="quantity" type="number"
              placeholder="0" min="0" step="1"
              value={form.quantity} onChange={handleChange}
            />
            {errors.quantity && <div className="form-error"><AlertTriangle size={12} />{errors.quantity}</div>}
          </div>

          <div className="form-group">
            <label htmlFor="description">Description</label>
            <textarea
              id="description" name="description"
              placeholder="Brief description of the product (optional)"
              value={form.description} onChange={handleChange}
              rows={3}
            />
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose} disabled={saving}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? <span className="loading-spinner sm" /> : <CheckCircle size={15} />}
              {saving ? 'Saving…' : mode === 'edit' ? 'Save Changes' : 'Add Product'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

/* ─── Delete Confirm Modal ───────────────────────────────────── */
function DeleteModal({ product, onClose, onDeleted }) {
  const { showSuccess, showError } = useToast()
  const [deleting, setDeleting] = useState(false)

  async function handleDelete() {
    setDeleting(true)
    try {
      await productsApi.delete(product.id)
      showSuccess(`"${product.name}" deleted`)
      onDeleted()
      onClose()
    } catch (err) {
      showError(err.message)
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal confirm-modal" role="dialog" aria-modal="true">
        <div className="modal-header">
          <h2>Delete Product</h2>
          <button className="modal-close" onClick={onClose} aria-label="Close"><X size={16} /></button>
        </div>
        <p className="confirm-message">
          Are you sure you want to delete{' '}
          <span className="confirm-name">"{product.name}"</span>?{' '}
          This action cannot be undone and will permanently remove the product from inventory.
        </p>
        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={onClose} disabled={deleting}>Cancel</button>
          <button className="btn btn-danger" onClick={handleDelete} disabled={deleting}>
            {deleting ? <span className="loading-spinner sm" /> : <Trash2 size={15} />}
            {deleting ? 'Deleting…' : 'Delete Product'}
          </button>
        </div>
      </div>
    </div>
  )
}

/* ─── Products Page ──────────────────────────────────────────── */
export default function Products() {
  const [products, setProducts] = useState([])
  const [loading,  setLoading]  = useState(true)
  const [search,   setSearch]   = useState('')

  const [showAdd,    setShowAdd]    = useState(false)
  const [editTarget, setEditTarget] = useState(null)
  const [delTarget,  setDelTarget]  = useState(null)

  const { showError } = useToast()

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const data = await productsApi.getAll()
      setProducts(Array.isArray(data) ? data : [])
    } catch (err) {
      showError(err.message)
    } finally {
      setLoading(false)
    }
  }, []) // eslint-disable-line

  useEffect(() => { load() }, [load])

  const filtered = products.filter(p => {
    const q = search.toLowerCase()
    return (
      (p.name || '').toLowerCase().includes(q) ||
      (p.sku  || '').toLowerCase().includes(q)
    )
  })

  return (
    <div>
      <div className="page-header">
        <h1>Products</h1>
        <p>Manage your product catalog and inventory stock levels</p>
      </div>

      <div className="card">
        <div className="table-header">
          <div className="table-header-left">
            <div className="search-bar">
              <Search size={16} />
              <input
                type="text"
                placeholder="Search by name or SKU…"
                value={search}
                onChange={e => setSearch(e.target.value)}
                aria-label="Search products"
              />
            </div>
            {!loading && (
              <span className="text-muted" style={{ fontSize: '0.8rem' }}>
                {filtered.length} of {products.length} products
              </span>
            )}
          </div>
          <button className="btn btn-primary" onClick={() => setShowAdd(true)}>
            <Plus size={16} />
            Add Product
          </button>
        </div>

        {loading ? (
          <div className="page-loading">
            <span className="loading-spinner lg" />
            <span>Loading products…</span>
          </div>
        ) : filtered.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">
              <Package size={28} />
            </div>
            <h3>{search ? 'No matches found' : 'No products yet'}</h3>
            <p>
              {search
                ? `No products match "${search}". Try a different search.`
                : 'Click "Add Product" to add your first product.'}
            </p>
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Name</th>
                  <th>SKU</th>
                  <th>Price</th>
                  <th>Quantity</th>
                  <th>Description</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(p => {
                  const qty     = Number(p.quantity ?? p.stock ?? 0)
                  const lowStock = qty <= 5
                  return (
                    <tr key={p.id}>
                      <td>
                        <span
                          style={{
                            fontFamily: 'monospace',
                            fontSize: '0.8rem',
                            color: 'var(--text-muted)',
                          }}
                        >
                          #{p.id}
                        </span>
                      </td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                          <div
                            style={{
                              width: 32,
                              height: 32,
                              borderRadius: 8,
                              background: 'var(--accent-light)',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              flexShrink: 0,
                            }}
                          >
                            <Package size={14} style={{ color: 'var(--accent)' }} />
                          </div>
                          <span style={{ fontWeight: 500 }}>{p.name}</span>
                        </div>
                      </td>
                      <td>
                        <span
                          style={{
                            fontFamily: 'monospace',
                            fontSize: '0.8rem',
                            color: 'var(--text-secondary)',
                            background: 'var(--bg-tertiary)',
                            padding: '2px 6px',
                            borderRadius: 4,
                          }}
                        >
                          {p.sku || '—'}
                        </span>
                      </td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                          <DollarSign size={12} style={{ color: 'var(--success)' }} />
                          <span style={{ fontWeight: 600 }}>{Number(p.price || 0).toFixed(2)}</span>
                        </div>
                      </td>
                      <td>
                        {lowStock ? (
                          <span className="low-stock-badge">
                            <AlertTriangle size={10} />
                            {qty}
                          </span>
                        ) : (
                          <span
                            style={{
                              color: 'var(--success)',
                              fontWeight: 500,
                            }}
                          >
                            {qty}
                          </span>
                        )}
                      </td>
                      <td>
                        <span
                          style={{
                            color: 'var(--text-muted)',
                            fontSize: '0.8rem',
                            maxWidth: 200,
                            display: 'block',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {p.description || '—'}
                        </span>
                      </td>
                      <td>
                        <div
                          style={{
                            display: 'flex',
                            gap: '0.5rem',
                            justifyContent: 'flex-end',
                          }}
                        >
                          <button
                            className="btn btn-secondary btn-sm btn-icon"
                            onClick={() => setEditTarget(p)}
                            title="Edit product"
                          >
                            <Edit2 size={14} />
                          </button>
                          <button
                            className="btn btn-danger btn-sm btn-icon"
                            onClick={() => setDelTarget(p)}
                            title="Delete product"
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

      {/* Modals */}
      {showAdd && (
        <ProductModal
          mode="add"
          onClose={() => setShowAdd(false)}
          onSaved={load}
        />
      )}
      {editTarget && (
        <ProductModal
          mode="edit"
          product={editTarget}
          onClose={() => setEditTarget(null)}
          onSaved={load}
        />
      )}
      {delTarget && (
        <DeleteModal
          product={delTarget}
          onClose={() => setDelTarget(null)}
          onDeleted={load}
        />
      )}
    </div>
  )
}
