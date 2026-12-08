import { useEffect, useState } from 'react'
import { ArrowRight, HeartPulse, LockKeyhole, Mail, ShieldCheck } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { getRoleHomePath } from '../context/context'
import { useAuth } from '../context/useAuth'

function LoginPage() {
  const { login, token, role } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [isLoading, setIsLoading] = useState(false)

  useEffect(() => {
    if (token && ['patient', 'doctor', 'admin'].includes(role)) {
      navigate(getRoleHomePath(role), { replace: true })
    }
  }, [navigate, role, token])

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setIsLoading(true)

    try {
      const session = await login({ email, password })
      navigate(getRoleHomePath(session.role), { replace: true })
    } catch (loginError) {
      setError(
        loginError.userMessage ||
          loginError.message ||
          'Sign in failed. Please try again.',
      )
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <main className="login-layout">
      <section className="welcome-panel">
        <div className="welcome-content">
          <span className="eyebrow">
            <span className="eyebrow-dot" />
            CARE THAT FITS YOUR DAY
          </span>
          <h1>
            Your health,
            <br />
            <span>right on time.</span>
          </h1>
          <p className="welcome-copy">
            A calmer way to connect with your clinic. Sign in to manage your
            care in one secure place.
          </p>

          <div className="trust-note">
            <span className="trust-icon">
              <ShieldCheck size={19} />
            </span>
            <span>
              <strong>Private by design</strong>
              <small>Your account is protected and secure.</small>
            </span>
          </div>
        </div>
        <div className="welcome-decoration" aria-hidden="true">
          <div className="decoration-ring ring-one" />
          <div className="decoration-ring ring-two" />
          <div className="decoration-cross">+</div>
          <div className="decoration-dot dot-one" />
          <div className="decoration-dot dot-two" />
        </div>
        <div className="welcome-footer">
          <span>Thoughtful care, made simple.</span>
          <span>MEDISLOT · 2026</span>
        </div>
      </section>

      <section className="login-panel" aria-labelledby="login-heading">
        <div className="login-card">
          <div className="mobile-mark" aria-hidden="true">
            <HeartPulse size={22} />
          </div>
          <p className="form-eyebrow">WELCOME BACK</p>
          <h2 id="login-heading">Sign in to MediSlot</h2>
          <p className="form-description">
            Enter your account details to continue.
          </p>

          <form className="login-form" onSubmit={handleSubmit}>
            <label htmlFor="email">Email address</label>
            <div className="input-wrap">
              <Mail className="input-icon" size={18} aria-hidden="true" />
              <input
                autoComplete="email"
                id="email"
                name="email"
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@example.com"
                required
                type="email"
                value={email}
              />
            </div>

            <div className="password-label-row">
              <label htmlFor="password">Password</label>
            </div>
            <div className="input-wrap">
              <LockKeyhole className="input-icon" size={18} aria-hidden="true" />
              <input
                autoComplete="current-password"
                id="password"
                name="password"
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Enter your password"
                required
                type="password"
                value={password}
              />
            </div>

            {error && (
              <p className="form-error" role="alert">
                {error}
              </p>
            )}

            <button className="submit-button" disabled={isLoading} type="submit">
              <span>{isLoading ? 'Signing in…' : 'Sign in'}</span>
              <ArrowRight size={18} aria-hidden="true" />
            </button>
          </form>

          <p className="login-footnote">
            Need access? Contact your clinic to set up your account.
          </p>
        </div>
      </section>
    </main>
  )
}

export default LoginPage
