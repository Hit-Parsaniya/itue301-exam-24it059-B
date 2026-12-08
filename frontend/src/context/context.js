import { createContext } from 'react'

const AuthContext = createContext(null)

export function getRoleHomePath(role) {
  if (role === 'patient') return '/book'
  if (role === 'doctor') return '/doctor'
  if (role === 'admin') return '/my-appointments'
  return '/'
}

export default AuthContext
