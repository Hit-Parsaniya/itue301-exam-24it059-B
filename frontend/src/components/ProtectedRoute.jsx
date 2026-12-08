import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { getRoleHomePath } from '../context/context'
import { useAuth } from '../context/useAuth'

function ProtectedRoute({ allowedRoles, children, unauthorizedPath }) {
  const { token, role } = useAuth()
  const location = useLocation()

  if (!token) {
    return <Navigate to="/" replace state={{ from: location }} />
  }

  if (allowedRoles?.length && !allowedRoles.includes(role)) {
    return <Navigate to={unauthorizedPath || getRoleHomePath(role)} replace />
  }

  return children || <Outlet />
}

export default ProtectedRoute
