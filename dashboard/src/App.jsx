import { useState } from 'react'
import { AnimatePresence } from 'framer-motion'
import Sidebar from './components/Sidebar'
import Header from './components/Header'
import Dashboard from './pages/Dashboard'
import Analytics from './pages/Analytics'
import Users from './pages/Users'
import Settings from './pages/Settings'
import PageTransition from './components/PageTransition'

function App() {
  const [activePage, setActivePage] = useState('dashboard')
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)

  const renderPage = () => {
    switch (activePage) {
      case 'dashboard':
        return <Dashboard key="dashboard" />
      case 'analytics':
        return <Analytics key="analytics" />
      case 'users':
        return <Users key="users" />
      case 'settings':
        return <Settings key="settings" />
      default:
        return <Dashboard key="dashboard" />
    }
  }

  return (
    <div className="flex h-screen overflow-hidden bg-surface">
      <Sidebar
        activePage={activePage}
        setActivePage={setActivePage}
        collapsed={sidebarCollapsed}
        setCollapsed={setSidebarCollapsed}
      />
      <div className="flex-1 flex flex-col overflow-hidden">
        <Header
          sidebarCollapsed={sidebarCollapsed}
          setSidebarCollapsed={setSidebarCollapsed}
        />
        <main className="flex-1 overflow-y-auto p-6">
          <AnimatePresence mode="wait">
            <PageTransition key={activePage}>
              {renderPage()}
            </PageTransition>
          </AnimatePresence>
        </main>
      </div>
    </div>
  )
}

export default App
