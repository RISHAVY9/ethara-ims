import { useState, useEffect } from 'react'
import {
  Package, Users, ShoppingCart, AlertTriangle,
  TrendingUp, ArrowUpRight, Clock,
} from 'lucide-react'
import { productsApi, customersApi, ordersApi } from '../services/api'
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
  const s = (status || '').toLowerCase()
  if (s === 'completed' || s === 'delivered') return <span className="badge badge-success">{status}</span>
  if (s === 'pending')                         return <span className="badge badge-warning">{status}</span>
  if (s === 'cancelled' || s === 'canceled')   return <span className="badge badge-danger">{status}</span>
  return <span className="badge badge-info">{status || 'Pending'}</span>
}

/* ─── Stat Card ──────────────────────────────────────────────── */
function StatCard({ label, value, icon: Icon, color, trend }) {
  return (
    <div className={`stat-card ${color}`}>
      <div className={`stat-icon ${color}`}>
        <Icon size={22} />
      </div>
      <div className="stat-value">{value}</div>
      <div className="stat-label">{label}</div>
      {trend && (
        <div className="stat-trend">
          <TrendingUp size={12} />
          {trend}
        </div>
      )}
    </div>
  )
}

/* ─── Skeleton Row ───────────────────────────────────────────── */
function SkeletonRow({ cols = 5 }) {
  return (
    <tr>
      {Array.from({ length: cols }).map((_, i) => (
        <td key={i}>
          <div className="skeleton" style={{ height: 14, borderRadius: 6, width: i === 0 ? '60%' : '80%' }} />
        </td>
      ))}
    </tr>
  )
}

/* ─── Dashboard Page ─────────────────────────────────────────── */
export default function Dashboard() {
  const { showError } = useToast()
  const [products, setProducts]   = useState([])
  const [customers, setCustomers] = useState([])
  const [orders, setOrders]       = useState([])
  const [loading, setLoading]     = useState(true)

  useEffect(() => {
    async function load() {
      setLoading(true)
      try {
        const [p, c, o] = await Promise.all([
          productsApi.getAll(),
          customersApi.getAll(),
          ordersApi.getAll(),
        ])
        setProducts(Array.isArray(p) ? p : [])
        setCustomers(Array.isArray(c) ? c : [])
        setOrders(Array.isArray(o) ? o : [])
      } catch (err) {
        showError(err.message)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, []) // eslint-disable-line

  const lowStock = products.filter(p => Number(p.quantity ?? p.stock ?? 0) <= 5)
  const recentOrders = [...orders]
    .sort((a, b) => new Date(b.created_at || b.date || 0) - new Date(a.created_at || a.date || 0))
    .slice(0, 5)

  return (
    <div>
      <div className="page-header">
        <h1>Dashboard</h1>
        <p>Overview of your inventory &amp; operations</p>
      </div>

      {/* ── Stat Cards ── */}
      <div className="stat-cards">
        <StatCard
          label="Total Products"
          value={loading ? '—' : products.length}
          icon={Package}
          color="purple"
          trend="Inventory tracked"
        />
        <StatCard
          label="Total Customers"
          value={loading ? '—' : customers.length}
          icon={Users}
          color="blue"
          trend="Registered accounts"
        />
        <StatCard
          label="Total Orders"
          value={loading ? '—' : orders.length}
          icon={ShoppingCart}
          color="green"
          trend="All time"
        />
        <StatCard
          label="Low Stock Items"
          value={loading ? '—' : lowStock.length}
          icon={AlertTriangle}
          color="red"
          trend="Need restocking"
        />
      </div>

      {/* ── Bottom Grid ── */}
      <div className="dashboard-grid">

        {/* Low Stock Products */}
        <div className="card">
          <div className="card-header">
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <AlertTriangle size={16} style={{ color: 'var(--danger)' }} />
              <span className="card-title">Low Stock Products</span>
            </div>
            <span className="badge badge-danger">{lowStock.length} items</span>
          </div>

          {loading ? (
            <table className="data-table">
              <tbody>{Array.from({ length: 3 }).map((_, i) => <SkeletonRow key={i} cols={4} />)}</tbody>
            </table>
          ) : lowStock.length === 0 ? (
            <div className="empty-state" style={{ padding: '2rem' }}>
              <div className="empty-state-icon">
                <Package size={24} />
              </div>
              <h3>All stocked up!</h3>
              <p>No products with low inventory.</p>
            </div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>SKU</th>
                    <th>Price</th>
                    <th>Qty</th>
                  </tr>
                </thead>
                <tbody>
                  {lowStock.map(p => (
                    <tr key={p.id}>
                      <td style={{ fontWeight: 500 }}>{p.name}</td>
                      <td className="text-muted font-mono" style={{ fontSize: '0.8rem' }}>
                        {p.sku || '—'}
                      </td>
                      <td>{fmt$(p.price)}</td>
                      <td>
                        <span className="low-stock-badge">
                          <AlertTriangle size={10} />
                          {p.quantity ?? p.stock ?? 0}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Recent Orders */}
        <div className="card">
          <div className="card-header">
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Clock size={16} style={{ color: 'var(--accent)' }} />
              <span className="card-title">Recent Orders</span>
            </div>
            <span className="badge badge-info">{Math.min(orders.length, 5)} recent</span>
          </div>

          {loading ? (
            <table className="data-table">
              <tbody>{Array.from({ length: 3 }).map((_, i) => <SkeletonRow key={i} cols={5} />)}</tbody>
            </table>
          ) : recentOrders.length === 0 ? (
            <div className="empty-state" style={{ padding: '2rem' }}>
              <div className="empty-state-icon">
                <ShoppingCart size={24} />
              </div>
              <h3>No orders yet</h3>
              <p>Orders will appear here once created.</p>
            </div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Order ID</th>
                    <th>Customer</th>
                    <th>Total</th>
                    <th>Status</th>
                    <th>Date</th>
                  </tr>
                </thead>
                <tbody>
                  {recentOrders.map(o => {
                    const customer = o.customer_name
                      || o.customer?.name
                      || o.customer?.full_name
                      || `#${o.customer_id}`
                    const total = o.total_amount ?? o.total ?? 0
                    const date  = o.created_at  ?? o.date  ?? null
                    return (
                      <tr key={o.id}>
                        <td>
                          <span
                            style={{
                              fontFamily: 'monospace',
                              fontSize: '0.8rem',
                              color: 'var(--accent)',
                              background: 'var(--accent-light)',
                              padding: '2px 6px',
                              borderRadius: 4,
                            }}
                          >
                            #{o.id}
                          </span>
                        </td>
                        <td style={{ fontWeight: 500 }}>{customer}</td>
                        <td style={{ fontWeight: 600 }}>{fmt$(total)}</td>
                        <td>{getStatusBadge(o.status)}</td>
                        <td className="text-muted" style={{ fontSize: '0.8rem' }}>
                          {fmtDate(date)}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

      </div>

      {/* Quick summary footer */}
      {!loading && (
        <div
          style={{
            marginTop: '1.5rem',
            display: 'flex',
            gap: '0.75rem',
            flexWrap: 'wrap',
          }}
        >
          <div className="info-box" style={{ flex: 1, minWidth: 200 }}>
            <ArrowUpRight size={16} />
            <span>
              Total Revenue:{' '}
              <strong style={{ color: 'var(--text-primary)' }}>
                {fmt$(orders.reduce((s, o) => s + Number(o.total_amount ?? o.total ?? 0), 0))}
              </strong>
            </span>
          </div>
          <div className="info-box" style={{ flex: 1, minWidth: 200 }}>
            <Package size={16} />
            <span>
              Total Inventory Value:{' '}
              <strong style={{ color: 'var(--text-primary)' }}>
                {fmt$(products.reduce((s, p) => s + Number(p.price || 0) * Number(p.quantity ?? p.stock ?? 0), 0))}
              </strong>
            </span>
          </div>
        </div>
      )}
    </div>
  )
}
