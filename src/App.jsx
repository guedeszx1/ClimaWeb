import { lazy, Suspense, useEffect } from 'react'
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { AuthProvider } from './contexts/AuthContext'
import ClimaDashboard from './components/ClimaDashboard'
import Login from './components/Login'
import ProtectedRoute from './components/ProtectedRoute'
import CookieBanner from './components/CookieBanner'
import { syncAnalyticsWithConsent, trackPageview } from './privacy/analytics'

const Dashboard = lazy(() => import('./components/Dashboard'))
const LegalPage = lazy(() => import('./components/LegalPage'))

function AnalyticsTracker() {
  const location = useLocation()
  useEffect(() => {
    syncAnalyticsWithConsent()
    trackPageview(location.pathname)
  }, [location.pathname])
  return null
}

function App() {
  return (
    <AuthProvider>
      <Router basename={import.meta.env.BASE_URL.replace(/\/$/, '') || undefined}>
        <AnalyticsTracker />
        <Routes>
          <Route path="/login" element={<Login />} />
          
          <Route 
            path="/dashboard/*" 
            element={
              <ProtectedRoute>
                <ClimaDashboard />
              </ProtectedRoute>
            } 
          />

          <Route
            path="/monitor"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <Suspense fallback={<div style={{ color: 'var(--ink-muted)', padding: '2rem', textAlign: 'center' }}>Carregando monitor...</div>}>
                  <Dashboard />
                </Suspense>
              </ProtectedRoute>
            }
          />
          
          <Route
            path="/legal/:slug"
            element={
              <Suspense fallback={<div style={{ color: 'var(--ink-muted)', padding: '2rem', textAlign: 'center' }}>Carregando documento...</div>}>
                <LegalPage />
              </Suspense>
            }
          />
          <Route path="/legal" element={<Navigate to="/legal/privacidade" replace />} />

          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
        <CookieBanner />
      </Router>
    </AuthProvider>
  )
}

export default App
