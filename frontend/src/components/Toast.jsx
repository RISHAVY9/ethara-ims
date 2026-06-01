import { createContext, useContext, useState, useCallback, useRef } from 'react'
import { CheckCircle, XCircle, AlertTriangle, Info, X } from 'lucide-react'

/* ─── Context ────────────────────────────────────────────────── */
const ToastContext = createContext(null)

export function useToast() {
  const ctx = useContext(ToastContext)
  if (!ctx) throw new Error('useToast must be used inside <ToastProvider>')
  return ctx
}

/* ─── Toast Config ───────────────────────────────────────────── */
const ICONS = {
  success: <CheckCircle  size={18} style={{ color: 'var(--success)', flexShrink: 0 }} />,
  error:   <XCircle      size={18} style={{ color: 'var(--danger)',  flexShrink: 0 }} />,
  warning: <AlertTriangle size={18} style={{ color: 'var(--warning)', flexShrink: 0 }} />,
  info:    <Info         size={18} style={{ color: 'var(--info)',    flexShrink: 0 }} />,
}

const TITLES = {
  success: 'Success',
  error:   'Error',
  warning: 'Warning',
  info:    'Info',
}

/* ─── Provider ───────────────────────────────────────────────── */
export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])
  const counterRef = useRef(0)

  const dismiss = useCallback((id) => {
    setToasts(prev => prev.filter(t => t.id !== id))
  }, [])

  const addToast = useCallback((type, message, duration = 4000) => {
    const id = ++counterRef.current
    setToasts(prev => [...prev, { id, type, message }])
    setTimeout(() => dismiss(id), duration)
    return id
  }, [dismiss])

  const showSuccess = useCallback((msg) => addToast('success', msg), [addToast])
  const showError   = useCallback((msg) => addToast('error',   msg, 5000), [addToast])
  const showWarning = useCallback((msg) => addToast('warning', msg), [addToast])
  const showInfo    = useCallback((msg) => addToast('info',    msg), [addToast])

  return (
    <ToastContext.Provider value={{ showSuccess, showError, showWarning, showInfo }}>
      {children}

      {/* Toast Container */}
      <div className="toast-container" role="region" aria-label="Notifications">
        {toasts.map(toast => (
          <ToastItem
            key={toast.id}
            toast={toast}
            onDismiss={() => dismiss(toast.id)}
          />
        ))}
      </div>
    </ToastContext.Provider>
  )
}

/* ─── Single Toast ───────────────────────────────────────────── */
function ToastItem({ toast, onDismiss }) {
  const { type, message } = toast

  return (
    <div
      className={`toast ${type}`}
      role="alert"
      aria-live="assertive"
    >
      {ICONS[type]}

      <div className="toast-content">
        <div className="toast-title">{TITLES[type]}</div>
        <div className="toast-message">{message}</div>
      </div>

      <button
        className="toast-dismiss"
        onClick={onDismiss}
        aria-label="Dismiss notification"
      >
        <X size={14} />
      </button>
    </div>
  )
}
