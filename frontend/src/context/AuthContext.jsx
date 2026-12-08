import { useCallback, useMemo, useState } from 'react'
import AuthContext from './context'
import api, { AUTH_STORAGE_KEY, getStoredAuth } from '../services/api'

export function AuthProvider({ children }) {
  const [auth, setAuth] = useState(getStoredAuth)

  const login = useCallback(async (credentials) => {
    const response = await api.post('/auth/login', credentials, {
      skipAuth: true,
    })
    const session = response.data?.data

    if (!session?.token || !session.user?.role) {
      throw new Error('The server returned an invalid authentication response.')
    }

    const nextAuth = { user: session.user, token: session.token }

    try {
      window.localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(nextAuth))
    } catch {
      throw new Error('Unable to save your session in this browser.')
    }

    setAuth(nextAuth)
    return { ...nextAuth, role: session.user.role }
  }, [])

  const logout = useCallback(() => {
    window.localStorage.removeItem(AUTH_STORAGE_KEY)
    setAuth(null)
  }, [])

  const value = useMemo(
    () => ({
      user: auth?.user ?? null,
      token: auth?.token ?? null,
      role: auth?.user?.role ?? null,
      login,
      logout,
    }),
    [auth, login, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export default AuthProvider
