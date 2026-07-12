import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AppShell, Container } from '@mantine/core'
import { SessionProvider, useSession } from './context/SessionContext'
import { setHeadersProvider } from './lib/api'
import { Header } from './components/Header'
import { DvListPage } from './pages/DvListPage'
import { DvNewPage } from './pages/DvNewPage'
import { DvDetailPage } from './pages/DvDetailPage'
import { BudgetPage } from './pages/BudgetPage'
import { ReportsPage } from './pages/ReportsPage'

function AppContent() {
  const { session } = useSession()

  // Wire session headers into the fetch wrapper synchronously during render, NOT in
  // an effect. A routed page's data-fetch effect runs before this parent's effects,
  // so setting the provider in an effect leaves the first request on a cold page load
  // unauthenticated (X-User/X-Roles missing → 401 "Unauthorized"). Setting it in the
  // render body guarantees the provider reflects the current session before any child
  // renders or fetches; the assignment is idempotent and always the latest session.
  setHeadersProvider(() => ({
    'X-User': session.user,
    'X-Roles': session.roles.join(','),
  }))

  return (
    <AppShell header={{ height: 64 }} padding="md">
      <AppShell.Header>
        <Header />
      </AppShell.Header>
      <AppShell.Main>
        <Container size="lg" px={0}>
          <Routes>
            <Route path="/" element={<Navigate to="/dvs" replace />} />
            <Route path="/dvs" element={<DvListPage />} />
            <Route path="/dvs/new" element={<DvNewPage />} />
            <Route path="/dvs/:name" element={<DvDetailPage />} />
            <Route path="/budget" element={<BudgetPage />} />
            <Route path="/reports" element={<ReportsPage />} />
            <Route path="*" element={<Navigate to="/dvs" replace />} />
          </Routes>
        </Container>
      </AppShell.Main>
    </AppShell>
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
