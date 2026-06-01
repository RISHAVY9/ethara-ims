import { useState, useEffect, useCallback } from 'react'
import {
  Plus, Search, Trash2, ShoppingCart, X,
  AlertTriangle, Eye, Minus, Info,
  Package, User, FileText, CheckCircle,
} from 'lucide-react'
import { ordersApi, customersApi, productsApi } from '../services/api'
import { useToast } from '../components/Toast'

/* ─── Helpers ────────────────────────────────────────────────── */
function fmt$(n) {
  return Number(n || 0).toLocaleString('en-US', { style: 'currency', currency: 'USD' })
}

function fmtDate(d) {
  if (!d) return '—'
  return new Date(d).toLocaleDateString('en-US', {
    year: 'numeric', month: 'short', day: 'numeric',
  })
}

function getStatusBadge(status) {
  const s = (status || 'pending').toLowerCase()
  if (s === 'completed' || s === 'delivered') return <span className="badge badge-success">{status || 'Completed'}</span>
  if (s === 'pending')                         return <span className="badge badge-warning">Pending</span>
  if (s === 'cancelled' || s === 'canceled')   return <span className="badge badge-danger">{status}</span>
  if (s === 'processing')                      return <span className="badge badge-info">Processing</span>
  return <span className="badge badge-default">{status || 'Pending'}</span>
}

/* ─── Create Order Modal ─────────────────────────────────────── */
function CreateOrderModal({ onClose, onSaved }) {
  const { showSuccess, showError } = useToast()

  const [customers, setCustomers] = useState([])
  const [products,  setProducts]  = useState([])
  const [loading,   setLoading]   = useState(true)

  // Form state
  const [customerId,   setCustomerId]   = useState('')
  const [notes,        setNotes]        = useState('')
  const [items,        setItems]        = useState([])        // [{ productId, qty, product }]
  const [selProductId, setSelProductId] = useState('')
  const [selQty,       setSelQty]       = useState('1')

  // Errors
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)

  // Load customers & products on mount
  useEffect(() => {
    async function load() {
      try {
        const [c, p] = await Promise.all([customersApi.getAll(), productsApi.getAll()])
        setCustomers(Array.isArray(c) ? c : [])
        setProducts(Array.isArray(p)  ? p : [])
      } catch (err) {
        showError('Failed to load data: ' + err.message)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, []) // eslint-disable-line

  /* ── Computed total ── */
  const orderTotal = items.reduce((sum, it) => {
    return sum + Number(it.product?.price || 0) * Number(it.qty)
  }, 0)

  /* ── Add Item ── */
  function addItem() {
    const errs = {}
    if (!selProductId) { errs.selProduct = 'Please select a product'; setErrors(e => ({ ...e, ...errs })); return }
    const qtyNum = Number(selQty)
    if (!selQty || isNaN(qtyNum) || qtyNum < 1) { errs.selQty = 'Enter a valid quantity'; setErrors(e => ({ ...e, ...errs })); return }

    const product = products.find(p => String(p.id) === String(selProductId))
    if (!product) return

    const stock = Number(product.quantity ?? product.stock ?? 0)
    const existing = items.find(i => String(i.productId) === String(selProductId))
    const alreadyQty = existing ? Number(existing.qty) : 0

    if (qtyNum + alreadyQty > stock) {
      setErrors(e => ({ ...e, selQty: `Only ${stock - alreadyQty} units available` }))
      return
    }

    if (existing) {
      setItems(prev => prev.map(i =>
        String(i.productId) === String(selProductId)
          ? { ...i, qty: String(Number(i.qty) + qtyNum) }
          : i
      ))
    } else {
      setItems(prev => [...prev, { productId: selProductId, qty: String(qtyNum), product }])
    }

    setSelProductId('')
    setSelQty('1')
    setErrors(e => ({ ...e, selProduct: '', selQty: '', items: '' }))
  }

  function removeItem(productId) {
    setItems(prev => prev.filter(i => String(i.productId) !== String(productId)))
  }

  /* ── Submit ── */
  async function handleSubmit(e) {
    e.preventDefault()
    const errs = {}
    if (!customerId)    errs.customerId = 'Please select a customer'
    if (items.length === 0) errs.items  = 'Add at least one item to the order'
    if (Object.keys(errs).length) { setErrors(errs); return }

    setSaving(true)
    try {
      const payload = {
        customer_id: Number(customerId),
        items: items.map(it => ({
          product_id: Number(it.productId),
          quantity:   Number(it.qty),
        })),
        notes: notes.trim() || null,
      }
      await ordersApi.create(payload)
      showSuccess('Order created successfully')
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
      <div className="modal modal-lg" role="dialog" aria-modal="true">
        <div className="modal-header">
          <h2>Create New Order</h2>
          <button className="modal-close" onClick={onClose} aria-label="Close"><X size={16} /></button>
        </div>

        {loading ? (
          <div className="page-loading" style={{ height: 200 }}>
            <span className="loading-spinner" />
            <span>Loading data…</span>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate>
            {/* Customer */}
            <div className="section-title">
              <User size={14} style={{ display: 'inline', marginRight: 6 }} />
              Customer
            </div>

            <div className="form-group">
              <label htmlFor="customerId">Select Customer *</label>
              <select
                id="customerId"
                value={customerId}
                onChange={e => {
                  setCustomerId(e.target.value)
                  if (errors.customerId) setErrors(er => ({ ...er, customerId: '' }))
                }}
              >
                <option value="">— Choose a customer —</option>
                {customers.map(c => (
                  <option key={c.id} value={c.id}>
                    {c.full_name || c.name} ({c.email})
                  </option>
                ))}
              </select>
              {errors.customerId && (
                <div className="form-error"><AlertTriangle size={12} />{errors.customerId}</div>
              )}
            </div>

            {/* Add Items */}
            <div className="section-title" style={{ marginTop: '1.25rem' }}>
              <Package size={14} style={{ display: 'inline', marginRight: 6 }} />
              Order Items
            </div>

            <div className="add-item-row">
              <div className="form-group" style={{ flex: 2 }}>
                <label>Product</label>
                <select
                  value={selProductId}
                  onChange={e => {
                    setSelProductId(e.target.value)
                    if (errors.selProduct) setErrors(er => ({ ...er, selProduct: '' }))
                  }}
                >
                  <option value="">— Select a product —</option>
                  {products.map(p => {
                    const stock = Number(p.quantity ?? p.stock ?? 0)
                    return (
                      <option key={p.id} value={p.id} disabled={stock === 0}>
                        {p.name} ({stock} in stock) — {fmt$(p.price)}
                      </option>
                    )
                  })}
                </select>
                {errors.selProduct && (
                  <div className="form-error"><AlertTriangle size={12} />{errors.selProduct}</div>
                )}
              </div>

              <div className="form-group" style={{ flex: '0 0 90px' }}>
                <label>Qty</label>
                <input
                  type="number"
                  min="1"
                  value={selQty}
                  onChange={e => {
                    setSelQty(e.target.value)
                    if (errors.selQty) setErrors(er => ({ ...er, selQty: '' }))
                  }}
                  placeholder="1"
                />
                {errors.selQty && (
                  <div className="form-error" style={{ minWidth: 140 }}>
                    <AlertTriangle size={12} />{errors.selQty}
                  </div>
                )}
              </div>

              <div style={{ marginBottom: errors.selQty ? '1.6rem' : '0', flexShrink: 0 }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={addItem}
                  style={{ height: '38px' }}
                >
                  <Plus size={15} />
                  Add
                </button>
              </div>
            </div>

            {errors.items && (
              <div className="form-error" style={{ marginBottom: '0.75rem' }}>
                <AlertTriangle size={12} />{errors.items}
              </div>
            )}

            {/* Items List */}
            {items.length > 0 && (
              <div className="item-list">
                {items.map(it => (
                  <div className="item-chip" key={it.productId}>
                    <div className="item-chip-info">
                      <span className="item-chip-name">{it.product?.name}</span>
                      <span className="item-chip-meta">
                        Qty: {it.qty} × {fmt$(it.product?.price)} each
                      </span>
                    </div>
                    <div className="item-chip-actions">
                      <span className="item-chip-price">
                        {fmt$(Number(it.product?.price || 0) * Number(it.qty))}
                      </span>
                      <button
                        type="button"
                        className="btn btn-danger btn-sm btn-icon"
                        onClick={() => removeItem(it.productId)}
                        title="Remove item"
                      >
                        <Minus size={13} />
                      </button>
                    </div>
                  </div>
                ))}

                <div className="order-total">
                  <span className="order-total-label">Order Total</span>
                  <span className="order-total-value">{fmt$(orderTotal)}</span>
                </div>
              </div>
            )}

            {/* Notes */}
            <div className="form-group" style={{ marginTop: '1.25rem' }}>
              <label htmlFor="notes">
                <FileText size={13} style={{ display: 'inline', marginRight: 4 }} />
                Notes (optional)
              </label>
              <textarea
                id="notes"
                placeholder="Any special instructions or notes…"
                value={notes}
                onChange={e => setNotes(e.target.value)}
                rows={2}
              />
            </div>

            <div className="modal-footer">
              <button type="button" className="btn btn-secondary" onClick={onClose} disabled={saving}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? <span className="loading-spinner sm" /> : <CheckCircle size={15} />}
                {saving ? 'Creating…' : `Create Order${items.length > 0 ? ` — ${fmt$(orderTotal)}` : ''}`}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}

/* ─── Order Detail Modal ─────────────────────────────────────── */
function OrderDetailModal({ order, onClose }) {
  const items = order.items || order.order_items || []
  const customer =
    order.customer_name ||
    order.customer?.full_name ||
    order.customer?.name ||
    `Customer #${order.customer_id}`
  const total = order.total_amount ?? order.total ?? 0
  const date  = order.created_at ?? order.date ?? null

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal modal-lg" role="dialog" aria-modal="true">
        <div className="modal-header">
          <h2>Order Details</h2>
          <button className="modal-close" onClick={onClose} aria-label="Close"><X size={16} /></button>
        </div>

        <div className="detail-grid">
          <div className="detail-item">
            <label>Order ID</label>
            <span style={{ fontFamily: 'monospace', color: 'var(--accent)' }}>#{order.id}</span>
          </div>
          <div className="detail-item">
            <label>Status</label>
            <span>{getStatusBadge(order.status)}</span>
          </div>
          <div className="detail-item">
            <label>Customer</label>
            <span>{customer}</span>
          </div>
          <div className="detail-item">
            <label>Date</label>
            <span>{fmtDate(date)}</span>
          </div>
          <div className="detail-item">
            <label>Total Amount</label>
            <span style={{ color: 'var(--accent)', fontWeight: 700, fontSize: '1.1rem' }}>
              {fmt$(total)}
            </span>
          </div>
          <div className="detail-item">
            <label>Items Count</label>
            <span>{items.length} item{items.length !== 1 ? 's' : ''}</span>
          </div>
        </div>

        {order.notes && (
          <div className="info-box" style={{ marginBottom: '1.25rem' }}>
            <Info size={14} />
            <span><strong>Notes:</strong> {order.notes}</span>
          </div>
        )}

        <div className="section-title">
          <Package size={14} style={{ display: 'inline', marginRight: 6 }} />
          Items
        </div>

        {items.length === 0 ? (
          <div className="empty-state" style={{ padding: '1.5rem' }}>
            <p>No item details available.</p>
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th className="text-right">Unit Price</th>
                  <th className="text-right">Qty</th>
                  <th className="text-right">Subtotal</th>
                </tr>
              </thead>
              <tbody>
                {items.map((it, idx) => {
                  const name      = it.product_name || it.product?.name || `Product #${it.product_id}`
                  const unitPrice = Number(it.unit_price ?? it.price ?? it.product?.price ?? 0)
                  const qty       = Number(it.quantity ?? it.qty ?? 1)
                  const subtotal  = unitPrice * qty
                  return (
                    <tr key={idx}>
                      <td style={{ fontWeight: 500 }}>{name}</td>
                      <td className="text-right">{fmt$(unitPrice)}</td>
                      <td className="text-right">{qty}</td>
                      <td className="text-right" style={{ fontWeight: 600, color: 'var(--accent)' }}>
                        {fmt$(subtotal)}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
              <tfoot>
                <tr>
                  <td colSpan={3} style={{ textAlign: 'right', fontWeight: 600, paddingTop: '0.75rem', borderTop: '1px solid var(--border)' }}>
                    Total
                  </td>
                  <td
                    className="text-right"
                    style={{
                      fontWeight: 800,
                      fontSize: '1rem',
                      color: 'var(--accent)',
                      paddingTop: '0.75rem',
                      borderTop: '1px solid var(--border)',
                    }}
                  >
                    {fmt$(total)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}

        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={onClose}>Close</button>
        </div>
      </div>
    </div>
  )
}

/* ─── Delete Order Modal ─────────────────────────────────────── */
function DeleteOrderModal({ order, onClose, onDeleted }) {
  const { showSuccess, showError } = useToast()
  const [deleting, setDeleting] = useState(false)

  async function handleDelete() {
    setDeleting(true)
    try {
      await ordersApi.delete(order.id)
      showSuccess(`Order #${order.id} cancelled — stock has been restored`)
      onDeleted()
      onClose()
    } catch (err) {
      showError(err.message)
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal confirm-modal" role="dialog" aria-modal="true">
        <div className="modal-header">
          <h2>Cancel Order</h2>
          <button className="modal-close" onClick={onClose} aria-label="Close"><X size={16} /></button>
        </div>
        <p className="confirm-message">
          Are you sure you want to cancel{' '}
          <span className="confirm-name">Order #{order.id}</span>?{' '}
          This will restore stock for all items in the order.
        </p>
        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={onClose} disabled={deleting}>Keep Order</button>
          <button className="btn btn-danger" onClick={handleDelete} disabled={deleting}>
            {deleting ? <span className="loading-spinner sm" /> : <Trash2 size={15} />}
            {deleting ? 'Cancelling…' : 'Cancel Order'}
          </button>
        </div>
      </div>
    </div>
  )
}

/* ─── Orders Page ────────────────────────────────────────────── */
export default function Orders() {
  const [orders,     setOrders]     = useState([])
  const [loading,    setLoading]    = useState(true)
  const [search,     setSearch]     = useState('')
  const [showCreate, setShowCreate] = useState(false)
  const [viewOrder,  setViewOrder]  = useState(null)
  const [delOrder,   setDelOrder]   = useState(null)

  const { showError } = useToast()

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const data = await ordersApi.getAll()
      setOrders(Array.isArray(data) ? data : [])
    } catch (err) {
      showError(err.message)
    } finally {
      setLoading(false)
    }
  }, []) // eslint-disable-line

  useEffect(() => { load() }, [load])

  const filtered = orders.filter(o => {
    const q        = search.toLowerCase()
    const customer = (o.customer_name || o.customer?.full_name || o.customer?.name || '').toLowerCase()
    const id       = String(o.id)
    return customer.includes(q) || id.includes(q)
  })

  const sortedFiltered = [...filtered].sort(
    (a, b) =>
      new Date(b.created_at || b.date || 0) -
      new Date(a.created_at || a.date || 0)
  )

  return (
    <div>
      <div className="page-header">
        <h1>Orders</h1>
        <p>Create and manage customer orders, track fulfilment status</p>
      </div>

      <div className="card">
        <div className="table-header">
          <div className="table-header-left">
            <div className="search-bar">
              <Search size={16} />
              <input
                type="text"
                placeholder="Search by ID or customer…"
                value={search}
                onChange={e => setSearch(e.target.value)}
                aria-label="Search orders"
              />
            </div>
            {!loading && (
              <span className="text-muted" style={{ fontSize: '0.8rem' }}>
                {filtered.length} of {orders.length} orders
              </span>
            )}
          </div>
          <button className="btn btn-primary" onClick={() => setShowCreate(true)}>
            <Plus size={16} />
            Create Order
          </button>
        </div>

        {loading ? (
          <div className="page-loading">
            <span className="loading-spinner lg" />
            <span>Loading orders…</span>
          </div>
        ) : sortedFiltered.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">
              <ShoppingCart size={28} />
            </div>
            <h3>{search ? 'No matches found' : 'No orders yet'}</h3>
            <p>
              {search
                ? `No orders match "${search}". Try searching by customer name or order ID.`
                : 'Click "Create Order" to place your first order.'}
            </p>
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Order ID</th>
                  <th>Customer</th>
                  <th>Items</th>
                  <th>Total</th>
                  <th>Status</th>
                  <th>Date</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {sortedFiltered.map(o => {
                  const customer = o.customer_name
                    || o.customer?.full_name
                    || o.customer?.name
                    || `Customer #${o.customer_id}`
                  const items    = o.items || o.order_items || []
                  const total    = o.total_amount ?? o.total ?? 0
                  const date     = o.created_at ?? o.date ?? null

                  return (
                    <tr key={o.id}>
                      <td>
                        <span
                          style={{
                            fontFamily: 'monospace',
                            fontSize: '0.85rem',
                            color: 'var(--accent)',
                            background: 'var(--accent-light)',
                            padding: '3px 8px',
                            borderRadius: 6,
                            fontWeight: 600,
                          }}
                        >
                          #{o.id}
                        </span>
                      </td>
                      <td>
                        <span style={{ fontWeight: 500 }}>{customer}</span>
                      </td>
                      <td>
                        <span
                          style={{
                            background: 'var(--bg-tertiary)',
                            border: '1px solid var(--border)',
                            padding: '2px 8px',
                            borderRadius: 100,
                            fontSize: '0.8rem',
                            color: 'var(--text-secondary)',
                          }}
                        >
                          {items.length} item{items.length !== 1 ? 's' : ''}
                        </span>
                      </td>
                      <td>
                        <span style={{ fontWeight: 700, color: 'var(--text-primary)' }}>
                          {fmt$(total)}
                        </span>
                      </td>
                      <td>{getStatusBadge(o.status)}</td>
                      <td>
                        <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>
                          {fmtDate(date)}
                        </span>
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
                          <button
                            className="btn btn-secondary btn-sm btn-icon"
                            onClick={() => setViewOrder(o)}
                            title="View order details"
                          >
                            <Eye size={14} />
                          </button>
                          <button
                            className="btn btn-danger btn-sm btn-icon"
                            onClick={() => setDelOrder(o)}
                            title="Cancel order"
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
      {showCreate && (
        <CreateOrderModal onClose={() => setShowCreate(false)} onSaved={load} />
      )}
      {viewOrder && (
        <OrderDetailModal order={viewOrder} onClose={() => setViewOrder(null)} />
      )}
      {delOrder && (
        <DeleteOrderModal
          order={delOrder}
          onClose={() => setDelOrder(null)}
          onDeleted={load}
        />
      )}
    </div>
  )
}
