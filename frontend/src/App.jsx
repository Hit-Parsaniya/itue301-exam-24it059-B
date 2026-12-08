import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import NavBar from './components/NavBar'
import ProtectedRoute from './components/ProtectedRoute'
import { getRoleHomePath } from './context/context'
import AuthProvider from './context/AuthContext'
import { useAuth } from './context/useAuth'
import LoginPage from './pages/LoginPage'
import './App.css'

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <div className="app-shell">
          <NavBar />
          <Routes>
            <Route path="/" element={<LoginPage />} />
            <Route
              path="/book"
              element={
                <ProtectedRoute allowedRoles={['patient']}>
                  <RoleLanding
                    description="Your secure space for clinic care. Appointment booking will be available here."
                    title="Patient workspace"
                  />
                </ProtectedRoute>
              }
            />
            <Route
              path="/doctor"
              element={
                <ProtectedRoute allowedRoles={['doctor']}>
                  <RoleLanding
                    description="Your secure MediSlot workspace is ready."
                    title="Doctor workspace"
                  />
                </ProtectedRoute>
              }
            />
            <Route path="*" element={<RouteFallback />} />
          </Routes>
          <footer className="site-footer">
            <span>© 2026 MediSlot Clinic</span>
            <span>Care, coordinated.</span>
          </footer>
        </div>
      </BrowserRouter>
    </AuthProvider>
  )
}

function RoleLanding({ title, description }) {
  const { user } = useAuth()

  return (
    <main className="portal-page">
      <section className="portal-card">
        <span className="portal-kicker">MEDISLOT WORKSPACE</span>
        <h1>{title}</h1>
        <p>{description}</p>
        {user?.name && <span className="portal-greeting">Welcome, {user.name}</span>}
      </section>
    </main>
  )
}

function RouteFallback() {
  const { token, role } = useAuth()
  return <Navigate to={token ? getRoleHomePath(role) : '/'} replace />
}

export default App
