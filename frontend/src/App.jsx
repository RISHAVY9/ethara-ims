import { Routes, Route } from 'react-router-dom'
import { useState } from 'react'
import { ToastProvider } from './components/Toast'
import Sidebar from './components/Sidebar'
import Dashboard from './pages/Dashboard'
import Products from './pages/Products'
import Customers from './pages/Customers'
import Orders from './pages/Orders'
import { Menu } from 'lucide-react'

function App() {
  const [sidebarOpen, setSidebarOpen] = useState(false)

  return (
    <ToastProvider>
      <div className="app-layout">
        <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
        <main className="main-content">
          {/* Mobile hamburger */}
          <button
            className="hamburger"
            onClick={() => setSidebarOpen(true)}
            id="hamburger-btn"
            aria-label="Open navigation menu"
          >
            <Menu size={22} />
          </button>
          <Routes>
            <Route path="/"          element={<Dashboard />} />
            <Route path="/products"  element={<Products  />} />
            <Route path="/customers" element={<Customers />} />
            <Route path="/orders"    element={<Orders    />} />
          </Routes>
        </main>
      </div>
    </ToastProvider>
  )
}

export default App
