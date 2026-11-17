import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../contexts/useAuth'

export default function ProtectedRoute({ children, allowedRoles }) {
  const { role, loading } = useAuth()

  if (loading) {
    return <div style={{ color: 'var(--ink-muted)', padding: '2rem', textAlign: 'center' }}>Carregando sessão...</div>
  }

  // Se não houver role ou se for pendente, redireciona pro login
  if (!role || role === 'pendente') {
    return <Navigate to="/login" replace />
  }

  if (allowedRoles && !allowedRoles.includes(role)) {
    return <Navigate to="/dashboard" replace />
  }

  return children ? children : <Outlet />
}
