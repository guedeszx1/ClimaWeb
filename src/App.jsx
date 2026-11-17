import { lazy, Suspense } from 'react'
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider } from './contexts/AuthContext'
import ClimaDashboard from './components/ClimaDashboard'
import Login from './components/Login'
import ProtectedRoute from './components/ProtectedRoute'

const Dashboard = lazy(() => import('./components/Dashboard'))

function App() {
  return (
    <AuthProvider>
      <Router>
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
          
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </Router>
    </AuthProvider>
  )
}

export default App
