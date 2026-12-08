import { HeartPulse, LogOut } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { getRoleHomePath } from '../context/context'
import { useAuth } from '../context/useAuth'

function NavBar() {
  const { user, role, logout } = useAuth()
  const navigate = useNavigate()

  function handleLogout() {
    logout()
    navigate('/', { replace: true })
  }

  return (
    <header className="site-header">
      <div className="nav-inner">
        <Link className="brand" to={user ? getRoleHomePath(role) : '/'}>
          <span className="brand-icon" aria-hidden="true">
            <HeartPulse size={21} strokeWidth={2.2} />
          </span>
          <span className="brand-name">MediSlot</span>
          <span className="brand-caption">CLINIC CARE</span>
        </Link>

        <nav className="main-nav" aria-label="Main navigation">
          {role === 'patient' && (
            <Link className="nav-link" to="/book">
              Appointments
            </Link>
          )}
          {role === 'doctor' && (
            <Link className="nav-link" to="/doctor">
              Doctor workspace
            </Link>
          )}
        </nav>

        {user ? (
          <div className="nav-account">
            <span className="nav-user">
              <span className="user-name">{user.name}</span>
              <span className="user-role">{role}</span>
            </span>
            <button className="logout-button" onClick={handleLogout} type="button">
              <LogOut size={17} />
              <span>Log out</span>
            </button>
          </div>
        ) : (
          <Link className="nav-signin" to="/">
            Sign in
          </Link>
        )}
      </div>
    </header>
  )
}

export default NavBar
