import { lazy, Suspense } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import NavBar from './components/NavBar'
import ProtectedRoute from './components/ProtectedRoute'
import { getRoleHomePath } from './context/context'
import AuthProvider from './context/AuthContext'
import { useAuth } from './context/useAuth'
import BookAppointmentPage from './pages/BookAppointmentPage'
import LoginPage from './pages/LoginPage'
import MyAppointmentsPage from './pages/MyAppointmentsPage'
import './App.css'

const DoctorPanel = lazy(() => import('./pages/DoctorPanel'))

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
                  <BookAppointmentPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/my-appointments"
              element={
                <ProtectedRoute allowedRoles={['patient', 'admin']}>
                  <MyAppointmentsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/doctor"
              element={
                <ProtectedRoute
                  allowedRoles={['doctor']}
                  unauthorizedPath="/my-appointments"
                >
                  <Suspense
                    fallback={
                      <div className="doctor-loading" role="status">
                        Loading doctor tools…
                      </div>
                    }
                  >
                    <DoctorPanel />
                  </Suspense>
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

function RouteFallback() {
  const { token, role } = useAuth()
  return <Navigate to={token ? getRoleHomePath(role) : '/'} replace />
}

export default App
