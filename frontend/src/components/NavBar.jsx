import { HeartPulse, LogOut, Menu, X } from 'lucide-react'
import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { getRoleHomePath } from '../context/context'
import { useAuth } from '../context/useAuth'

function NavBar() {
  const { user, role, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [mobileOpen, setMobileOpen] = useState(false)

  function closeMenu() {
    setMobileOpen(false)
  }

  function handleLogout() {
    closeMenu()
    logout()
    navigate('/', { replace: true })
  }

  const hasNavigation = ['patient', 'doctor', 'admin'].includes(role)

  return (
    <header className="site-header">
      <div className="nav-inner">
        <Link
          className="brand"
          onClick={closeMenu}
          to={user ? getRoleHomePath(role) : '/'}
        >
          <span className="brand-icon" aria-hidden="true">
            <HeartPulse size={21} strokeWidth={2.2} />
          </span>
          <span className="brand-name">MediSlot</span>
          <span className="brand-caption">CLINIC CARE</span>
        </Link>

        <nav
          className={`main-nav${mobileOpen ? ' is-open' : ''}`}
          id="primary-navigation"
          aria-label="Main navigation"
        >
          {role === 'patient' && (
            <>
              <Link
                aria-current={location.pathname === '/book' ? 'page' : undefined}
                className="nav-link"
                onClick={closeMenu}
                to="/book"
              >
                Book
              </Link>
              <Link
                aria-current={
                  location.pathname === '/my-appointments' ? 'page' : undefined
                }
                className="nav-link"
                onClick={closeMenu}
                to="/my-appointments"
              >
                My visits
              </Link>
            </>
          )}
          {role === 'doctor' && (
            <Link
              aria-current={location.pathname === '/doctor' ? 'page' : undefined}
              className="nav-link"
              onClick={closeMenu}
              to="/doctor"
            >
              Doctor workspace
            </Link>
          )}
          {role === 'admin' && (
            <Link
              aria-current={
                location.pathname === '/my-appointments' ? 'page' : undefined
              }
              className="nav-link"
              onClick={closeMenu}
              to="/my-appointments"
            >
              My visits
            </Link>
          )}
        </nav>

        {hasNavigation && (
          <button
            aria-controls="primary-navigation"
            aria-expanded={mobileOpen}
            aria-label={
              mobileOpen ? 'Close navigation menu' : 'Open navigation menu'
            }
            className="nav-toggle"
            onClick={() => setMobileOpen((isOpen) => !isOpen)}
            type="button"
          >
            {mobileOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        )}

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
          <Link className="nav-signin" onClick={closeMenu} to="/">
            Sign in
          </Link>
        )}
      </div>
    </header>
  )
}

export default NavBar
