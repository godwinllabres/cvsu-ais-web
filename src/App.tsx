import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { useEffect } from 'react'
import { SessionProvider, useSession } from './context/SessionContext'
import { setHeadersProvider } from './lib/api'
import { Header } from './components/Header'
import { DvListPage } from './pages/DvListPage'
import { DvNewPage } from './pages/DvNewPage'
import { DvDetailPage } from './pages/DvDetailPage'
import { BudgetPage } from './pages/BudgetPage'

function AppContent() {
  const { session } = useSession()

  // Wire session headers into the fetch wrapper once, reactively whenever
  // session changes.
  useEffect(() => {
    setHeadersProvider(() => ({
      'X-User': session.user,
      'X-Roles': session.roles.join(','),
    }))
  }, [session])

  return (
    <div className="app-layout">
      <Header />
      <main className="app-main">
        <Routes>
          <Route path="/" element={<Navigate to="/dvs" replace />} />
          <Route path="/dvs" element={<DvListPage />} />
          <Route path="/dvs/new" element={<DvNewPage />} />
          <Route path="/dvs/:name" element={<DvDetailPage />} />
          <Route path="/budget" element={<BudgetPage />} />
          <Route path="*" element={<Navigate to="/dvs" replace />} />
        </Routes>
      </main>
    </div>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <SessionProvider>
        <AppContent />
      </SessionProvider>
    </BrowserRouter>
  )
}
